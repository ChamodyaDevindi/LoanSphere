package com.loansphere.modules.customer.service;

import com.loansphere.common.enums.KycStatus;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.customer.dto.CustomerCreateRequest;
import com.loansphere.modules.customer.dto.CustomerDetailsResponse;
import com.loansphere.modules.customer.dto.CustomerListResponse;
import com.loansphere.modules.customer.dto.CustomerUpdateRequest;
import com.loansphere.modules.customer.entity.Customer;
import com.loansphere.modules.customer.exception.CustomerNotFoundException;
import com.loansphere.modules.customer.exception.DuplicateCustomerException;
import com.loansphere.modules.customer.repository.CustomerRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.UUID;

@Service
public class CustomerService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final int DEFAULT_CREDIT_SCORE = 680;

    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;

    public CustomerService(CustomerRepository customerRepository, UserRepository userRepository) {
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CustomerDetailsResponse createCustomer(CustomerCreateRequest request, String actorEmail) {
        String normalizedNationalId = request.nationalId().trim().toUpperCase();
        if (customerRepository.existsByNationalIdIgnoreCase(normalizedNationalId)) {
            throw new DuplicateCustomerException(maskNationalId(normalizedNationalId));
        }

        User actor = findActor(actorEmail);
        Customer customer = new Customer();
        customer.setCustomerNo(generateCustomerNumber());
        customer.setNationalId(normalizedNationalId);
        customer.setFullName(request.fullName().trim());
        customer.setEmail(request.email().trim().toLowerCase());
        customer.setPhone(request.phone().trim());
        customer.setDateOfBirth(request.dateOfBirth());
        customer.setAddress(request.address().trim());
        customer.setBranchCode(request.branchCode().trim());
        customer.setEmploymentType(request.employmentType());
        customer.setEmployerName(normalizeOptional(request.employerName()));
        customer.setMonthlyIncome(request.monthlyIncome());
        customer.setExistingMonthlyDebt(request.existingMonthlyDebt());
        customer.setCreditScore(request.creditScore() == null
            ? DEFAULT_CREDIT_SCORE
            : request.creditScore());
        customer.setCreatedBy(actor);

        return toDetails(customerRepository.save(customer));
    }

    @Transactional(readOnly = true)
    public Page<CustomerListResponse> listCustomers(
        String query,
        String branchCode,
        KycStatus kycStatus,
        Pageable pageable
    ) {
        validatePageSize(pageable);
        return customerRepository.searchCustomers(
            normalizeOptional(query),
            normalizeOptional(branchCode),
            kycStatus,
            pageable
        ).map(this::toListResponse);
    }

    @Transactional(readOnly = true)
    public CustomerDetailsResponse getCustomer(Long customerId) {
        return toDetails(findCustomer(customerId));
    }

    @Transactional
    public CustomerDetailsResponse updateCustomer(
        Long customerId,
        CustomerUpdateRequest request
    ) {
        Customer customer = findCustomer(customerId);
        customer.setFullName(request.fullName().trim());
        customer.setEmail(request.email().trim().toLowerCase());
        customer.setPhone(request.phone().trim());
        customer.setDateOfBirth(request.dateOfBirth());
        customer.setAddress(request.address().trim());
        customer.setBranchCode(request.branchCode().trim());
        customer.setEmploymentType(request.employmentType());
        customer.setEmployerName(normalizeOptional(request.employerName()));
        customer.setMonthlyIncome(request.monthlyIncome());
        customer.setExistingMonthlyDebt(request.existingMonthlyDebt());
        customer.setCreditScore(request.creditScore());
        return toDetails(customerRepository.save(customer));
    }

    private Customer findCustomer(Long customerId) {
        return customerRepository.findById(customerId)
            .orElseThrow(() -> new CustomerNotFoundException(customerId));
    }

    private User findActor(String actorEmail) {
        return userRepository.findByEmailIgnoreCase(actorEmail)
            .orElseThrow(() -> new BadCredentialsException("Authenticated user was not found."));
    }

    private void validatePageSize(Pageable pageable) {
        if (pageable.getPageSize() > MAX_PAGE_SIZE) {
            throw new IllegalArgumentException("Page size cannot exceed " + MAX_PAGE_SIZE + ".");
        }
    }

    private String normalizeOptional(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private String generateCustomerNumber() {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        return "CUST-" + suffix;
    }

    private CustomerListResponse toListResponse(Customer customer) {
        return new CustomerListResponse(
            customer.getId(),
            customer.getCustomerNo(),
            maskNationalId(customer.getNationalId()),
            customer.getFullName(),
            customer.getEmail(),
            customer.getPhone(),
            customer.getBranchCode(),
            customer.getMonthlyIncome(),
            customer.getExistingMonthlyDebt(),
            customer.getCreditScore(),
            customer.getKycStatus(),
            customer.getCreatedAt(),
            customer.getUpdatedAt()
        );
    }

    private CustomerDetailsResponse toDetails(Customer customer) {
        return new CustomerDetailsResponse(
            customer.getId(),
            customer.getCustomerNo(),
            maskNationalId(customer.getNationalId()),
            customer.getFullName(),
            customer.getEmail(),
            customer.getPhone(),
            customer.getDateOfBirth(),
            customer.getAddress(),
            customer.getBranchCode(),
            customer.getEmploymentType(),
            customer.getEmployerName(),
            customer.getMonthlyIncome(),
            customer.getExistingMonthlyDebt(),
            customer.getCreditScore(),
            customer.getKycStatus(),
            customer.getCreatedAt(),
            customer.getUpdatedAt()
        );
    }

    private String maskNationalId(String nationalId) {
        String clean = nationalId == null ? "" : nationalId.trim();
        if (clean.length() <= 4) {
            return clean;
        }
        return "*".repeat(clean.length() - 4) + clean.substring(clean.length() - 4);
    }
}
