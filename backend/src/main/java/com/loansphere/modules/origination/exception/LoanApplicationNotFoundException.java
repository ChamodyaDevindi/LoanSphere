package com.loansphere.modules.origination.exception;

public class LoanApplicationNotFoundException extends RuntimeException {

    public LoanApplicationNotFoundException(Long applicationId) {
        super("Loan application not found: " + applicationId);
    }
}
