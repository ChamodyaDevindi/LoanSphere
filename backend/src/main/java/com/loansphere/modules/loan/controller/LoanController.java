package com.loansphere.modules.loan.controller;

import com.loansphere.modules.loan.dto.LoanDetailsResponse;
import com.loansphere.modules.loan.service.LoanService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/loans")
@PreAuthorize("hasRole('ADMIN') or hasRole('LOAN_OFFICER')")
public class LoanController {

    private final LoanService loanService;

    public LoanController(LoanService loanService) {
        this.loanService = loanService;
    }

    @PostMapping("/from-application/{applicationId}")
    @ResponseStatus(HttpStatus.CREATED)
    public LoanDetailsResponse create(
        @PathVariable Long applicationId,
        Authentication authentication
    ) {
        return loanService.createLoan(applicationId, authentication.getName());
    }

    @GetMapping("/{loanId}")
    public LoanDetailsResponse get(@PathVariable Long loanId) {
        return loanService.getLoan(loanId);
    }

    @GetMapping("/application/{applicationId}")
    public LoanDetailsResponse getByApplication(@PathVariable Long applicationId) {
        return loanService.getLoanByApplicationId(applicationId);
    }
}
