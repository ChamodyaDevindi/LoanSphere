package com.loansphere.modules.loan.exception;

public class LoanNotFoundException extends RuntimeException {

    public LoanNotFoundException(Long loanId) {
        super("Loan " + loanId + " was not found.");
    }

    public LoanNotFoundException(String applicationIdMessage) {
        super(applicationIdMessage);
    }
}
