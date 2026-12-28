package com.loansphere.modules.origination.service;

import com.loansphere.common.enums.ApplicationStatus;
import com.loansphere.common.enums.RiskBand;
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
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class LoanApplicationService {

    private static final int MAX_PAGE_SIZE = 100;

    private final LoanApplicationRepository applicationRepository;
    private final CustomerRepository customerRepository;
    private final LoanTypeRepository loanTypeRepository;
    private final UserRepository userRepository;
    private final LoanFinancialCalculator financialCalculator;

    public LoanApplicationService(
        LoanApplicationRepository applicationRepository,
        CustomerRepository customerRepository,
        LoanTypeRepository loanTypeRepository,
        UserRepository userRepository,
        LoanFinancialCalculator financialCalculator
    ) {
        this.applicationRepository = applicationRepository;
        this.customerRepository = customerRepository;
        this.loanTypeRepository = loanTypeRepository;
        this.userRepository = userRepository;
        this.financialCalculator = financialCalculator;
    }

    @Transactional
    public LoanApplicationDetailsResponse createApplication(
        LoanApplicationCreateRequest request,
        String actorEmail
    ) {
        Customer customer = customerRepository.findById(request.customerId())
            .orElseThrow(() -> new CustomerNotFoundException(request.customerId()));
        LoanType loanType = loanTypeRepository.findByIdAndActiveTrue(request.loanTypeId())
            .orElseThrow(() -> new LoanTypeNotFoundException(request.loanTypeId()));
        User actor = userRepository.findByEmailIgnoreCase(actorEmail)
            .orElseThrow(() -> new BadCredentialsException("Authenticated user was not found."));

        validateAmount(request.requestedAmount(), loanType);
        validateTenure(request.tenureMonths(), loanType);
        validateAnnualRate(request.annualInterestRate());

        BigDecimal requestedAmount = request.requestedAmount().setScale(
            4,
            LoanFinancialCalculator.BANKING_ROUNDING
        );
        BigDecimal annualInterestRate = request.annualInterestRate().setScale(
            4,
            LoanFinancialCalculator.BANKING_ROUNDING
        );
        BigDecimal calculatedEmi = financialCalculator.calculateMonthlyInstallment(
            requestedAmount,
            annualInterestRate,
            request.tenureMonths(),
            loanType.getInterestMethod()
        ).setScale(4, LoanFinancialCalculator.BANKING_ROUNDING);

        LoanApplication application = new LoanApplication();
        application.setApplicationNo(generateApplicationNumber());
        application.setCustomer(customer);
        application.setLoanType(loanType);
        application.setBranchCode(customer.getBranchCode());
        application.setRequestedAmount(requestedAmount);
        application.setRequestedTenureMonths(request.tenureMonths());
        application.setAnnualInterestRate(annualInterestRate);
        application.setCalculatedEmi(calculatedEmi);
        application.setDtiRatioPct(BigDecimal.ZERO);
        application.setRiskBand(RiskBand.LOW);
        application.setPurpose(request.purpose().trim());
        application.setStatus(request.submit() ? ApplicationStatus.PENDING : ApplicationStatus.DRAFT);
        application.setSubmittedAt(request.submit() ? LocalDateTime.now() : null);
        application.setCreatedBy(actor);

        return toDetails(applicationRepository.save(application));
    }

    @Transactional(readOnly = true)
    public Page<LoanApplicationListResponse> listApplications(
        String query,
        Long customerId,
        Long loanTypeId,
        ApplicationStatus status,
        String branchCode,
        Pageable pageable
    ) {
        validatePageSize(pageable);
        return applicationRepository.searchApplications(
            normalizeOptional(query),
            customerId,
            loanTypeId,
            status,
            normalizeOptional(branchCode),
            pageable
        ).map(this::toListResponse);
    }

    @Transactional(readOnly = true)
    public LoanApplicationDetailsResponse getApplication(Long applicationId) {
        LoanApplication application = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new LoanApplicationNotFoundException(applicationId));
        return toDetails(application);
    }

    private void validateAmount(BigDecimal requestedAmount, LoanType loanType) {
        if (requestedAmount.compareTo(loanType.getMinAmount()) < 0
            || requestedAmount.compareTo(loanType.getMaxAmount()) > 0) {
            throw new IllegalArgumentException(
                "Requested amount must be between "
                    + loanType.getMinAmount()
                    + " and "
                    + loanType.getMaxAmount()
                    + " for loan type "
                    + loanType.getCode()
                    + "."
            );
        }
    }

    private void validateTenure(int tenureMonths, LoanType loanType) {
        if (tenureMonths < loanType.getMinTenureMonths()
            || tenureMonths > loanType.getMaxTenureMonths()) {
            throw new IllegalArgumentException(
                "Tenure must be between "
                    + loanType.getMinTenureMonths()
                    + " and "
                    + loanType.getMaxTenureMonths()
                    + " months for loan type "
                    + loanType.getCode()
                    + "."
            );
        }
    }

    private void validateAnnualRate(BigDecimal annualInterestRate) {
        if (annualInterestRate.compareTo(BigDecimal.ZERO) < 0
            || annualInterestRate.compareTo(new BigDecimal("100")) > 0) {
            throw new IllegalArgumentException(
                "Annual interest rate must be between 0% and 100%."
            );
        }
    }

    private void validatePageSize(Pageable pageable) {
        if (pageable.getPageSize() > MAX_PAGE_SIZE) {
            throw new IllegalArgumentException("Page size cannot exceed " + MAX_PAGE_SIZE + ".");
        }
    }

    private String normalizeOptional(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private String generateApplicationNumber() {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        return "APP-" + suffix;
    }

    private LoanApplicationListResponse toListResponse(LoanApplication application) {
        Customer customer = application.getCustomer();
        LoanType loanType = application.getLoanType();
        return new LoanApplicationListResponse(
            application.getId(),
            application.getApplicationNo(),
            customer.getId(),
            customer.getCustomerNo(),
            customer.getFullName(),
            loanType.getId(),
            loanType.getCode(),
            loanType.getName(),
            application.getRequestedAmount(),
            application.getAnnualInterestRate(),
            application.getRequestedTenureMonths(),
            application.getCalculatedEmi(),
            application.getPurpose(),
            application.getStatus(),
            application.getSubmittedAt(),
            application.getCreatedAt(),
            application.getUpdatedAt()
        );
    }

    private LoanApplicationDetailsResponse toDetails(LoanApplication application) {
        Customer customer = application.getCustomer();
        LoanType loanType = application.getLoanType();
        return new LoanApplicationDetailsResponse(
            application.getId(),
            application.getApplicationNo(),
            customer.getId(),
            customer.getCustomerNo(),
            customer.getFullName(),
            loanType.getId(),
            loanType.getCode(),
            loanType.getName(),
            loanType.getInterestMethod(),
            application.getBranchCode(),
            application.getRequestedAmount(),
            application.getAnnualInterestRate(),
            application.getRequestedTenureMonths(),
            application.getCalculatedEmi(),
            application.getPurpose(),
            application.getStatus(),
            application.getApprovedAmount(),
            application.getApprovedRate(),
            application.getApprovedTenureMonths(),
            application.getSubmittedAt(),
            application.getCreatedAt(),
            application.getUpdatedAt()
        );
    }
}
