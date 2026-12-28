package com.loansphere.modules.loan.dto;

import com.loansphere.common.enums.InterestMethod;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Complete financial summary of a calculated loan contract including its reconciled schedule.
 */
public record LoanCalculationSummary(
    BigDecimal principal,
    BigDecimal annualInterestRate,
    int tenureMonths,
    InterestMethod interestMethod,
    BigDecimal monthlyInstallment,
    BigDecimal totalInterest,
    BigDecimal totalRepayment,
    LocalDate disbursedDate,
    LocalDate maturityDate,
    List<ScheduleInstallment> schedule
) {}
