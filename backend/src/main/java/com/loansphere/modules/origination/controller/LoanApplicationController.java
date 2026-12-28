package com.loansphere.modules.origination.controller;

import com.loansphere.common.enums.ApplicationStatus;
import com.loansphere.modules.origination.dto.LoanApplicationCreateRequest;
import com.loansphere.modules.origination.dto.LoanApplicationApprovalRequest;
import com.loansphere.modules.origination.dto.LoanApplicationDecisionResponse;
import com.loansphere.modules.origination.dto.LoanApplicationDetailsResponse;
import com.loansphere.modules.origination.dto.LoanApplicationListResponse;
import com.loansphere.modules.origination.dto.LoanApplicationRejectionRequest;
import com.loansphere.modules.origination.service.LoanApplicationDecisionService;
import com.loansphere.modules.origination.service.LoanApplicationService;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/applications")
@PreAuthorize("hasRole('ADMIN') or hasRole('LOAN_OFFICER')")
public class LoanApplicationController {

    private final LoanApplicationService applicationService;
    private final LoanApplicationDecisionService decisionService;

    public LoanApplicationController(
        LoanApplicationService applicationService,
        LoanApplicationDecisionService decisionService
    ) {
        this.applicationService = applicationService;
        this.decisionService = decisionService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LoanApplicationDetailsResponse create(
        @Valid @RequestBody LoanApplicationCreateRequest request,
        Authentication authentication
    ) {
        return applicationService.createApplication(request, authentication.getName());
    }

    @GetMapping
    public Page<LoanApplicationListResponse> list(
        @RequestParam(required = false) String query,
        @RequestParam(required = false) Long customerId,
        @RequestParam(required = false) Long loanTypeId,
        @RequestParam(required = false) ApplicationStatus status,
        @RequestParam(required = false) String branchCode,
        @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
        Pageable pageable
    ) {
        return applicationService.listApplications(
            query,
            customerId,
            loanTypeId,
            status,
            branchCode,
            pageable
        );
    }

    @GetMapping("/{applicationId}")
    public LoanApplicationDetailsResponse get(@PathVariable Long applicationId) {
        return applicationService.getApplication(applicationId);
    }

    @PostMapping("/{applicationId}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public LoanApplicationDecisionResponse approve(
        @PathVariable Long applicationId,
        @Valid @RequestBody LoanApplicationApprovalRequest request,
        Authentication authentication
    ) {
        return decisionService.approve(
            applicationId,
            request,
            authentication.getName()
        );
    }

    @PostMapping("/{applicationId}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public LoanApplicationDecisionResponse reject(
        @PathVariable Long applicationId,
        @Valid @RequestBody LoanApplicationRejectionRequest request,
        Authentication authentication
    ) {
        return decisionService.reject(
            applicationId,
            request,
            authentication.getName()
        );
    }
}
