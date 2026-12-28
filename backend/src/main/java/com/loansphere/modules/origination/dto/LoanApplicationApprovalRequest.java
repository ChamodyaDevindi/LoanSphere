package com.loansphere.modules.origination.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record LoanApplicationApprovalRequest(
    @NotBlank(message = "Decision remarks are required.")
    @Size(max = 1000, message = "Decision remarks cannot exceed 1000 characters.")
    String remarks,

    @DecimalMin(value = "0.01", message = "Approved amount must be greater than zero.")
    BigDecimal approvedAmount,

    @DecimalMin(value = "0.00", message = "Approved rate cannot be negative.")
    @DecimalMax(value = "100.00", message = "Approved rate cannot exceed 100%.")
    BigDecimal approvedRate,

    @NotNull(message = "Approved tenure is required.")
    @Min(value = 1, message = "Approved tenure must be at least one month.")
    Integer approvedTenureMonths
) {}
