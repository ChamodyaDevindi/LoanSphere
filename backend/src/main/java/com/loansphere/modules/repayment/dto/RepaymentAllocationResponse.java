package com.loansphere.modules.repayment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RepaymentAllocationResponse(
    Long id,
    Long repaymentId,
    Long scheduleId,
    Integer installmentNo,
    BigDecimal allocatedPenalty,
    BigDecimal allocatedInterest,
    BigDecimal allocatedPrincipal,
    LocalDateTime createdAt
) {}
