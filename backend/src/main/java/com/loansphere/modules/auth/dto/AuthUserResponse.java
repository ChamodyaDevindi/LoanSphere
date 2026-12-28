package com.loansphere.modules.auth.dto;

import com.loansphere.common.enums.UserRole;

public record AuthUserResponse(
    Long id,
    String employeeId,
    String fullName,
    String email,
    UserRole role,
    String branchCode
) {}
