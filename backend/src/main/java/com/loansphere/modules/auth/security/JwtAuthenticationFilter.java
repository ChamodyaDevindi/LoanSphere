package com.loansphere.modules.auth.security;

import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.auth.service.JwtService;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.util.Arrays;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger LOGGER = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final String cookieName;

    public JwtAuthenticationFilter(
        JwtService jwtService,
        UserRepository userRepository,
        @Value("${app.auth.cookie.name:LOANSPHERE_SESSION}") String cookieName
    ) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.cookieName = cookieName;
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            authenticateFromCookie(request);
        }
        filterChain.doFilter(request, response);
    }

    private void authenticateFromCookie(HttpServletRequest request) {
        String token = readCookie(request);
        if (token == null || token.isBlank()) {
            return;
        }

        try {
            String email = jwtService.extractEmail(token);
            UserRole role = jwtService.extractRole(token);
            if (!isSupportedRole(role)) {
                return;
            }

            User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
            if (user == null || !user.isActive() || user.getRole() != role) {
                return;
            }

            UsernamePasswordAuthenticationToken authToken =
                new UsernamePasswordAuthenticationToken(
                    user.getEmail(),
                    null,
                    List.of(new SimpleGrantedAuthority("ROLE_" + role.name()))
                );
            authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(authToken);
        } catch (JwtException ex) {
            rejectInvalidCookie(ex);
        } catch (IllegalArgumentException ex) {
            rejectInvalidCookie(ex);
        }
    }

    private void rejectInvalidCookie(RuntimeException ex) {
        LOGGER.debug("Rejected invalid JWT session cookie", ex);
        SecurityContextHolder.clearContext();
    }

    private String readCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        return Arrays.stream(cookies)
            .filter(cookie -> cookieName.equals(cookie.getName()))
            .map(Cookie::getValue)
            .findFirst()
            .orElse(null);
    }

    private boolean isSupportedRole(UserRole role) {
        return role == UserRole.ADMIN || role == UserRole.LOAN_OFFICER;
    }
}
