package com.loansphere.modules.repayment.repository;

import com.loansphere.common.enums.ApplicationStatus;
import com.loansphere.common.enums.EmploymentType;
import com.loansphere.common.enums.InterestMethod;
import com.loansphere.common.enums.KycStatus;
import com.loansphere.common.enums.LoanStatus;
import com.loansphere.common.enums.PaymentMethod;
import com.loansphere.common.enums.RepaymentEntryType;
import com.loansphere.common.enums.RepaymentStatus;
import com.loansphere.common.enums.RiskBand;
import com.loansphere.common.enums.ScheduleStatus;
import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.customer.entity.Customer;
import com.loansphere.modules.loan.entity.Loan;
import com.loansphere.modules.loan.entity.RepaymentSchedule;
import com.loansphere.modules.origination.entity.LoanApplication;
import com.loansphere.modules.product.entity.LoanType;
import com.loansphere.modules.repayment.entity.Repayment;
import com.loansphere.modules.repayment.entity.RepaymentAllocation;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.TestPropertySource;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DataJpaTest
@TestPropertySource(properties = {
    "spring.flyway.enabled=false",
    "spring.jpa.hibernate.ddl-auto=create-drop"
})
class RepaymentFoundationRepositoryTest {

    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private RepaymentRepository repaymentRepository;

    @Autowired
    private RepaymentAllocationRepository allocationRepository;

    @Test
    void allocationPersistsRelationshipsAndFourDecimalPrecision() {
        Fixture fixture = createFixture();
        Repayment repayment = repayment(fixture.loan(), "idem-precision");
        repaymentRepository.saveAndFlush(repayment);
        RepaymentSchedule schedule = schedule(fixture.loan(), 1);
        entityManager.persistAndFlush(schedule);

        RepaymentAllocation allocation = allocation(
            repayment,
            schedule,
            new BigDecimal("10.1234"),
            new BigDecimal("20.0000"),
            new BigDecimal("30.0000")
        );
        RepaymentAllocation saved = allocationRepository.saveAndFlush(allocation);
        entityManager.clear();

        RepaymentAllocation found = allocationRepository.findById(saved.getId()).orElseThrow();
        assertEquals(repayment.getId(), found.getRepayment().getId());
        assertEquals(schedule.getId(), found.getSchedule().getId());
        assertEquals(new BigDecimal("10.1234"), found.getAllocatedPenalty());
        assertEquals(4, found.getAllocatedPenalty().scale());
        assertNotNull(found.getCreatedAt());
    }

    @Test
    void duplicateRepaymentScheduleAllocationIsRejected() {
        Fixture fixture = createFixture();
        Repayment repayment = repayment(fixture.loan(), "idem-unique");
        repaymentRepository.saveAndFlush(repayment);
        RepaymentSchedule schedule = schedule(fixture.loan(), 1);
        entityManager.persistAndFlush(schedule);

        allocationRepository.saveAndFlush(allocation(
            repayment,
            schedule,
            BigDecimal.ZERO,
            new BigDecimal("10.0000"),
            new BigDecimal("20.0000")
        ));

        assertThrows(
            DataIntegrityViolationException.class,
            () -> allocationRepository.saveAndFlush(allocation(
                repayment,
                schedule,
                BigDecimal.ZERO,
                new BigDecimal("5.0000"),
                new BigDecimal("5.0000")
            ))
        );
    }

    @Test
    void negativeAllocationIsRejectedByDatabaseCheck() {
        Fixture fixture = createFixture();
        Repayment repayment = repayment(fixture.loan(), "idem-negative");
        repaymentRepository.saveAndFlush(repayment);
        RepaymentSchedule schedule = schedule(fixture.loan(), 1);
        entityManager.persistAndFlush(schedule);

        assertThrows(
            DataIntegrityViolationException.class,
            () -> allocationRepository.saveAndFlush(allocation(
                repayment,
                schedule,
                new BigDecimal("-0.0001"),
                BigDecimal.ZERO,
                BigDecimal.ZERO
            ))
        );
    }

    @Test
    void allZeroAllocationIsRejectedByDatabaseCheck() {
        Fixture fixture = createFixture();
        Repayment repayment = repayment(fixture.loan(), "idem-zero");
        repaymentRepository.saveAndFlush(repayment);
        RepaymentSchedule schedule = schedule(fixture.loan(), 1);
        entityManager.persistAndFlush(schedule);

        assertThrows(
            DataIntegrityViolationException.class,
            () -> allocationRepository.saveAndFlush(allocation(
                repayment,
                schedule,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.ZERO
            ))
        );
    }

    @Test
    void repositoryLookupsReturnIdempotencyMatchAndLoanHistory() {
        Fixture fixture = createFixture();
        Repayment first = repayment(fixture.loan(), "idem-history-1");
        Repayment second = repayment(fixture.loan(), "idem-history-2");
        repaymentRepository.saveAndFlush(first);
        repaymentRepository.saveAndFlush(second);

        assertEquals(
            first.getId(),
            repaymentRepository.findByIdempotencyKey("idem-history-1").orElseThrow().getId()
        );

        List<Repayment> history = repaymentRepository.findByLoanIdOrderByCreatedAtDescIdDesc(
            fixture.loan().getId()
        );
        assertEquals(2, history.size());
        assertTrue(history.get(0).getId() > history.get(1).getId());
    }

