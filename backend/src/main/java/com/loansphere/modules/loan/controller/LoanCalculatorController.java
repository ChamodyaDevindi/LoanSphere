package com.loansphere.modules.loan.controller;

import com.loansphere.modules.loan.dto.LoanCalculationSummary;
import com.loansphere.modules.loan.dto.LoanCalculatorRequest;
import com.loansphere.modules.loan.service.LoanFinancialCalculator;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/calculator")
@Tag(name = "Financial Calculator", description = "Authoritative BigDecimal EMI & amortization preview API")
public class LoanCalculatorController {

    private final LoanFinancialCalculator calculator;

    public LoanCalculatorController(LoanFinancialCalculator calculator) {
        this.calculator = calculator;
    }

    @PostMapping("/preview")
    @Operation(summary = "Preview monthly installment, total interest, total repayment, and exact schedule")
    public LoanCalculationSummary preview(@Valid @RequestBody LoanCalculatorRequest request) {
        LocalDate startDate = request.disbursedDate() != null ? request.disbursedDate() : LocalDate.now();
        return calculator.calculateLoan(
            request.principal(),
            request.annualInterestRate(),
            request.tenureMonths(),
            request.interestMethod(),
            startDate
        );
    }
}
