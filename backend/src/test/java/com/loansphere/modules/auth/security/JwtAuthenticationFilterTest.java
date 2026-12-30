package com.loansphere.modules.auth.security;

import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.auth.service.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JwtAuthenticationFilterTest {

    private final JwtService jwtService = mock(JwtService.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final JwtAuthenticationFilter filter =
        new JwtAuthenticationFilter(jwtService, userRepository, "LOANSPHERE_SESSION");

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void validSessionCookie_authenticatesActiveSupportedUser() throws Exception {
        User user = new User();
        user.setEmail("officer@example.test");
        user.setRole(UserRole.LOAN_OFFICER);
        user.setActive(true);

        when(jwtService.extractEmail("signed.jwt")).thenReturn("officer@example.test");
        when(jwtService.extractRole("signed.jwt")).thenReturn(UserRole.LOAN_OFFICER);
        when(userRepository.findByEmailIgnoreCase("officer@example.test"))
            .thenReturn(Optional.of(user));

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new Cookie("LOANSPHERE_SESSION", "signed.jwt"));

        filter.doFilter(
            request,
            new MockHttpServletResponse(),
            new MockFilterChain()
        );

        assertNotNull(SecurityContextHolder.getContext().getAuthentication());
        assertEquals(
            "officer@example.test",
            SecurityContextHolder.getContext().getAuthentication().getName()
        );
        assertEquals(
            "ROLE_LOAN_OFFICER",
            SecurityContextHolder.getContext().getAuthentication().getAuthorities().iterator().next().getAuthority()
        );
    }
}
