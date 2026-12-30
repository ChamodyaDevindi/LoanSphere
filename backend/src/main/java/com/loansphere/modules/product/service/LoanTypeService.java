package com.loansphere.modules.product.service;

import com.loansphere.modules.product.dto.LoanTypeResponse;
import com.loansphere.modules.product.entity.LoanType;
import com.loansphere.modules.product.repository.LoanTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class LoanTypeService {

    private final LoanTypeRepository loanTypeRepository;

    public LoanTypeService(LoanTypeRepository loanTypeRepository) {
        this.loanTypeRepository = loanTypeRepository;
    }

    @Transactional(readOnly = true)
    public List<LoanTypeResponse> listActiveLoanTypes() {
        return loanTypeRepository.findByActiveTrueOrderByNameAsc()
            .stream()
            .map(this::toResponse)
            .toList();
    }

    private LoanTypeResponse toResponse(LoanType loanType) {
        return new LoanTypeResponse(
            loanType.getId(),
            loanType.getCode(),
            loanType.getName(),
            loanType.getInterestMethod(),
            loanType.getAnnualInterestRate(),
            loanType.getMinAmount(),
            loanType.getMaxAmount(),
            loanType.getMinTenureMonths(),
            loanType.getMaxTenureMonths(),
            loanType.getProcessingFeePct()
        );
    }
}
