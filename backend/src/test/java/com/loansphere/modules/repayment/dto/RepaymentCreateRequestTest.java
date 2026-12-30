package com.loansphere.modules.repayment.dto;

import com.loansphere.common.enums.PaymentMethod;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RepaymentCreateRequestTest {

    private final Validator validator =
        Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void validRequestHasNoViolations() {
        RepaymentCreateRequest request = new RepaymentCreateRequest(
            new BigDecimal("100.0000"),
            PaymentMethod.BANK_TRANSFER,
            "BANK-REF-001",
            null,
            "Synthetic repayment"
        );

        assertTrue(validator.validate(request).isEmpty());
    }

    @Test
    void invalidAmountAndFieldsProduceViolations() {
        RepaymentCreateRequest request = new RepaymentCreateRequest(
            BigDecimal.ZERO,
            null,
            "R".repeat(65),
            null,
            "R".repeat(1001)
        );

        Set<ConstraintViolation<RepaymentCreateRequest>> violations =
            validator.validate(request);

        assertEquals(4, violations.size());
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("amount")));
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("paymentMethod")));
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("referenceNo")));
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("remarks")));
    }

    @Test
    void excessiveFractionalPrecisionIsRejected() {
        RepaymentCreateRequest request = validRequest(new BigDecimal("100.00001"));

        assertTrue(validator.validate(request).stream()
            .anyMatch(v -> v.getPropertyPath().toString().equals("amount")));
    }

    @Test
    void amountExceedingDecimalCapacityIsRejected() {
        RepaymentCreateRequest request = validRequest(new BigDecimal("1000000000000000.0000"));

        assertTrue(validator.validate(request).stream()
            .anyMatch(v -> v.getPropertyPath().toString().equals("amount")));
    }

    private RepaymentCreateRequest validRequest(BigDecimal amount) {
        return new RepaymentCreateRequest(
            amount,
            PaymentMethod.BANK_TRANSFER,
            "BANK-REF-001",
            null,
            "Synthetic repayment"
        );
    }
}
