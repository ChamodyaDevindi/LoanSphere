package com.loansphere.modules.loan.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Immutable representation of a single installment in an amortization schedule.
 */
public record ScheduleInstallment(
    int installmentNo,
    LocalDate dueDate,
    BigDecimal openingBalance,
    BigDecimal principalDue,
    BigDecimal interestDue,
    BigDecimal penaltyDue,
    BigDecimal principalPaid,
    BigDecimal interestPaid,
    BigDecimal penaltyPaid,
    BigDecimal closingBalance,
    String status
) {
    public BigDecimal totalDue() {
        return principalDue.add(interestDue).add(penaltyDue);
    }

    public BigDecimal totalPaid() {
        return principalPaid.add(interestPaid).add(penaltyPaid);
    }

    public BigDecimal remainingDue() {
        return totalDue().subtract(totalPaid()).max(BigDecimal.ZERO);
    }
}
