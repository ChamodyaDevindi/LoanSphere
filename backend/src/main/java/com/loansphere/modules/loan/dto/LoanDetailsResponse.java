package com.loansphere.modules.loan.dto;

import com.loansphere.common.enums.InterestMethod;
import com.loansphere.common.enums.LoanStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record LoanDetailsResponse(
    Long id,
    String loanNo,
    Long applicationId,
    Long customerId,
    Long loanTypeId,
    String branchCode,
    BigDecimal principalAmount,
    BigDecimal annualInterestRate,
    Integer tenureMonths,
    InterestMethod interestMethod,
    BigDecimal emiAmount,
    BigDecimal processingFeeAmount,
    BigDecimal outstandingPrincipal,
    BigDecimal outstandingInterest,
    BigDecimal outstandingPenalty,
    Integer daysPastDue,
    LoanStatus status,
    LocalDate disbursedDate,
    LocalDate maturityDate,
    String disbursedByName,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    List<RepaymentScheduleResponse> schedule
) {}