    @Test
    void allocationRepositoryReturnsAllocationsInInstallmentOrder() {
        Fixture fixture = createFixture();
        Repayment repayment = repayment(fixture.loan(), "idem-order");
        repaymentRepository.saveAndFlush(repayment);
        RepaymentSchedule secondSchedule = schedule(fixture.loan(), 2);
        RepaymentSchedule firstSchedule = schedule(fixture.loan(), 1);
        entityManager.persistAndFlush(secondSchedule);
        entityManager.persistAndFlush(firstSchedule);

        allocationRepository.saveAndFlush(allocation(
            repayment,
            secondSchedule,
            BigDecimal.ZERO,
            BigDecimal.ZERO,
            new BigDecimal("20.0000")
        ));
        allocationRepository.saveAndFlush(allocation(
            repayment,
            firstSchedule,
            BigDecimal.ZERO,
            new BigDecimal("10.0000"),
            BigDecimal.ZERO
        ));

        List<RepaymentAllocation> allocations =
            allocationRepository.findByRepaymentIdOrderByScheduleInstallmentNoAsc(
                repayment.getId()
            );

        assertEquals(2, allocations.size());
        assertEquals(1, allocations.get(0).getSchedule().getInstallmentNo());
        assertEquals(2, allocations.get(1).getSchedule().getInstallmentNo());
        assertTrue(allocationRepository.existsByRepaymentIdAndScheduleId(
            repayment.getId(),
            firstSchedule.getId()
        ));
    }

    private Fixture createFixture() {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        User maker = user("officer-" + suffix + "@example.test", "EMP-O-" + suffix, UserRole.LOAN_OFFICER, "Synthetic Officer");
        maker = entityManager.persistAndFlush(maker);

        User checker = user("admin-" + suffix + "@example.test", "EMP-A-" + suffix, UserRole.ADMIN, "Synthetic Admin");
        checker = entityManager.persistAndFlush(checker);

        LoanType loanType = loanType("PL-" + suffix);
        loanType = entityManager.persistAndFlush(loanType);

        Customer customer = customer(maker, "CUST-" + suffix, "NIC-" + suffix);
        customer = entityManager.persistAndFlush(customer);

        LoanApplication application = application(
            maker,
            checker,
            customer,
            loanType,
            "APP-" + suffix
        );
        application = entityManager.persistAndFlush(application);

        Loan loan = loan(checker, application, customer, loanType, "LN-" + suffix);
        loan = entityManager.persistAndFlush(loan);
        return new Fixture(loan);
    }

    private User user(String email, String employeeId, UserRole role, String fullName) {
        User user = new User();
        user.setEmployeeId(employeeId);
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash("hash");
        user.setRole(role);
        user.setBranchCode("HEAD");
        user.setActive(true);
        return user;
    }

    private LoanType loanType(String code) {
        LoanType loanType = new LoanType();
        loanType.setCode(code);
        loanType.setName("Synthetic Loan " + code);
        loanType.setInterestMethod(InterestMethod.REDUCING_BALANCE);
        loanType.setAnnualInterestRate(new BigDecimal("12.0000"));
        loanType.setMinAmount(new BigDecimal("1000.0000"));
        loanType.setMaxAmount(new BigDecimal("100000.0000"));
        loanType.setMinTenureMonths(1);
        loanType.setMaxTenureMonths(60);
        loanType.setProcessingFeePct(new BigDecimal("1.0000"));
        loanType.setLatePenaltyPct(BigDecimal.ZERO);
        loanType.setGracePeriodDays(5);
        loanType.setActive(true);
        return loanType;
    }

    private Customer customer(User actor, String customerNo, String nationalId) {
        Customer customer = new Customer();
        customer.setCustomerNo(customerNo);
        customer.setNationalId(nationalId);
        customer.setFullName("Synthetic Customer");
        customer.setEmail(customerNo.toLowerCase() + "@example.test");
        customer.setPhone("+94110000000");
        customer.setDateOfBirth(LocalDate.of(1990, 1, 1));
        customer.setAddress("Synthetic address");
        customer.setBranchCode("HEAD");
        customer.setEmploymentType(EmploymentType.SALARIED_PRIVATE);
        customer.setMonthlyIncome(new BigDecimal("100000.0000"));
        customer.setExistingMonthlyDebt(BigDecimal.ZERO);
        customer.setCreditScore(680);
        customer.setKycStatus(KycStatus.VERIFIED);
        customer.setCreatedBy(actor);
        return customer;
    }

