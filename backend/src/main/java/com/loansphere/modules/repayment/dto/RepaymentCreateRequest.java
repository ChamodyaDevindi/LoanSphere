package com.loansphere.modules.repayment.dto;

import com.loansphere.common.enums.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record RepaymentCreateRequest(
    @NotNull(message = "Repayment amount is required.")
    @DecimalMin(value = "0.0001", message = "Repayment amount must be greater than zero.")
    @Digits(
        integer = 15,
        fraction = 4,
        message = "Repayment amount must fit DECIMAL(19,4)."
    )
    BigDecimal amount,

    @NotNull(message = "Payment method is required.")
    PaymentMethod paymentMethod,

    @Size(max = 64, message = "Reference number cannot exceed 64 characters.")
    String referenceNo,

    LocalDate paymentDate,

    @Size(max = 1000, message = "Remarks cannot exceed 1000 characters.")
    String remarks
) {}
