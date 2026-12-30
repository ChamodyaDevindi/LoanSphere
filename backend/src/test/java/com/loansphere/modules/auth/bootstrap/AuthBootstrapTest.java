package com.loansphere.modules.auth.bootstrap;

import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import org.mockito.ArgumentCaptor;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuthBootstrapTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);

    @Test
    void run_whenAdminMissing_createsAdminWithEncodedPassword() throws Exception {
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.empty());
        when(passwordEncoder.encode("bootstrap-password")).thenReturn("encoded-password");
        AuthBootstrap bootstrap = bootstrap();

        bootstrap.run(null);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        verify(passwordEncoder).encode("bootstrap-password");
        User createdUser = captor.getValue();
        assertEquals("admin@example.test", createdUser.getEmail());
        assertEquals(UserRole.ADMIN, createdUser.getRole());
        assertEquals("encoded-password", createdUser.getPasswordHash());
        assertTrue(createdUser.isActive());
    }

    @Test
    void run_whenAdminExists_preservesExistingUser() throws Exception {
        User existing = new User();
        existing.setEmail("admin@example.test");
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.of(existing));
        AuthBootstrap bootstrap = bootstrap();

        bootstrap.run(null);

        verify(userRepository, never()).save(any(User.class));
    }

    private AuthBootstrap bootstrap() {
        return new AuthBootstrap(
            userRepository,
            passwordEncoder,
            " admin@example.test ",
            "bootstrap-password",
            "EMP-BOOT-001",
            "Bootstrap Admin",
            "HEAD"
        );
    }
}
