package com.loansphere.modules.loan.service;

import com.loansphere.common.enums.ApplicationStatus;
import com.loansphere.common.enums.EmploymentType;
import com.loansphere.common.enums.InterestMethod;
import com.loansphere.common.enums.KycStatus;
import com.loansphere.common.enums.LoanStatus;
import com.loansphere.common.enums.RiskBand;
import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.customer.entity.Customer;
import com.loansphere.modules.customer.repository.CustomerRepository;
import com.loansphere.modules.loan.dto.LoanDetailsResponse;
import com.loansphere.modules.loan.entity.Loan;
import com.loansphere.modules.loan.exception.DuplicateLoanException;
import com.loansphere.modules.loan.repository.LoanRepository;
import com.loansphere.modules.loan.repository.RepaymentScheduleRepository;
import com.loansphere.modules.origination.entity.LoanApplication;
import com.loansphere.modules.origination.repository.LoanApplicationRepository;
import com.loansphere.modules.product.entity.LoanType;
import com.loansphere.modules.product.repository.LoanTypeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.when;

@DataJpaTest
@Import({LoanService.class, LoanFinancialCalculator.class})
@TestPropertySource(properties = {
    "spring.flyway.enabled=false",
    "spring.jpa.hibernate.ddl-auto=create-drop"
})
class LoanServiceIntegrationTest {

    @Autowired
    private LoanService loanService;

    @Autowired
    private LoanRepository loanRepository;

    @Autowired
    private LoanApplicationRepository applicationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private LoanTypeRepository loanTypeRepository;

