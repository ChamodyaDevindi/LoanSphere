package com.loansphere.modules.loan.dto;

import com.loansphere.common.enums.InterestMethod;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record LoanCalculatorRequest(
    @NotNull(message = "Principal is required.")
    @DecimalMin(value = "0.01", message = "Principal must be greater than zero.")
    BigDecimal principal,

    @NotNull(message = "Annual interest rate is required.")
    @DecimalMin(value = "0.00", message = "Annual interest rate cannot be negative.")
    @DecimalMax(value = "100.00", message = "Annual interest rate cannot exceed 100%.")
    BigDecimal annualInterestRate,

    @Min(value = 1, message = "Loan duration must be at least 1 month.")
    @Max(value = 600, message = "Loan duration cannot exceed 600 months.")
    int tenureMonths,

    @NotNull(message = "Interest method is required.")
    InterestMethod interestMethod,

    LocalDate disbursedDate
) {}
