package com.loansphere.modules.origination.dto;

import com.loansphere.common.enums.ApplicationStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record LoanApplicationListResponse(
    Long id,
    String applicationNo,
    Long customerId,
    String customerNo,
    String customerName,
    Long loanTypeId,
    String loanTypeCode,
    String loanTypeName,
    BigDecimal requestedAmount,
    BigDecimal annualInterestRate,
    Integer tenureMonths,
    BigDecimal calculatedEmi,
    String purpose,
    ApplicationStatus status,
    LocalDateTime submittedAt,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
