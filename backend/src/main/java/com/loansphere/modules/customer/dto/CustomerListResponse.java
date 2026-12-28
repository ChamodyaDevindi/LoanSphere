package com.loansphere.modules.customer.dto;

import com.loansphere.common.enums.KycStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CustomerListResponse(
    Long id,
    String customerNo,
    String nationalIdMasked,
    String fullName,
    String email,
    String phone,
    String branchCode,
    BigDecimal monthlyIncome,
    BigDecimal existingMonthlyDebt,
    Integer creditScore,
    KycStatus kycStatus,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
