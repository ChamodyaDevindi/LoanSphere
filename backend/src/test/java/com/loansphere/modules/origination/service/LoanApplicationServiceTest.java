package com.loansphere.modules.origination.service;

import com.loansphere.common.enums.ApplicationStatus;
import com.loansphere.common.enums.InterestMethod;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.customer.entity.Customer;
import com.loansphere.modules.customer.exception.CustomerNotFoundException;
import com.loansphere.modules.customer.repository.CustomerRepository;
import com.loansphere.modules.loan.service.LoanFinancialCalculator;
import com.loansphere.modules.origination.dto.LoanApplicationCreateRequest;
import com.loansphere.modules.origination.dto.LoanApplicationDetailsResponse;
import com.loansphere.modules.origination.dto.LoanApplicationListResponse;
import com.loansphere.modules.origination.entity.LoanApplication;
import com.loansphere.modules.origination.exception.LoanApplicationNotFoundException;
import com.loansphere.modules.origination.repository.LoanApplicationRepository;
import com.loansphere.modules.product.entity.LoanType;
import com.loansphere.modules.product.exception.LoanTypeNotFoundException;
import com.loansphere.modules.product.repository.LoanTypeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class LoanApplicationServiceTest {

    private final LoanApplicationRepository applicationRepository =
        mock(LoanApplicationRepository.class);
    private final CustomerRepository customerRepository = mock(CustomerRepository.class);
    private final LoanTypeRepository loanTypeRepository = mock(LoanTypeRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final LoanFinancialCalculator financialCalculator =
        mock(LoanFinancialCalculator.class);
    private final LoanApplicationService applicationService =
        new LoanApplicationService(
            applicationRepository,
            customerRepository,
            loanTypeRepository,
            userRepository,
            financialCalculator
        );

    @Test
    void createApplication_usesFinancialCalculatorAndPersistsPendingApplication() {
        Customer customer = customer();
        LoanType loanType = loanType();
        User actor = actor();
        when(customerRepository.findById(10L)).thenReturn(Optional.of(customer));
        when(loanTypeRepository.findByIdAndActiveTrue(5L)).thenReturn(Optional.of(loanType));
        when(userRepository.findByEmailIgnoreCase("officer@example.test"))
            .thenReturn(Optional.of(actor));
        when(financialCalculator.calculateMonthlyInstallment(
            new BigDecimal("1000000.0000"),
            new BigDecimal("14.5000"),
            36,
            InterestMethod.REDUCING_BALANCE
        )).thenReturn(new BigDecimal("34420.98"));
        when(applicationRepository.save(any(LoanApplication.class))).thenAnswer(invocation -> {
            LoanApplication application = invocation.getArgument(0);
            application.setId(20L);
            ReflectionTestUtils.setField(
                application,
                "createdAt",
                LocalDateTime.of(2026, 1, 1, 10, 0)
            );
            ReflectionTestUtils.setField(
                application,
                "updatedAt",
                LocalDateTime.of(2026, 1, 1, 10, 0)
            );
            return application;
        });

        LoanApplicationDetailsResponse response = applicationService.createApplication(
            createRequest(false),
            "officer@example.test"
        );

        assertEquals(ApplicationStatus.DRAFT, response.status());
        assertEquals(new BigDecimal("34420.9800"), response.calculatedEmi());
        assertEquals("HEAD", response.branchCode());
        assertNotNull(response.applicationNo());
        verify(financialCalculator).calculateMonthlyInstallment(
            new BigDecimal("1000000.0000"),
            new BigDecimal("14.5000"),
            36,
            InterestMethod.REDUCING_BALANCE
        );
    }

    @Test
    void createApplication_withSubmitTrue_setsPendingAndSubmittedAt() {
        when(customerRepository.findById(10L)).thenReturn(Optional.of(customer()));
        when(loanTypeRepository.findByIdAndActiveTrue(5L)).thenReturn(Optional.of(loanType()));
        when(userRepository.findByEmailIgnoreCase("officer@example.test"))
            .thenReturn(Optional.of(actor()));
        when(financialCalculator.calculateMonthlyInstallment(
            any(BigDecimal.class),
            any(BigDecimal.class),
            any(Integer.class),
            any(InterestMethod.class)
        )).thenReturn(new BigDecimal("34420.98"));
        when(applicationRepository.save(any(LoanApplication.class))).thenAnswer(invocation -> {
            LoanApplication application = invocation.getArgument(0);
            application.setId(20L);
            ReflectionTestUtils.setField(
                application,
                "createdAt",
                LocalDateTime.of(2026, 1, 1, 10, 0)
            );
            ReflectionTestUtils.setField(
                application,
                "updatedAt",
                LocalDateTime.of(2026, 1, 1, 10, 0)
            );
            return application;
        });

        LoanApplicationDetailsResponse response = applicationService.createApplication(
            createRequest(true),
            "officer@example.test"
        );

        assertEquals(ApplicationStatus.PENDING, response.status());
        assertNotNull(response.submittedAt());
    }

    @Test
    void createApplication_withAmountOutsideLoanType_rejectsRequest() {
        when(customerRepository.findById(10L)).thenReturn(Optional.of(customer()));
        when(loanTypeRepository.findByIdAndActiveTrue(5L)).thenReturn(Optional.of(loanType()));
        when(userRepository.findByEmailIgnoreCase("officer@example.test"))
            .thenReturn(Optional.of(actor()));

        LoanApplicationCreateRequest request = new LoanApplicationCreateRequest(
            10L,
            5L,
            new BigDecimal("50000.00"),
            new BigDecimal("14.5000"),
            36,
            "Test purpose",
            false
        );

        assertThrows(
            IllegalArgumentException.class,
            () -> applicationService.createApplication(request, "officer@example.test")
        );
    }

    @Test
    void createApplication_withTenureOutsideLoanType_rejectsRequest() {
        when(customerRepository.findById(10L)).thenReturn(Optional.of(customer()));
        when(loanTypeRepository.findByIdAndActiveTrue(5L)).thenReturn(Optional.of(loanType()));
        when(userRepository.findByEmailIgnoreCase("officer@example.test"))
            .thenReturn(Optional.of(actor()));

        LoanApplicationCreateRequest request = new LoanApplicationCreateRequest(
            10L,
            5L,
            new BigDecimal("1000000.00"),
            new BigDecimal("14.5000"),
            11,
            "Test purpose",
            false
        );

        assertThrows(
            IllegalArgumentException.class,
            () -> applicationService.createApplication(request, "officer@example.test")
        );
    }

    @Test
    void createApplication_withMissingCustomer_returnsNotFound() {
        when(customerRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(
            CustomerNotFoundException.class,
            () -> applicationService.createApplication(
                createRequest(false),
                "officer@example.test"
            )
        );
    }

    @Test
    void createApplication_withMissingLoanType_returnsNotFound() {
        when(customerRepository.findById(10L)).thenReturn(Optional.of(customer()));
        when(loanTypeRepository.findByIdAndActiveTrue(5L)).thenReturn(Optional.empty());

        assertThrows(
            LoanTypeNotFoundException.class,
            () -> applicationService.createApplication(
                createRequest(false),
                "officer@example.test"
            )
        );
    }

    @Test
    void listApplications_appliesFiltersAndPagination() {
        LoanApplication application = application();
        Pageable pageable = PageRequest.of(0, 20);
        when(applicationRepository.searchApplications(
            "personal",
            10L,
            5L,
            ApplicationStatus.DRAFT,
            "HEAD",
            pageable
        )).thenReturn(new PageImpl<>(List.of(application), pageable, 1));

        Page<LoanApplicationListResponse> result = applicationService.listApplications(
            " personal ",
            10L,
            5L,
            ApplicationStatus.DRAFT,
            " HEAD ",
            pageable
        );

        assertEquals(1, result.getTotalElements());
        assertEquals("APP-123456789012", result.getContent().get(0).applicationNo());
        verify(applicationRepository).searchApplications(
            "personal",
            10L,
            5L,
            ApplicationStatus.DRAFT,
            "HEAD",
            pageable
        );
    }

    @Test
    void getApplication_whenMissing_returnsNotFound() {
        when(applicationRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(
            LoanApplicationNotFoundException.class,
            () -> applicationService.getApplication(99L)
        );
    }

    private LoanApplicationCreateRequest createRequest(boolean submit) {
        return new LoanApplicationCreateRequest(
            10L,
            5L,
            new BigDecimal("1000000.00"),
            new BigDecimal("14.5000"),
            36,
            "Test purpose",
            submit
        );
    }

    private Customer customer() {
        Customer customer = new Customer();
        customer.setId(10L);
        customer.setCustomerNo("CUST-123456789012");
        customer.setFullName("Test Customer");
        customer.setBranchCode("HEAD");
        return customer;
    }

    private LoanType loanType() {
        LoanType loanType = new LoanType();
        loanType.setId(5L);
        loanType.setCode("PL-01");
        loanType.setName("Personal Loan");
        loanType.setInterestMethod(InterestMethod.REDUCING_BALANCE);
        loanType.setAnnualInterestRate(new BigDecimal("14.5000"));
        loanType.setMinAmount(new BigDecimal("100000.0000"));
        loanType.setMaxAmount(new BigDecimal("5000000.0000"));
        loanType.setMinTenureMonths(12);
        loanType.setMaxTenureMonths(60);
        loanType.setActive(true);
        return loanType;
    }

    private User actor() {
        User user = new User();
        user.setId(1L);
        user.setEmail("officer@example.test");
        return user;
    }

    private LoanApplication application() {
        LoanApplication application = new LoanApplication();
        application.setId(20L);
        application.setApplicationNo("APP-123456789012");
        application.setCustomer(customer());
        application.setLoanType(loanType());
        application.setBranchCode("HEAD");
        application.setRequestedAmount(new BigDecimal("1000000.0000"));
        application.setRequestedTenureMonths(36);
        application.setAnnualInterestRate(new BigDecimal("14.5000"));
        application.setCalculatedEmi(new BigDecimal("34420.9800"));
        application.setPurpose("Test purpose");
        application.setStatus(ApplicationStatus.DRAFT);
        ReflectionTestUtils.setField(
            application,
            "createdAt",
            LocalDateTime.of(2026, 1, 1, 10, 0)
        );
        ReflectionTestUtils.setField(
            application,
            "updatedAt",
            LocalDateTime.of(2026, 1, 1, 10, 0)
        );
        return application;
    }
}