    private LoanApplication application(
        User maker,
        User checker,
        Customer customer,
        LoanType loanType,
        String applicationNo
    ) {
        LoanApplication application = new LoanApplication();
        application.setApplicationNo(applicationNo);
        application.setCustomer(customer);
        application.setLoanType(loanType);
        application.setBranchCode("HEAD");
        application.setRequestedAmount(new BigDecimal("10000.0000"));
        application.setRequestedTenureMonths(12);
        application.setAnnualInterestRate(new BigDecimal("12.0000"));
        application.setCalculatedEmi(new BigDecimal("888.4900"));
        application.setDtiRatioPct(new BigDecimal("20.0000"));
        application.setRiskBand(RiskBand.LOW);
        application.setPurpose("Synthetic repayment test");
        application.setStatus(ApplicationStatus.APPROVED);
        application.setApprovedAmount(new BigDecimal("10000.0000"));
        application.setApprovedRate(new BigDecimal("12.0000"));
        application.setApprovedTenureMonths(12);
        application.setCreatedBy(maker);
        application.setDecidedBy(checker);
        application.setDecisionRemarks("Approved.");
        application.setSubmittedAt(LocalDateTime.of(2026, 12, 1, 9, 0));
        application.setDecidedAt(LocalDateTime.of(2026, 12, 1, 9, 30));
        return application;
    }

    private Loan loan(
        User actor,
        LoanApplication application,
        Customer customer,
        LoanType loanType,
        String loanNo
    ) {
        Loan loan = new Loan();
        loan.setLoanNo(loanNo);
        loan.setApplication(application);
        loan.setCustomer(customer);
        loan.setLoanType(loanType);
        loan.setBranchCode("HEAD");
        loan.setPrincipalAmount(new BigDecimal("10000.0000"));
        loan.setAnnualInterestRate(new BigDecimal("12.0000"));
        loan.setTenureMonths(12);
        loan.setInterestMethod(InterestMethod.REDUCING_BALANCE);
        loan.setEmiAmount(new BigDecimal("888.4900"));
        loan.setProcessingFeeAmount(new BigDecimal("100.0000"));
        loan.setOutstandingPrincipal(new BigDecimal("10000.0000"));
        loan.setOutstandingInterest(new BigDecimal("663.0000"));
        loan.setOutstandingPenalty(BigDecimal.ZERO);
        loan.setDaysPastDue(0);
        loan.setStatus(LoanStatus.ACTIVE);
        loan.setDisbursedDate(LocalDate.of(2026, 12, 1));
        loan.setMaturityDate(LocalDate.of(2027, 12, 1));
        loan.setDisbursedBy(actor);
        return loan;
    }

    private RepaymentSchedule schedule(Loan loan, int installmentNo) {
        RepaymentSchedule schedule = new RepaymentSchedule();
        schedule.setLoan(loan);
        schedule.setInstallmentNo(installmentNo);
        schedule.setDueDate(LocalDate.of(2027, 1, installmentNo));
        schedule.setOpeningBalance(new BigDecimal("10000.0000"));
        schedule.setPrincipalDue(new BigDecimal("800.0000"));
        schedule.setInterestDue(new BigDecimal("88.4900"));
        schedule.setPenaltyDue(BigDecimal.ZERO);
        schedule.setPrincipalPaid(BigDecimal.ZERO);
        schedule.setInterestPaid(BigDecimal.ZERO);
        schedule.setPenaltyPaid(BigDecimal.ZERO);
        schedule.setClosingBalance(new BigDecimal("9200.0000"));
        schedule.setStatus(ScheduleStatus.DUE);
        return schedule;
    }

    private Repayment repayment(Loan loan, String idempotencyKey) {
        Repayment repayment = new Repayment();
        repayment.setReceiptNo("RCP-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12));
        repayment.setIdempotencyKey(idempotencyKey);
        repayment.setLoan(loan);
        repayment.setAmount(new BigDecimal("888.4900"));
        repayment.setAllocatedPenalty(BigDecimal.ZERO);
        repayment.setAllocatedInterest(new BigDecimal("88.4900"));
        repayment.setAllocatedPrincipal(new BigDecimal("800.0000"));
        repayment.setPaymentDate(LocalDate.of(2026, 12, 28));
        repayment.setPaymentMethod(PaymentMethod.BANK_TRANSFER);
        repayment.setEntryType(RepaymentEntryType.PAYMENT);
        repayment.setStatus(RepaymentStatus.POSTED);
        repayment.setRecordedBy(loan.getDisbursedBy());
        return repayment;
    }

    private RepaymentAllocation allocation(
        Repayment repayment,
        RepaymentSchedule schedule,
        BigDecimal penalty,
        BigDecimal interest,
        BigDecimal principal
    ) {
        RepaymentAllocation allocation = new RepaymentAllocation();
        allocation.setRepayment(repayment);
        allocation.setSchedule(schedule);
        allocation.setAllocatedPenalty(penalty);
        allocation.setAllocatedInterest(interest);
        allocation.setAllocatedPrincipal(principal);
        return allocation;
    }

    private record Fixture(Loan loan) {}
}
