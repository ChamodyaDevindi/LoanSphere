package com.loansphere.modules.customer.exception;

public class DuplicateCustomerException extends RuntimeException {

    public DuplicateCustomerException(String nationalId) {
        super("A customer with this national ID already exists: " + nationalId);
    }
}
