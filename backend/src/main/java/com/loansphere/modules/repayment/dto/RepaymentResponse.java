package com.loansphere.modules.repayment.dto;

import com.loansphere.common.enums.PaymentMethod;
import com.loansphere.common.enums.RepaymentEntryType;
import com.loansphere.common.enums.RepaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record RepaymentResponse(
    Long id,
    String receiptNo,
    Long loanId,
    BigDecimal amount,
    BigDecimal allocatedPenalty,
    BigDecimal allocatedInterest,
    BigDecimal allocatedPrincipal,
    LocalDate paymentDate,
    PaymentMethod paymentMethod,
    String referenceNo,
    RepaymentEntryType entryType,
    RepaymentStatus status,
    String recordedByEmail,
    LocalDateTime createdAt,
    List<RepaymentAllocationResponse> allocations
) {}
