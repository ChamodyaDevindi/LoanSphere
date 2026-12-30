package com.loansphere.modules.loan.service;

import com.loansphere.common.enums.InterestMethod;
import com.loansphere.modules.loan.dto.LoanCalculationSummary;
import com.loansphere.modules.loan.dto.OutstandingBalanceSummary;
import com.loansphere.modules.loan.dto.OverdueTrackingSummary;
import com.loansphere.modules.loan.dto.ScheduleInstallment;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class LoanFinancialCalculatorTest {

    private final LoanFinancialCalculator calculator = new LoanFinancialCalculator();

    @Test
    void standardAmortizedLoan_100kAt12PctFor12Months_matchesKnownExample() {
        LoanCalculationSummary summary = calculator.calculateLoan(
            new BigDecimal("100000.00"),
            new BigDecimal("12.00"),
            12,
            InterestMethod.REDUCING_BALANCE,
            LocalDate.of(2026, 1, 1)
        );

        assertEquals(new BigDecimal("8884.88"), summary.monthlyInstallment());
        assertEquals(new BigDecimal("6618.53"), summary.totalInterest());
        assertEquals(new BigDecimal("106618.53"), summary.totalRepayment());
        assertEquals(12, summary.schedule().size());

        BigDecimal principalSum = summary.schedule().stream()
            .map(ScheduleInstallment::principalDue)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        assertEquals(new BigDecimal("100000.00"), principalSum);
        assertEquals(new BigDecimal("0.00"), summary.schedule().get(11).closingBalance());
    }

    @Test
    void reducingBalance_1mAt14_5PctFor36Months_reconcilesExactly() {
        LoanCalculationSummary summary = calculator.calculateLoan(
            new BigDecimal("1000000.00"),
            new BigDecimal("14.50"),
            36,
            InterestMethod.REDUCING_BALANCE,
            LocalDate.of(2026, 1, 15)
        );

        assertEquals(new BigDecimal("34420.98"), summary.monthlyInstallment());
        assertEquals(new BigDecimal("239155.18"), summary.totalInterest());
        assertEquals(new BigDecimal("1239155.18"), summary.totalRepayment());
        assertEquals(LocalDate.of(2029, 1, 15), summary.maturityDate());

        BigDecimal principalSum = summary.schedule().stream()
            .map(ScheduleInstallment::principalDue)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        assertEquals(0, new BigDecimal("1000000.00").compareTo(principalSum));
        assertEquals(0, BigDecimal.ZERO.compareTo(summary.schedule().get(35).closingBalance()));
    }

    @Test
    void zeroPercentInterest_dividesEvenlyWithFinalReconciliation() {
        LoanCalculationSummary summary = calculator.calculateLoan(
            new BigDecimal("10000.00"),
            BigDecimal.ZERO,
            3,
            InterestMethod.REDUCING_BALANCE,
            LocalDate.of(2026, 1, 1)
        );

        assertEquals(new BigDecimal("3333.33"), summary.monthlyInstallment());
        assertEquals(new BigDecimal("0.00"), summary.totalInterest());
        assertEquals(new BigDecimal("10000.00"), summary.totalRepayment());
        assertEquals(new BigDecimal("3333.34"), summary.schedule().get(2).principalDue());
    }

    @Test
    void flatRateLoan_calculatesSimpleInterestAcrossTenure() {
        LoanCalculationSummary summary = calculator.calculateLoan(
            new BigDecimal("120000.00"),
            new BigDecimal("10.00"),
            12,
            InterestMethod.FLAT_RATE,
            LocalDate.of(2026, 1, 1)
        );

        assertEquals(new BigDecimal("11000.00"), summary.monthlyInstallment());
        assertEquals(new BigDecimal("12000.00"), summary.totalInterest());
        assertEquals(new BigDecimal("132000.00"), summary.totalRepayment());
    }

    @Test
    void flatRateLoan_reconcilesFinalInterestToExactRoundedTotal() {
        LoanCalculationSummary summary = calculator.calculateLoan(
            new BigDecimal("1000.00"),
            new BigDecimal("5.00"),
            7,
            InterestMethod.FLAT_RATE,
            LocalDate.of(2026, 1, 1)
        );

        assertEquals(new BigDecimal("147.02"), summary.monthlyInstallment());
        assertEquals(new BigDecimal("29.17"), summary.totalInterest());
        assertEquals(new BigDecimal("1029.17"), summary.totalRepayment());

        BigDecimal principalSum = summary.schedule().stream()
            .map(ScheduleInstallment::principalDue)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal interestSum = summary.schedule().stream()
            .map(ScheduleInstallment::interestDue)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal repaymentSum = summary.schedule().stream()
            .map(ScheduleInstallment::totalDue)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        assertEquals(new BigDecimal("1000.00"), principalSum);
        assertEquals(new BigDecimal("29.17"), interestSum);
        assertEquals(new BigDecimal("1029.17"), repaymentSum);
        assertEquals(new BigDecimal("142.90"), summary.schedule().get(6).principalDue());
        assertEquals(new BigDecimal("4.15"), summary.schedule().get(6).interestDue());
        assertEquals(BigDecimal.ZERO.setScale(2), summary.schedule().get(6).closingBalance());
    }

    @Test
    void annualInterestRate_normalizesToFourDecimalPlacesBeforeCalculations() {
        LoanCalculationSummary rawRateSummary = calculator.calculateLoan(
            new BigDecimal("1000.00"),
            new BigDecimal("12.34567"),
            12,
            InterestMethod.REDUCING_BALANCE,
            LocalDate.of(2026, 1, 1)
        );
        LoanCalculationSummary normalizedRateSummary = calculator.calculateLoan(
            new BigDecimal("1000.00"),
            new BigDecimal("12.3457"),
            12,
            InterestMethod.REDUCING_BALANCE,
            LocalDate.of(2026, 1, 1)
        );

        assertEquals(new BigDecimal("12.3457"), rawRateSummary.annualInterestRate());
        assertEquals(normalizedRateSummary, rawRateSummary);
    }

    @Test
    void processingFee_preservesFourDecimalPrecision() {
        assertEquals(
            new BigDecimal("12.5001"),
            calculator.calculateProcessingFee(
                new BigDecimal("1000.01"),
                new BigDecimal("1.25")
            )
        );
        assertEquals(
            new BigDecimal("0.0000"),
            calculator.calculateProcessingFee(
                new BigDecimal("1000.00"),
                BigDecimal.ZERO
            )
        );
    }

    @Test
    void dueDatesAndMaturityDate_handleEndOfMonthClamping() {
        LoanCalculationSummary summary = calculator.calculateLoan(
            new BigDecimal("1000.00"),
            BigDecimal.ZERO,
            2,
            InterestMethod.REDUCING_BALANCE,
            LocalDate.of(2026, 1, 31)
        );

        assertEquals(LocalDate.of(2026, 2, 28), summary.schedule().get(0).dueDate());
        assertEquals(LocalDate.of(2026, 3, 31), summary.schedule().get(1).dueDate());
        assertEquals(summary.maturityDate(), summary.schedule().get(1).dueDate());
    }

    @Test
    void outstandingBalanceAndOverdueTracking_accruePenaltyAfterGracePeriod() {
        LoanCalculationSummary summary = calculator.calculateLoan(
            new BigDecimal("100000.00"),
            new BigDecimal("12.00"),
            12,
            InterestMethod.REDUCING_BALANCE,
            LocalDate.of(2026, 1, 1)
        );

        // Simulate first installment paid, rest unpaid
        ScheduleInstallment first = summary.schedule().get(0);
        ScheduleInstallment paidFirst = new ScheduleInstallment(
            first.installmentNo(), first.dueDate(), first.openingBalance(),
            first.principalDue(), first.interestDue(), first.penaltyDue(),
            first.principalDue(), first.interestDue(), first.penaltyDue(),
            first.closingBalance(), "PAID"
        );

        List<ScheduleInstallment> updated = new java.util.ArrayList<>(summary.schedule());
        updated.set(0, paidFirst);

        OutstandingBalanceSummary balance = calculator.calculateOutstandingBalance(updated);
        assertEquals(11, balance.unpaidInstallments());
        assertEquals(new BigDecimal("92115.12"), balance.outstandingPrincipal());

        // Evaluate 95 days past installment #2 due date (2026-03-01) -> NPL flagged
        OverdueTrackingSummary overdue = calculator.evaluateOverdue(
            updated,
            LocalDate.of(2026, 6, 4),
            5,
            new BigDecimal("2.00")
        );

        assertEquals(95, overdue.maxDaysPastDue());
        assertEquals("90+ DPD (NPL)", overdue.dpdBucket());
        assertTrue(overdue.nonPerformingLoan());
        assertTrue(overdue.overdueInstallmentCount() >= 3);
        assertTrue(overdue.accruedPenalty().compareTo(BigDecimal.ZERO) > 0);
    }

    @Test
    void invalidInputs_throwIllegalArgumentException() {
        assertThrows(IllegalArgumentException.class, () ->
            calculator.calculateMonthlyInstallment(BigDecimal.ZERO, new BigDecimal("10"), 12, InterestMethod.REDUCING_BALANCE));
        assertThrows(IllegalArgumentException.class, () ->
            calculator.calculateMonthlyInstallment(new BigDecimal("1000"), new BigDecimal("-1"), 12, InterestMethod.REDUCING_BALANCE));
        assertThrows(IllegalArgumentException.class, () ->
            calculator.calculateMonthlyInstallment(new BigDecimal("1000"), new BigDecimal("101"), 12, InterestMethod.REDUCING_BALANCE));
        assertThrows(IllegalArgumentException.class, () ->
            calculator.calculateMonthlyInstallment(new BigDecimal("1000"), new BigDecimal("10"), 0, InterestMethod.REDUCING_BALANCE));
        assertThrows(IllegalArgumentException.class, () ->
            calculator.calculateMonthlyInstallment(new BigDecimal("1000"), new BigDecimal("10"), 601, InterestMethod.REDUCING_BALANCE));
    }
}
