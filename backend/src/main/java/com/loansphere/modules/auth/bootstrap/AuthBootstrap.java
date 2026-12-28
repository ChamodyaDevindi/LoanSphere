package com.loansphere.modules.auth.bootstrap;

import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.bootstrap.enabled", havingValue = "true")
public class AuthBootstrap implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;
    private final String employeeId;
    private final String fullName;
    private final String branchCode;

    public AuthBootstrap(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.bootstrap.admin-email}") String email,
        @Value("${app.bootstrap.admin-password}") String password,
        @Value("${app.bootstrap.admin-employee-id}") String employeeId,
        @Value("${app.bootstrap.admin-full-name}") String fullName,
        @Value("${app.bootstrap.admin-branch-code}") String branchCode
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
        this.employeeId = employeeId;
        this.fullName = fullName;
        this.branchCode = branchCode;
    }

    @Override
    public void run(ApplicationArguments args) {
        validateConfiguration();
        String normalizedEmail = email.trim().toLowerCase();
        if (userRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()) {
            return;
        }

        User user = new User();
        user.setEmployeeId(employeeId.trim());
        user.setFullName(fullName.trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(UserRole.ADMIN);
        user.setBranchCode(branchCode.trim());
        user.setActive(true);
        userRepository.save(user);
    }

    private void validateConfiguration() {
        requireValue(email, "BOOTSTRAP_ADMIN_EMAIL");
        requireValue(password, "BOOTSTRAP_ADMIN_PASSWORD");
        requireValue(employeeId, "BOOTSTRAP_ADMIN_EMPLOYEE_ID");
        requireValue(fullName, "BOOTSTRAP_ADMIN_FULL_NAME");
        requireValue(branchCode, "BOOTSTRAP_ADMIN_BRANCH_CODE");
    }

    private void requireValue(String value, String environmentName) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(
                environmentName + " is required when bootstrap admin is enabled."
            );
        }
    }
}
