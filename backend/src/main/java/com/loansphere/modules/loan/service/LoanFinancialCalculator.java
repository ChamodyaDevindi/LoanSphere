package com.loansphere.modules.loan.service;

import com.loansphere.common.enums.InterestMethod;
import com.loansphere.modules.loan.dto.LoanCalculationSummary;
import com.loansphere.modules.loan.dto.OutstandingBalanceSummary;
import com.loansphere.modules.loan.dto.OverdueTrackingSummary;
import com.loansphere.modules.loan.dto.ScheduleInstallment;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Pure banking financial calculation engine using Java BigDecimal.
 *
 * <p>Standard Amortized Loan Payment Formula (Reducing Balance):
 * <pre>
 *   EMI = P * [ r * (1 + r)^n ] / [ (1 + r)^n - 1 ]
 * </pre>
 * where:
 *   P = loan principal
 *   r = periodic monthly interest rate = annualInterestRate / 100 / 12
 *   n = loan duration in months
 *
 * <p>Precision & Rounding Policy:
 * - Intermediate math uses {@link MathContext#DECIMAL128} (34 significant digits)
 *   to prevent compounding truncation errors.
 * - Displayed/contracted currency figures round to scale 2 using
 *   {@link RoundingMode#HALF_EVEN} (banker's rounding), which eliminates systematic
 *   rounding bias over high-volume banking ledgers.
 * - The final installment principal is explicitly reconciled to the exact remaining
 *   opening balance so SUM(principalDue) == principal to the exact cent.
 */
@Service
public class LoanFinancialCalculator {

    public static final int CURRENCY_SCALE = 2;
    public static final RoundingMode BANKING_ROUNDING = RoundingMode.HALF_EVEN;

    private static final MathContext HIGH_PRECISION = MathContext.DECIMAL128;
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);
    private static final BigDecimal MONTHS_PER_YEAR = BigDecimal.valueOf(12);
    private static final BigDecimal MAX_ANNUAL_RATE = ONE_HUNDRED;
    private static final int MAX_TENURE_MONTHS = 600;
    private static final int NPL_DPD_THRESHOLD = 90;

    /**
     * Calculates monthly installment, totals, maturity date, and reconciled schedule.
     */
    public LoanCalculationSummary calculateLoan(
        BigDecimal principal,
        BigDecimal annualInterestRate,
        int tenureMonths,
        InterestMethod interestMethod,
        LocalDate disbursedDate
    ) {
        validateLoanInputs(principal, annualInterestRate, tenureMonths, interestMethod, disbursedDate);

        BigDecimal cleanPrincipal = roundCurrency(principal);
        BigDecimal normalizedRate = normalizeAnnualInterestRate(annualInterestRate);
        BigDecimal monthlyInstallment = calculateMonthlyInstallment(
            cleanPrincipal, normalizedRate, tenureMonths, interestMethod
        );

        List<ScheduleInstallment> schedule = generateSchedule(
            cleanPrincipal, normalizedRate, tenureMonths, interestMethod, disbursedDate, monthlyInstallment
        );

        BigDecimal totalInterest = schedule.stream()
            .map(ScheduleInstallment::interestDue)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalRepayment = schedule.stream()
            .map(ScheduleInstallment::totalDue)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new LoanCalculationSummary(
            cleanPrincipal,
            normalizedRate,
            tenureMonths,
            interestMethod,
            monthlyInstallment,
            roundCurrency(totalInterest),
            roundCurrency(totalRepayment),
            disbursedDate,
            disbursedDate.plusMonths(tenureMonths),
            List.copyOf(schedule)
        );
    }

    /**
     * Computes the periodic monthly installment (EMI) for either reducing balance or flat rate.
     */
    public BigDecimal calculateMonthlyInstallment(
        BigDecimal principal,
        BigDecimal annualInterestRate,
        int tenureMonths,
        InterestMethod interestMethod
    ) {
        validateLoanInputs(principal, annualInterestRate, tenureMonths, interestMethod, LocalDate.of(2026, 1, 1));

        BigDecimal p = roundCurrency(principal);
        BigDecimal n = BigDecimal.valueOf(tenureMonths);
        BigDecimal normalizedRate = normalizeAnnualInterestRate(annualInterestRate);

        if (normalizedRate.compareTo(BigDecimal.ZERO) == 0) {
            return p.divide(n, CURRENCY_SCALE, BANKING_ROUNDING);
        }

        if (interestMethod == InterestMethod.FLAT_RATE) {
            BigDecimal years = n.divide(MONTHS_PER_YEAR, HIGH_PRECISION);
            BigDecimal totalInterest = p
                .multiply(normalizedRate, HIGH_PRECISION)
                .divide(ONE_HUNDRED, HIGH_PRECISION)
                .multiply(years, HIGH_PRECISION);
            return p.add(totalInterest, HIGH_PRECISION).divide(n, CURRENCY_SCALE, BANKING_ROUNDING);
        }

        // Reducing Balance: EMI = P * [ r * (1 + r)^n ] / [ (1 + r)^n - 1 ]
        BigDecimal r = normalizedRate
            .divide(ONE_HUNDRED, HIGH_PRECISION)
            .divide(MONTHS_PER_YEAR, HIGH_PRECISION);

        BigDecimal onePlusRPowerN = BigDecimal.ONE.add(r, HIGH_PRECISION).pow(tenureMonths, HIGH_PRECISION);
        BigDecimal numerator = p.multiply(r, HIGH_PRECISION).multiply(onePlusRPowerN, HIGH_PRECISION);
        BigDecimal denominator = onePlusRPowerN.subtract(BigDecimal.ONE, HIGH_PRECISION);

        return numerator.divide(denominator, CURRENCY_SCALE, BANKING_ROUNDING);
    }

    /**
     * Generates an exact monthly repayment schedule with final-installment reconciliation.
     */
    public List<ScheduleInstallment> generateSchedule(
        BigDecimal principal,
        BigDecimal annualInterestRate,
        int tenureMonths,
        InterestMethod interestMethod,
        LocalDate disbursedDate,
        BigDecimal monthlyInstallment
    ) {
        validateLoanInputs(principal, annualInterestRate, tenureMonths, interestMethod, disbursedDate);
        Objects.requireNonNull(monthlyInstallment, "Monthly installment is required.");

        BigDecimal openingBalance = roundCurrency(principal);
        BigDecimal normalizedRate = normalizeAnnualInterestRate(annualInterestRate);
        BigDecimal monthlyRate = normalizedRate
            .divide(ONE_HUNDRED, HIGH_PRECISION)
            .divide(MONTHS_PER_YEAR, HIGH_PRECISION);

        BigDecimal flatMonthlyInterest = BigDecimal.ZERO.setScale(CURRENCY_SCALE, BANKING_ROUNDING);
        BigDecimal targetFlatInterest = BigDecimal.ZERO.setScale(CURRENCY_SCALE, BANKING_ROUNDING);
        if (interestMethod == InterestMethod.FLAT_RATE && normalizedRate.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal years = BigDecimal.valueOf(tenureMonths).divide(MONTHS_PER_YEAR, HIGH_PRECISION);
            BigDecimal totalFlatInterest = openingBalance
                .multiply(normalizedRate, HIGH_PRECISION)
                .divide(ONE_HUNDRED, HIGH_PRECISION)
                .multiply(years, HIGH_PRECISION);
            targetFlatInterest = roundCurrency(totalFlatInterest);
            flatMonthlyInterest = roundCurrency(
                totalFlatInterest.divide(BigDecimal.valueOf(tenureMonths), HIGH_PRECISION)
            );
        }

        List<ScheduleInstallment> rows = new ArrayList<>(tenureMonths);
        BigDecimal zero = BigDecimal.ZERO.setScale(CURRENCY_SCALE, BANKING_ROUNDING);
        BigDecimal accumulatedFlatInterest = zero;

        for (int i = 1; i <= tenureMonths; i++) {
            boolean isFinal = (i == tenureMonths);
            LocalDate dueDate = disbursedDate.plusMonths(i);

            BigDecimal interestDue;
            if (interestMethod == InterestMethod.FLAT_RATE) {
                interestDue = isFinal
                    ? targetFlatInterest.subtract(accumulatedFlatInterest)
                    : flatMonthlyInterest;
                accumulatedFlatInterest = accumulatedFlatInterest.add(interestDue);
            } else {
                interestDue = roundCurrency(openingBalance.multiply(monthlyRate, HIGH_PRECISION));
            }

            BigDecimal principalDue;
            if (isFinal) {
                // Reconcile rounding residue so SUM(principalDue) === principal
                principalDue = openingBalance;
            } else {
                principalDue = roundCurrency(monthlyInstallment.subtract(interestDue));
                if (principalDue.compareTo(openingBalance) > 0) {
                    principalDue = openingBalance;
                }
                if (principalDue.compareTo(BigDecimal.ZERO) < 0) {
                    principalDue = zero;
                }
            }

            BigDecimal closingBalance = roundCurrency(openingBalance.subtract(principalDue));
            String status = (i == 1) ? "DUE" : "UPCOMING";

            rows.add(new ScheduleInstallment(
                i,
                dueDate,
                openingBalance,
                principalDue,
                interestDue,
                zero,
                zero,
                zero,
                zero,
                closingBalance,
                status
            ));

            openingBalance = closingBalance;
        }

        return rows;
    }

    /**
     * Calculates the processing fee at the four-decimal contract precision.
     */
    public BigDecimal calculateProcessingFee(
        BigDecimal principal,
        BigDecimal processingFeePct
    ) {
        if (principal == null || principal.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Loan principal must be greater than zero.");
        }
        if (processingFeePct == null
            || processingFeePct.compareTo(BigDecimal.ZERO) < 0
            || processingFeePct.compareTo(ONE_HUNDRED) > 0) {
            throw new IllegalArgumentException("Processing fee percentage must be between 0% and 100%.");
        }

        return principal
            .multiply(processingFeePct, HIGH_PRECISION)
            .divide(ONE_HUNDRED, HIGH_PRECISION)
            .setScale(4, BANKING_ROUNDING);
    }

    /**
     * Computes remaining principal, interest, penalty, and total outstanding across a schedule.
     */
    public OutstandingBalanceSummary calculateOutstandingBalance(List<ScheduleInstallment> schedule) {
        Objects.requireNonNull(schedule, "Schedule cannot be null.");

        BigDecimal remainingPrincipal = BigDecimal.ZERO;
        BigDecimal remainingInterest = BigDecimal.ZERO;
        BigDecimal remainingPenalty = BigDecimal.ZERO;
        int unpaidCount = 0;

        for (ScheduleInstallment row : schedule) {
            BigDecimal priOwed = row.principalDue().subtract(row.principalPaid()).max(BigDecimal.ZERO);
            BigDecimal intOwed = row.interestDue().subtract(row.interestPaid()).max(BigDecimal.ZERO);
            BigDecimal penOwed = row.penaltyDue().subtract(row.penaltyPaid()).max(BigDecimal.ZERO);

            remainingPrincipal = remainingPrincipal.add(priOwed);
            remainingInterest = remainingInterest.add(intOwed);
            remainingPenalty = remainingPenalty.add(penOwed);

            if (priOwed.add(intOwed).add(penOwed).compareTo(BigDecimal.ZERO) > 0) {
                unpaidCount++;
            }
        }

        remainingPrincipal = roundCurrency(remainingPrincipal);
        remainingInterest = roundCurrency(remainingInterest);
        remainingPenalty = roundCurrency(remainingPenalty);
        BigDecimal total = roundCurrency(remainingPrincipal.add(remainingInterest).add(remainingPenalty));

        return new OutstandingBalanceSummary(
            remainingPrincipal,
            remainingInterest,
            remainingPenalty,
            total,
            unpaidCount
        );
    }

    /**
     * Tracks overdue installments, Days Past Due (DPD), aging bucket, NPL flag, and late penalty.
     * Penalty accrues once an unpaid installment exceeds the grace period.
     */
    public OverdueTrackingSummary evaluateOverdue(
        List<ScheduleInstallment> schedule,
        LocalDate asOfDate,
        int gracePeriodDays,
        BigDecimal latePenaltyPct
    ) {
        Objects.requireNonNull(schedule, "Schedule cannot be null.");
        Objects.requireNonNull(asOfDate, "asOfDate cannot be null.");
        if (gracePeriodDays < 0) {
            throw new IllegalArgumentException("Grace period days cannot be negative.");
        }
        if (latePenaltyPct == null || latePenaltyPct.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Late penalty percentage cannot be null or negative.");
        }

        int maxDpd = 0;
        BigDecimal overduePrincipal = BigDecimal.ZERO;
        BigDecimal overdueInterest = BigDecimal.ZERO;
        BigDecimal accruedPenalty = BigDecimal.ZERO;
        List<Integer> overdueNumbers = new ArrayList<>();

        for (ScheduleInstallment row : schedule) {
            BigDecimal priOwed = row.principalDue().subtract(row.principalPaid()).max(BigDecimal.ZERO);
            BigDecimal intOwed = row.interestDue().subtract(row.interestPaid()).max(BigDecimal.ZERO);
            BigDecimal installmentUnpaid = priOwed.add(intOwed);

            if (installmentUnpaid.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }

            long dpd = ChronoUnit.DAYS.between(row.dueDate(), asOfDate);
            if (dpd > gracePeriodDays) {
                maxDpd = Math.max(maxDpd, (int) dpd);
                overduePrincipal = overduePrincipal.add(priOwed);
                overdueInterest = overdueInterest.add(intOwed);
                overdueNumbers.add(row.installmentNo());

                BigDecimal penalty = installmentUnpaid
                    .multiply(latePenaltyPct, HIGH_PRECISION)
                    .divide(ONE_HUNDRED, HIGH_PRECISION);
                accruedPenalty = accruedPenalty.add(roundCurrency(penalty));
            }
        }

        overduePrincipal = roundCurrency(overduePrincipal);
        overdueInterest = roundCurrency(overdueInterest);
        accruedPenalty = roundCurrency(accruedPenalty);
        BigDecimal totalOverdue = roundCurrency(overduePrincipal.add(overdueInterest).add(accruedPenalty));

        return new OverdueTrackingSummary(
            maxDpd,
            classifyDpdBucket(maxDpd),
            maxDpd >= NPL_DPD_THRESHOLD,
            overdueNumbers.size(),
            overduePrincipal,
            overdueInterest,
            accruedPenalty,
            totalOverdue,
            List.copyOf(overdueNumbers)
        );
    }

    public String classifyDpdBucket(int daysPastDue) {
        if (daysPastDue <= 0) return "Current (0d)";
        if (daysPastDue <= 30) return "1-30 DPD";
        if (daysPastDue <= 60) return "31-60 DPD";
        if (daysPastDue <= 90) return "61-90 DPD";
        return "90+ DPD (NPL)";
    }

    public void validateLoanInputs(
        BigDecimal principal,
        BigDecimal annualInterestRate,
        int tenureMonths,
        InterestMethod interestMethod,
        LocalDate disbursedDate
    ) {
        if (principal == null || principal.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Loan principal must be greater than zero.");
        }
        if (annualInterestRate == null
            || annualInterestRate.compareTo(BigDecimal.ZERO) < 0
            || annualInterestRate.compareTo(MAX_ANNUAL_RATE) > 0) {
            throw new IllegalArgumentException("Annual interest rate must be between 0% and 100%.");
        }
        if (tenureMonths < 1 || tenureMonths > MAX_TENURE_MONTHS) {
            throw new IllegalArgumentException("Loan duration must be between 1 and " + MAX_TENURE_MONTHS + " months.");
        }
        if (interestMethod == null) {
            throw new IllegalArgumentException("Interest calculation method is required.");
        }
        if (disbursedDate == null) {
            throw new IllegalArgumentException("Disbursed date is required.");
        }
    }

    public BigDecimal roundCurrency(BigDecimal value) {
        return value.setScale(CURRENCY_SCALE, BANKING_ROUNDING);
    }

    private BigDecimal normalizeAnnualInterestRate(BigDecimal annualInterestRate) {
        return annualInterestRate.setScale(4, BANKING_ROUNDING);
    }
}
