package com.loansphere.modules.customer.controller;

import com.loansphere.common.enums.KycStatus;
import com.loansphere.modules.customer.dto.CustomerCreateRequest;
import com.loansphere.modules.customer.dto.CustomerDetailsResponse;
import com.loansphere.modules.customer.dto.CustomerListResponse;
import com.loansphere.modules.customer.dto.CustomerUpdateRequest;
import com.loansphere.modules.customer.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/customers")
@PreAuthorize("hasRole('ADMIN') or hasRole('LOAN_OFFICER')")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CustomerDetailsResponse create(
        @Valid @RequestBody CustomerCreateRequest request,
        Authentication authentication
    ) {
        return customerService.createCustomer(request, authentication.getName());
    }

    @GetMapping
    public Page<CustomerListResponse> list(
        @RequestParam(required = false) String query,
        @RequestParam(required = false) String branchCode,
        @RequestParam(required = false) KycStatus kycStatus,
        @PageableDefault(size = 20, sort = "fullName", direction = Sort.Direction.ASC)
        Pageable pageable
    ) {
        return customerService.listCustomers(query, branchCode, kycStatus, pageable);
    }

    @GetMapping("/{customerId}")
    public CustomerDetailsResponse get(@PathVariable Long customerId) {
        return customerService.getCustomer(customerId);
    }

    @PutMapping("/{customerId}")
    public CustomerDetailsResponse update(
        @PathVariable Long customerId,
        @Valid @RequestBody CustomerUpdateRequest request
    ) {
        return customerService.updateCustomer(customerId, request);
    }
}
