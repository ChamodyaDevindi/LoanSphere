package com.loansphere.modules.auth.service;

import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.auth.dto.LoginRequest;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuthServiceTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);
    private final JwtService jwtService = mock(JwtService.class);
    private final AuthService authService = new AuthService(
        userRepository,
        passwordEncoder,
        jwtService
    );

    @Test
    void login_withValidCredentials_returnsCurrentUserAndToken() {
        User user = activeUser(UserRole.LOAN_OFFICER);
        user.setPasswordHash(passwordEncoder.encode("valid-password"));
        when(userRepository.findByEmailIgnoreCase("officer@example.test"))
            .thenReturn(Optional.of(user));
        when(jwtService.generateToken(user)).thenReturn("signed.jwt");

        AuthService.AuthResult result = authService.login(
            new LoginRequest(" officer@example.test ", "valid-password")
        );

        assertEquals("officer@example.test", result.user().email());
        assertEquals(UserRole.LOAN_OFFICER, result.user().role());
        assertEquals("signed.jwt", result.token());
        verify(userRepository).save(user);
    }

    @Test
    void login_withWrongPassword_rejectsCredentials() {
        User user = activeUser(UserRole.ADMIN);
        user.setPasswordHash(passwordEncoder.encode("valid-password"));
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.of(user));

        assertThrows(
            BadCredentialsException.class,
            () -> authService.login(new LoginRequest("admin@example.test", "wrong-password"))
        );
    }

    @Test
    void login_withUnsupportedRole_rejectsCredentials() {
        User user = activeUser(UserRole.CASHIER);
        user.setPasswordHash(passwordEncoder.encode("valid-password"));
        when(userRepository.findByEmailIgnoreCase("cashier@example.test"))
            .thenReturn(Optional.of(user));

        assertThrows(
            BadCredentialsException.class,
            () -> authService.login(new LoginRequest("cashier@example.test", "valid-password"))
        );
    }

    private User activeUser(UserRole role) {
        User user = new User();
        user.setId(1L);
        user.setEmployeeId("EMP-0001");
        user.setFullName("Test User");
        user.setEmail(role == UserRole.LOAN_OFFICER
            ? "officer@example.test"
            : role == UserRole.ADMIN ? "admin@example.test" : "cashier@example.test");
        user.setRole(role);
        user.setBranchCode("HEAD");
        user.setActive(true);
        return user;
    }
}
