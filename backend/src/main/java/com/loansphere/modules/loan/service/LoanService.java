package com.loansphere.modules.loan.service;

import com.loansphere.common.enums.ApplicationStatus;
import com.loansphere.common.enums.LoanStatus;
import com.loansphere.common.enums.ScheduleStatus;
import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.loan.dto.LoanCalculationSummary;
import com.loansphere.modules.loan.dto.LoanDetailsResponse;
import com.loansphere.modules.loan.dto.RepaymentScheduleResponse;
import com.loansphere.modules.loan.dto.ScheduleInstallment;
import com.loansphere.modules.loan.entity.Loan;
import com.loansphere.modules.loan.entity.RepaymentSchedule;
import com.loansphere.modules.loan.exception.DuplicateLoanException;
import com.loansphere.modules.loan.exception.LoanNotFoundException;
import com.loansphere.modules.loan.repository.LoanRepository;
import com.loansphere.modules.loan.repository.RepaymentScheduleRepository;
import com.loansphere.modules.origination.entity.LoanApplication;
import com.loansphere.modules.origination.exception.LoanApplicationNotFoundException;
import com.loansphere.modules.origination.repository.LoanApplicationRepository;
import com.loansphere.modules.product.entity.LoanType;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@Service
public class LoanService {

    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");
    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Colombo");

    private final LoanApplicationRepository applicationRepository;
    private final LoanRepository loanRepository;
    private final RepaymentScheduleRepository scheduleRepository;
    private final UserRepository userRepository;
    private final LoanFinancialCalculator financialCalculator;

    public LoanService(
        LoanApplicationRepository applicationRepository,
        LoanRepository loanRepository,
        RepaymentScheduleRepository scheduleRepository,
        UserRepository userRepository,
        LoanFinancialCalculator financialCalculator
    ) {
        this.applicationRepository = applicationRepository;
        this.loanRepository = loanRepository;
        this.scheduleRepository = scheduleRepository;
        this.userRepository = userRepository;
        this.financialCalculator = financialCalculator;
    }

    @Transactional
    public LoanDetailsResponse createLoan(Long applicationId, String actorEmail) {
        User disburser = findDisburser(actorEmail);
        LoanApplication application = findApplicationForDisbursement(applicationId);
        validateApproved(application);
        validateApprovedValues(application);

        if (loanRepository.findByApplicationId(applicationId).isPresent()) {
            throw new DuplicateLoanException(applicationId);
        }

        LoanType loanType = application.getLoanType();
        LocalDate disbursedDate = LocalDate.now(BUSINESS_ZONE);
        LoanCalculationSummary calculation = financialCalculator.calculateLoan(
            application.getApprovedAmount(),
            application.getApprovedRate(),
            application.getApprovedTenureMonths(),
            loanType.getInterestMethod(),
            disbursedDate
        );

        Loan loan = buildLoan(
            application,
            disburser,
            calculation,
            disbursedDate
        );

        Loan savedLoan;
        try {
            savedLoan = loanRepository.saveAndFlush(loan);
        } catch (DataIntegrityViolationException ex) {
            throw new DuplicateLoanException(applicationId, ex);
        }

        List<RepaymentSchedule> scheduleRows = calculation.schedule().stream()
            .map(row -> toScheduleEntity(savedLoan, row))
            .toList();
        scheduleRepository.saveAllAndFlush(scheduleRows);

        return toResponse(savedLoan, scheduleRows);
    }

    @Transactional(readOnly = true)
    public LoanDetailsResponse getLoan(Long loanId) {
        Loan loan = loanRepository.findById(loanId)
            .orElseThrow(() -> new LoanNotFoundException(loanId));
        return toResponse(loan, scheduleRepository.findByLoanIdOrderByInstallmentNoAsc(loanId));
    }

    @Transactional(readOnly = true)
    public LoanDetailsResponse getLoanByApplicationId(Long applicationId) {
        Loan loan = loanRepository.findByApplicationId(applicationId)
            .orElseThrow(() -> new LoanNotFoundException(
                "No loan exists for application " + applicationId + "."
            ));
        return toResponse(
            loan,
            scheduleRepository.findByLoanIdOrderByInstallmentNoAsc(loan.getId())
        );
    }

    private User findDisburser(String actorEmail) {
        User actor = userRepository.findByEmailIgnoreCase(actorEmail)
            .orElseThrow(() -> new IllegalStateException("Authenticated user was not found."));
        if (!actor.isActive()
            || (actor.getRole() != UserRole.ADMIN && actor.getRole() != UserRole.LOAN_OFFICER)) {
            throw new IllegalStateException(
                "Only ADMIN or LOAN_OFFICER users can disburse loans."
            );
        }
        return actor;
    }

    private LoanApplication findApplicationForDisbursement(Long applicationId) {
        return applicationRepository.findByIdForDisbursement(applicationId)
            .orElseThrow(() -> new LoanApplicationNotFoundException(applicationId));
    }

    private void validateApproved(LoanApplication application) {
        if (application.getStatus() != ApplicationStatus.APPROVED) {
            throw new IllegalStateException(
                "Only APPROVED applications can be disbursed."
            );
        }
    }