    @MockitoBean
    private RepaymentScheduleRepository scheduleRepository;

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void approvedApplication_createsLoanAndCompleteSchedule() {
        reset(scheduleRepository);
        when(scheduleRepository.saveAllAndFlush(anyList()))
            .thenAnswer(invocation -> invocation.getArgument(0));
        ApprovedApplicationFixture fixture = createApprovedApplication();

        LoanDetailsResponse response = loanService.createLoan(
            fixture.applicationId(),
            fixture.actorEmail()
        );

        assertEquals(LoanStatus.ACTIVE, response.status());
        assertEquals(0, response.principalAmount().compareTo(new BigDecimal("1000000.0000")));
        assertEquals(new BigDecimal("14.5000"), response.annualInterestRate());
        assertEquals(36, response.tenureMonths());
        assertEquals(0, response.emiAmount().compareTo(new BigDecimal("34420.9800")));
        assertEquals(0, response.processingFeeAmount().compareTo(new BigDecimal("15000.0000")));
        assertEquals(0, response.outstandingPrincipal().compareTo(new BigDecimal("1000000.0000")));
        assertEquals(0, response.outstandingInterest().compareTo(new BigDecimal("239155.1800")));
        assertEquals(36, response.schedule().size());
        assertEquals(0, response.schedule().get(35).closingBalance().compareTo(BigDecimal.ZERO));
        assertEquals(36, response.schedule().get(35).installmentNo());

        assertEquals(response.id(), loanService.getLoan(response.id()).id());
        assertEquals(
            response.id(),
            loanService.getLoanByApplicationId(fixture.applicationId()).id()
        );
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void nonApprovedApplication_rejected() {
        reset(scheduleRepository);
        ApprovedApplicationFixture fixture = createApprovedApplication();
        LoanApplication application = applicationRepository.findById(fixture.applicationId())
            .orElseThrow();
        application.setStatus(ApplicationStatus.PENDING);
        applicationRepository.saveAndFlush(application);

        assertThrows(
            IllegalStateException.class,
            () -> loanService.createLoan(
                fixture.applicationId(),
                fixture.actorEmail()
            )
        );
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void scheduleFailure_rollsBackLoanCreation() {
        reset(scheduleRepository);
        when(scheduleRepository.saveAllAndFlush(anyList()))
            .thenThrow(new RuntimeException("Schedule persistence failed."));
        ApprovedApplicationFixture fixture = createApprovedApplication();

        assertThrows(
            RuntimeException.class,
            () -> loanService.createLoan(
                fixture.applicationId(),
                fixture.actorEmail()
            )
        );

        assertTrue(loanRepository.findByApplicationId(fixture.applicationId()).isEmpty());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void concurrentCreation_allowsOnlyOneLoan() throws Exception {
        reset(scheduleRepository);
        when(scheduleRepository.saveAllAndFlush(anyList()))
            .thenAnswer(invocation -> invocation.getArgument(0));
        ApprovedApplicationFixture fixture = createApprovedApplication();

        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        Callable<String> create = () -> {
            ready.countDown();
            start.await();
            try {
                loanService.createLoan(
                    fixture.applicationId(),
                    fixture.actorEmail()
                );
                return "SUCCESS";
            } catch (DuplicateLoanException ex) {
                return "DUPLICATE";
            }
        };

        try {
            Future<String> first = executor.submit(create);
            Future<String> second = executor.submit(create);
            ready.await();
            start.countDown();

            int successes = 0;
            int duplicates = 0;
            for (String result : List.of(first.get(), second.get())) {
                if ("SUCCESS".equals(result)) {
                    successes++;
                } else if ("DUPLICATE".equals(result)) {
                    duplicates++;
                }
            }

            assertEquals(1, successes);
            assertEquals(1, duplicates);
            assertTrue(loanRepository.findByApplicationId(fixture.applicationId()).isPresent());
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void databaseUniqueConstraint_rejectsSecondLoanForApplication() {
        reset(scheduleRepository);
        when(scheduleRepository.saveAllAndFlush(anyList()))
            .thenAnswer(invocation -> invocation.getArgument(0));
        ApprovedApplicationFixture fixture = createApprovedApplication();
        loanService.createLoan(fixture.applicationId(), fixture.actorEmail());
        Loan first = loanRepository.findByApplicationId(fixture.applicationId()).orElseThrow();

        Loan duplicate = duplicateLoan(first);

        assertThrows(
            DataIntegrityViolationException.class,
            () -> loanRepository.saveAndFlush(duplicate)
        );
    }

    private ApprovedApplicationFixture createApprovedApplication() {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String actorEmail = "admin-" + suffix + "@example.test";
        User actor = user(actorEmail, "EMP-A-" + suffix, UserRole.ADMIN);
        User creator = user(
            "officer-" + suffix + "@example.test",
            "EMP-O-" + suffix,
            UserRole.LOAN_OFFICER
        );
        actor = userRepository.saveAndFlush(actor);
        creator = userRepository.saveAndFlush(creator);

        LoanType loanType = new LoanType();
        loanType.setCode("PL-" + suffix);
        loanType.setName("Personal Loan " + suffix);
        loanType.setInterestMethod(InterestMethod.REDUCING_BALANCE);
        loanType.setAnnualInterestRate(new BigDecimal("14.5000"));
        loanType.setMinAmount(new BigDecimal("100000.0000"));
        loanType.setMaxAmount(new BigDecimal("5000000.0000"));
        loanType.setMinTenureMonths(12);
        loanType.setMaxTenureMonths(60);
        loanType.setProcessingFeePct(new BigDecimal("1.5000"));
        loanType.setLatePenaltyPct(new BigDecimal("2.0000"));
        loanType.setGracePeriodDays(5);
        loanType.setActive(true);
        loanType = loanTypeRepository.saveAndFlush(loanType);

        Customer customer = new Customer();
        customer.setCustomerNo("CUST-" + suffix);
        customer.setNationalId("NIC-" + suffix);
        customer.setFullName("Test Customer");
        customer.setEmail("customer-" + suffix + "@example.test");
        customer.setPhone("+94110000000");
        customer.setDateOfBirth(LocalDate.of(1990, 1, 1));
        customer.setAddress("Test address");
        customer.setBranchCode("HEAD");
        customer.setEmploymentType(EmploymentType.SALARIED_PRIVATE);
        customer.setMonthlyIncome(new BigDecimal("300000.0000"));
        customer.setExistingMonthlyDebt(BigDecimal.ZERO);
        customer.setCreditScore(680);
        customer.setKycStatus(KycStatus.VERIFIED);
        customer.setCreatedBy(creator);
        customer = customerRepository.saveAndFlush(customer);

        LoanApplication application = new LoanApplication();
        application.setApplicationNo("APP-" + suffix);
        application.setCustomer(customer);
        application.setLoanType(loanType);
        application.setBranchCode("HEAD");
        application.setRequestedAmount(new BigDecimal("1000000.0000"));
        application.setRequestedTenureMonths(36);
        application.setAnnualInterestRate(new BigDecimal("14.5000"));
        application.setCalculatedEmi(new BigDecimal("34420.9800"));
        application.setDtiRatioPct(new BigDecimal("20.0000"));
        application.setRiskBand(RiskBand.LOW);
        application.setPurpose("Test purpose");
        application.setStatus(ApplicationStatus.APPROVED);
        application.setApprovedAmount(new BigDecimal("1000000.0000"));
        application.setApprovedRate(new BigDecimal("14.5000"));
        application.setApprovedTenureMonths(36);
        application.setCreatedBy(creator);
        application.setDecidedBy(actor);
        application.setDecisionRemarks("Approved.");
        application.setSubmittedAt(LocalDateTime.of(2026, 12, 27, 9, 0));
        application.setDecidedAt(LocalDateTime.of(2026, 12, 27, 9, 30));
        Long applicationId = applicationRepository.saveAndFlush(application).getId();
        return new ApprovedApplicationFixture(applicationId, actorEmail);
    }

    private User user(String email, String employeeId, UserRole role) {
        User user = new User();
        user.setEmployeeId(employeeId);
        user.setFullName(role == UserRole.ADMIN ? "Admin User" : "Loan Officer");
        user.setEmail(email);
        user.setPasswordHash("hash");
        user.setRole(role);
        user.setBranchCode("HEAD");
        user.setActive(true);
        return user;
    }

    private Loan duplicateLoan(Loan first) {
        Loan duplicate = new Loan();
        duplicate.setLoanNo("LN-DUPLICATE0001");
        duplicate.setApplication(first.getApplication());
        duplicate.setCustomer(first.getCustomer());
        duplicate.setLoanType(first.getLoanType());
        duplicate.setBranchCode(first.getBranchCode());
        duplicate.setPrincipalAmount(first.getPrincipalAmount());
        duplicate.setAnnualInterestRate(first.getAnnualInterestRate());
        duplicate.setTenureMonths(first.getTenureMonths());
        duplicate.setInterestMethod(first.getInterestMethod());
        duplicate.setEmiAmount(first.getEmiAmount());
        duplicate.setProcessingFeeAmount(first.getProcessingFeeAmount());
        duplicate.setOutstandingPrincipal(first.getOutstandingPrincipal());
        duplicate.setOutstandingInterest(first.getOutstandingInterest());
        duplicate.setOutstandingPenalty(first.getOutstandingPenalty());
        duplicate.setDaysPastDue(first.getDaysPastDue());
        duplicate.setStatus(LoanStatus.ACTIVE);
        duplicate.setDisbursedDate(first.getDisbursedDate());
        duplicate.setMaturityDate(first.getMaturityDate());
        duplicate.setDisbursedBy(first.getDisbursedBy());
        return duplicate;
    }

    private record ApprovedApplicationFixture(Long applicationId, String actorEmail) {}
}
