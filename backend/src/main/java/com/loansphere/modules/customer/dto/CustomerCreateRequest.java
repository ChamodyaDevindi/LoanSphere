package com.loansphere.modules.customer.dto;

import com.loansphere.common.enums.EmploymentType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CustomerCreateRequest(
    @NotBlank(message = "Full name is required.")
    @Size(max = 150, message = "Full name cannot exceed 150 characters.")
    String fullName,

    @NotBlank(message = "National ID is required.")
    @Size(max = 30, message = "National ID cannot exceed 30 characters.")
    String nationalId,

    @NotBlank(message = "Email is required.")
    @Email(message = "A valid email address is required.")
    @Size(max = 160, message = "Email cannot exceed 160 characters.")
    String email,

    @NotBlank(message = "Phone is required.")
    @Size(max = 30, message = "Phone cannot exceed 30 characters.")
    String phone,

    @NotNull(message = "Date of birth is required.")
    @Past(message = "Date of birth must be in the past.")
    LocalDate dateOfBirth,

    @NotBlank(message = "Address is required.")
    @Size(max = 300, message = "Address cannot exceed 300 characters.")
    String address,

    @NotBlank(message = "Branch code is required.")
    @Size(max = 20, message = "Branch code cannot exceed 20 characters.")
    String branchCode,

    @NotNull(message = "Employment type is required.")
    EmploymentType employmentType,

    @Size(max = 150, message = "Employer name cannot exceed 150 characters.")
    String employerName,

    @NotNull(message = "Monthly income is required.")
    @DecimalMin(value = "0.0", inclusive = true, message = "Monthly income cannot be negative.")
    BigDecimal monthlyIncome,

    @NotNull(message = "Existing monthly debt is required.")
    @DecimalMin(value = "0.0", inclusive = true, message = "Existing monthly debt cannot be negative.")
    BigDecimal existingMonthlyDebt,

    @Min(value = 300, message = "Credit score cannot be below 300.")
    @Max(value = 850, message = "Credit score cannot exceed 850.")
    Integer creditScore
) {}
