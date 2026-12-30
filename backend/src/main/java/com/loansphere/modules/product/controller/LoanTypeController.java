package com.loansphere.modules.product.controller;

import com.loansphere.modules.product.dto.LoanTypeResponse;
import com.loansphere.modules.product.service.LoanTypeService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/loan-types")
@PreAuthorize("hasRole('ADMIN') or hasRole('LOAN_OFFICER')")
public class LoanTypeController {

    private final LoanTypeService loanTypeService;

    public LoanTypeController(LoanTypeService loanTypeService) {
        this.loanTypeService = loanTypeService;
    }

    @GetMapping
    public List<LoanTypeResponse> list() {
        return loanTypeService.listActiveLoanTypes();
    }
}