    private void validateApprovedValues(LoanApplication application) {
        if (application.getApprovedAmount() == null
            || application.getApprovedRate() == null
            || application.getApprovedTenureMonths() == null) {
            throw new IllegalStateException(
                "Approved amount, rate, and tenure are required for disbursement."
            );
        }
        if (application.getApprovedAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Approved amount must be greater than zero.");
        }
        if (application.getApprovedRate().compareTo(BigDecimal.ZERO) < 0
            || application.getApprovedRate().compareTo(ONE_HUNDRED) > 0) {
            throw new IllegalArgumentException(
                "Approved rate must be between 0% and 100%."
            );
        }
        int approvedTenure = application.getApprovedTenureMonths();
        int maximumTenure = application.getLoanType().getMaxTenureMonths();
        if (approvedTenure < 1 || approvedTenure > maximumTenure) {
            throw new IllegalArgumentException(
                "Approved tenure must be between 1 and "
                    + maximumTenure
                    + " months for loan type "
                    + application.getLoanType().getCode()
                    + "."
            );
        }
    }

    private Loan buildLoan(
        LoanApplication application,
        User disburser,
        LoanCalculationSummary calculation,
        LocalDate disbursedDate
    ) {
        LoanType loanType = application.getLoanType();
        BigDecimal processingFee = application.getApprovedAmount()
            .multiply(loanType.getProcessingFeePct())
            .divide(ONE_HUNDRED, 2, RoundingMode.HALF_EVEN)
            .setScale(4, RoundingMode.HALF_EVEN);

        Loan loan = new Loan();
        loan.setLoanNo(generateLoanNumber());
        loan.setApplication(application);
        loan.setCustomer(application.getCustomer());
        loan.setLoanType(loanType);
        loan.setBranchCode(application.getBranchCode());
        loan.setPrincipalAmount(calculation.principal());
        loan.setAnnualInterestRate(calculation.annualInterestRate());
        loan.setTenureMonths(calculation.tenureMonths());
        loan.setInterestMethod(calculation.interestMethod());
        loan.setEmiAmount(calculation.monthlyInstallment());
        loan.setProcessingFeeAmount(processingFee);
        loan.setOutstandingPrincipal(calculation.principal());
        loan.setOutstandingInterest(calculation.totalInterest());
        loan.setOutstandingPenalty(BigDecimal.ZERO.setScale(4, RoundingMode.HALF_EVEN));
        loan.setDaysPastDue(0);
        loan.setStatus(LoanStatus.ACTIVE);
        loan.setDisbursedDate(disbursedDate);
        loan.setMaturityDate(calculation.maturityDate());
        loan.setDisbursedBy(disburser);
        return loan;
    }

    private RepaymentSchedule toScheduleEntity(
        Loan loan,
        ScheduleInstallment row
    ) {
        RepaymentSchedule schedule = new RepaymentSchedule();
        schedule.setLoan(loan);
        schedule.setInstallmentNo(row.installmentNo());
        schedule.setDueDate(row.dueDate());
        schedule.setOpeningBalance(row.openingBalance());
        schedule.setPrincipalDue(row.principalDue());
        schedule.setInterestDue(row.interestDue());
        schedule.setPenaltyDue(row.penaltyDue());
        schedule.setPrincipalPaid(row.principalPaid());
        schedule.setInterestPaid(row.interestPaid());
        schedule.setPenaltyPaid(row.penaltyPaid());
        schedule.setClosingBalance(row.closingBalance());
        schedule.setStatus(ScheduleStatus.valueOf(row.status()));
        return schedule;
    }

    private LoanDetailsResponse toResponse(
        Loan loan,
        List<RepaymentSchedule> scheduleRows
    ) {
        return new LoanDetailsResponse(
            loan.getId(),
            loan.getLoanNo(),
            loan.getApplication().getId(),
            loan.getCustomer().getId(),
            loan.getLoanType().getId(),
            loan.getBranchCode(),
            loan.getPrincipalAmount(),
            loan.getAnnualInterestRate(),
            loan.getTenureMonths(),
            loan.getInterestMethod(),
            loan.getEmiAmount(),
            loan.getProcessingFeeAmount(),
            loan.getOutstandingPrincipal(),
            loan.getOutstandingInterest(),
            loan.getOutstandingPenalty(),
            loan.getDaysPastDue(),
            loan.getStatus(),
            loan.getDisbursedDate(),
            loan.getMaturityDate(),
            loan.getDisbursedBy().getFullName(),
            loan.getCreatedAt(),
            loan.getUpdatedAt(),
            scheduleRows.stream().map(this::toScheduleResponse).toList()
        );
    }

    private RepaymentScheduleResponse toScheduleResponse(RepaymentSchedule schedule) {
        return new RepaymentScheduleResponse(
            schedule.getId(),
            schedule.getInstallmentNo(),
            schedule.getDueDate(),
            schedule.getOpeningBalance(),
            schedule.getPrincipalDue(),
            schedule.getInterestDue(),
            schedule.getPenaltyDue(),
            schedule.getPrincipalPaid(),
            schedule.getInterestPaid(),
            schedule.getPenaltyPaid(),
            schedule.getClosingBalance(),
            schedule.getStatus(),
            schedule.getPaidDate()
        );
    }

    private String generateLoanNumber() {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        return "LN-" + suffix.toUpperCase();
    }
}
