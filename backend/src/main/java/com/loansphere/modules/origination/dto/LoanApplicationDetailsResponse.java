package com.loansphere.modules.origination.dto;

import com.loansphere.common.enums.ApplicationStatus;
import com.loansphere.common.enums.InterestMethod;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record LoanApplicationDetailsResponse(
    Long id,
    String applicationNo,
    Long customerId,
    String customerNo,
    String customerName,
    Long loanTypeId,
    String loanTypeCode,
    String loanTypeName,
    InterestMethod interestMethod,
    String branchCode,
    BigDecimal requestedAmount,
    BigDecimal annualInterestRate,
    Integer tenureMonths,
    BigDecimal calculatedEmi,
    String purpose,
    ApplicationStatus status,
    BigDecimal approvedAmount,
    BigDecimal approvedRate,
    Integer approvedTenureMonths,
    LocalDateTime submittedAt,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
