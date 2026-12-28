package com.loansphere.modules.origination.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record LoanApplicationCreateRequest(
    @NotNull(message = "Customer is required.")
    Long customerId,

    @NotNull(message = "Loan type is required.")
    Long loanTypeId,

    @NotNull(message = "Requested amount is required.")
    @DecimalMin(value = "0.01", message = "Requested amount must be greater than zero.")
    BigDecimal requestedAmount,

    @NotNull(message = "Annual interest rate is required.")
    @DecimalMin(value = "0.00", message = "Annual interest rate cannot be negative.")
    @DecimalMax(value = "100.00", message = "Annual interest rate cannot exceed 100%.")
    BigDecimal annualInterestRate,

    @Min(value = 1, message = "Tenure must be at least 1 month.")
    @Max(value = 600, message = "Tenure cannot exceed 600 months.")
    int tenureMonths,

    @NotBlank(message = "Loan purpose is required.")
    @Size(max = 300, message = "Loan purpose cannot exceed 300 characters.")
    String purpose,

    boolean submit
) {}
