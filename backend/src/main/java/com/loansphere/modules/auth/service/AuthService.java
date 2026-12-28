package com.loansphere.modules.auth.service;

import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.auth.dto.AuthUserResponse;
import com.loansphere.modules.auth.dto.LoginRequest;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResult login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(() -> new BadCredentialsException("Invalid email or password."));

        if (!user.isActive()
            || !isSupportedRole(user.getRole())
            || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid email or password.");
        }

        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);

        return new AuthResult(toResponse(user), jwtService.generateToken(user));
    }

    @Transactional(readOnly = true)
    public AuthUserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new BadCredentialsException("Authenticated user was not found."));
        if (!user.isActive() || !isSupportedRole(user.getRole())) {
            throw new BadCredentialsException("Authenticated user is not permitted.");
        }
        return toResponse(user);
    }

    private boolean isSupportedRole(UserRole role) {
        return role == UserRole.ADMIN || role == UserRole.LOAN_OFFICER;
    }

    private AuthUserResponse toResponse(User user) {
        return new AuthUserResponse(
            user.getId(),
            user.getEmployeeId(),
            user.getFullName(),
            user.getEmail(),
            user.getRole(),
            user.getBranchCode()
        );
    }

    public record AuthResult(AuthUserResponse user, String token) {}
}
