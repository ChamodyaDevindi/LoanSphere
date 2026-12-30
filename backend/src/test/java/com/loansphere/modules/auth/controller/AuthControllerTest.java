package com.loansphere.modules.auth.controller;

import com.loansphere.common.enums.UserRole;
import com.loansphere.config.SecurityConfig;
import com.loansphere.modules.auth.dto.AuthUserResponse;
import com.loansphere.modules.auth.dto.LoginRequest;
import com.loansphere.modules.auth.security.JwtAuthenticationFilter;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.auth.service.AuthCookieService;
import com.loansphere.modules.auth.service.AuthService;
import com.loansphere.modules.auth.service.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.ResponseCookie;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class})
@TestPropertySource(properties = {
    "app.cors.allowed-origins=http://localhost:3000",
    "app.auth.cookie.secure=false"
})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private AuthCookieService authCookieService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void csrfEndpoint_returnsTokenAndSetsCookie() throws Exception {
        mockMvc.perform(get("/api/v1/auth/csrf"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(cookie().exists("XSRF-TOKEN"));
    }

    @Test
    void login_withoutCsrfToken_isRejected() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                .contentType("application/json")
                .content("""
                    {"email":"officer@example.test","password":"valid-password"}
                    """))
            .andExpect(status().isForbidden());
    }

    @Test
    void login_withCsrfToken_setsHttpOnlySessionCookie() throws Exception {
        AuthUserResponse user = new AuthUserResponse(
            1L,
            "EMP-0001",
            "Test Officer",
            "officer@example.test",
            UserRole.LOAN_OFFICER,
            "HEAD"
        );
        when(authService.login(any(LoginRequest.class)))
            .thenReturn(new AuthService.AuthResult(user, "signed.jwt"));
        when(authCookieService.createSessionCookie("signed.jwt"))
            .thenReturn(ResponseCookie.from("LOANSPHERE_SESSION", "signed.jwt")
                .httpOnly(true)
                .secure(false)
                .sameSite("Strict")
                .path("/")
                .build());

        mockMvc.perform(post("/api/v1/auth/login")
                .with(csrf())
                .contentType("application/json")
                .content("""
                    {"email":"officer@example.test","password":"valid-password"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("officer@example.test"))
            .andExpect(cookie().httpOnly("LOANSPHERE_SESSION", true))
            .andExpect(cookie().value("LOANSPHERE_SESSION", "signed.jwt"));
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void logout_withCsrfToken_clearsSessionCookie() throws Exception {
        when(authCookieService.clearSessionCookie())
            .thenReturn(ResponseCookie.from("LOANSPHERE_SESSION", "")
                .httpOnly(true)
                .secure(false)
                .sameSite("Strict")
                .path("/")
                .maxAge(0)
                .build());

        mockMvc.perform(post("/api/v1/auth/logout").with(csrf()))
            .andExpect(status().isNoContent())
            .andExpect(cookie().maxAge("LOANSPHERE_SESSION", 0));
    }

    @Test
    void me_withoutAuthentication_isUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void me_withAuthentication_returnsCurrentUser() throws Exception {
        AuthUserResponse user = new AuthUserResponse(
            1L,
            "EMP-0001",
            "Test Officer",
            "officer@example.test",
            UserRole.LOAN_OFFICER,
            "HEAD"
        );
        when(authService.getCurrentUser("officer@example.test")).thenReturn(user);

        mockMvc.perform(get("/api/v1/auth/me"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("officer@example.test"));
    }
}
