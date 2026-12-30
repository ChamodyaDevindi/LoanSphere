package com.loansphere.modules.product.dto;

import com.loansphere.common.enums.InterestMethod;

import java.math.BigDecimal;

public record LoanTypeResponse(
    Long id,
    String code,
    String name,
    InterestMethod interestMethod,
    BigDecimal annualInterestRate,
    BigDecimal minAmount,
    BigDecimal maxAmount,
    Integer minTenureMonths,
    Integer maxTenureMonths,
    BigDecimal processingFeePct
) {}
