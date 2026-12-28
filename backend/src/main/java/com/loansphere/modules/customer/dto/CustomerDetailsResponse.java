package com.loansphere.modules.customer.dto;

import com.loansphere.common.enums.EmploymentType;
import com.loansphere.common.enums.KycStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record CustomerDetailsResponse(
    Long id,
    String customerNo,
    String nationalIdMasked,
    String fullName,
    String email,
    String phone,
    LocalDate dateOfBirth,
    String address,
    String branchCode,
    EmploymentType employmentType,
    String employerName,
    BigDecimal monthlyIncome,
    BigDecimal existingMonthlyDebt,
    Integer creditScore,
    KycStatus kycStatus,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
