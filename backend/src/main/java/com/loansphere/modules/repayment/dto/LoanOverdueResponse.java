package com.loansphere.modules.repayment.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record LoanOverdueResponse(
    LocalDate asOfDate,
    int maxDaysPastDue,
    String dpdBucket,
    boolean nonPerformingLoan,
    int overdueInstallmentCount,
    BigDecimal overduePrincipal,
    BigDecimal overdueInterest,
    BigDecimal accruedPenalty,
    BigDecimal totalOverdue,
    List<Integer> overdueInstallmentNumbers
) {}
