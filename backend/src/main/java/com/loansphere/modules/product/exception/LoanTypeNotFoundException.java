package com.loansphere.modules.product.exception;

public class LoanTypeNotFoundException extends RuntimeException {

    public LoanTypeNotFoundException(Long loanTypeId) {
        super("Loan type not found or inactive: " + loanTypeId);
    }
}
