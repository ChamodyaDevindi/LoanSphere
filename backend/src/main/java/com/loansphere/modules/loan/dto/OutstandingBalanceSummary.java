package com.loansphere.modules.loan.dto;

import java.math.BigDecimal;

public record OutstandingBalanceSummary(
    BigDecimal outstandingPrincipal,
    BigDecimal outstandingInterest,
    BigDecimal outstandingPenalty,
    BigDecimal totalOutstanding,
    int unpaidInstallments
) {}
