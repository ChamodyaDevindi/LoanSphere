package com.loansphere.modules.loan.exception;

public class DuplicateLoanException extends RuntimeException {

    public DuplicateLoanException(Long applicationId) {
        super("A loan already exists for application " + applicationId + ".");
    }

    public DuplicateLoanException(Long applicationId, Throwable cause) {
        super("A loan already exists for application " + applicationId + ".", cause);
    }
}
