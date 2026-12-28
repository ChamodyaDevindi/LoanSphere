package com.loansphere.modules.origination.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoanApplicationRejectionRequest(
    @NotBlank(message = "Decision remarks are required.")
    @Size(max = 1000, message = "Decision remarks cannot exceed 1000 characters.")
    String remarks
) {}
