package com.loansphere.modules.origination.dto;

import com.loansphere.common.enums.ApplicationStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record LoanApplicationDecisionResponse(
    Long applicationId,
    String applicationNo,
    ApplicationStatus status,
    String decidedByName,
    String decidedByEmail,
    String decisionRemarks,
    BigDecimal approvedAmount,
    BigDecimal approvedRate,
    Integer approvedTenureMonths,
    LocalDateTime decidedAt
) {}
