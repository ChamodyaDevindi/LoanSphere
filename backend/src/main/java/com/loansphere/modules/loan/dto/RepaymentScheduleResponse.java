package com.loansphere.modules.loan.dto;

import com.loansphere.common.enums.ScheduleStatus;

import java.math.BigDecimal;
import java.time.LocalDate;

public record RepaymentScheduleResponse(
    Long id,
    Integer installmentNo,
    LocalDate dueDate,
    BigDecimal openingBalance,
    BigDecimal principalDue,
    BigDecimal interestDue,
    BigDecimal penaltyDue,
    BigDecimal principalPaid,
    BigDecimal interestPaid,
    BigDecimal penaltyPaid,
    BigDecimal closingBalance,
    ScheduleStatus status,
    LocalDate paidDate
) {}
