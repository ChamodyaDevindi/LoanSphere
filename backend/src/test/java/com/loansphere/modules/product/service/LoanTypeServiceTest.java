package com.loansphere.modules.product.service;

import com.loansphere.common.enums.InterestMethod;
import com.loansphere.modules.product.dto.LoanTypeResponse;
import com.loansphere.modules.product.entity.LoanType;
import com.loansphere.modules.product.repository.LoanTypeRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class LoanTypeServiceTest {

    private final LoanTypeRepository loanTypeRepository = mock(LoanTypeRepository.class);
    private final LoanTypeService loanTypeService = new LoanTypeService(loanTypeRepository);

    @Test
    void listActiveLoanTypes_returnsMappedResponses() {
        when(loanTypeRepository.findByActiveTrueOrderByNameAsc())
            .thenReturn(List.of(loanType()));

        List<LoanTypeResponse> result = loanTypeService.listActiveLoanTypes();

        assertEquals(1, result.size());
        assertEquals("PL-01", result.get(0).code());
        assertEquals(InterestMethod.REDUCING_BALANCE, result.get(0).interestMethod());
        assertEquals(new BigDecimal("100000.0000"), result.get(0).minAmount());
    }

    private LoanType loanType() {
        LoanType loanType = new LoanType();
        loanType.setId(1L);
        loanType.setCode("PL-01");
        loanType.setName("Personal Loan");
        loanType.setInterestMethod(InterestMethod.REDUCING_BALANCE);
        loanType.setAnnualInterestRate(new BigDecimal("14.5000"));
        loanType.setMinAmount(new BigDecimal("100000.0000"));
        loanType.setMaxAmount(new BigDecimal("5000000.0000"));
        loanType.setMinTenureMonths(12);
        loanType.setMaxTenureMonths(60);
        loanType.setProcessingFeePct(new BigDecimal("1.5000"));
        loanType.setActive(true);
        return loanType;
    }
}
