package com.loansphere.modules.loan.dto;

import java.math.BigDecimal;
import java.util.List;

public record OverdueTrackingSummary(
    int maxDaysPastDue,
    String dpdBucket,
    boolean nonPerformingLoan,
    int overdueInstallmentCount,
    BigDecimal overduePrincipal,
    BigDecimal overdueInterest,
    BigDecimal accruedPenalty,
    BigDecimal totalOverdueAmount,
    List<Integer> overdueInstallmentNumbers
) {}
