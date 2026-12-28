package com.loansphere.modules.auth.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
public class AuthCookieService {

    private final String cookieName;
    private final boolean secure;
    private final String sameSite;
    private final String path;
    private final long accessExpirationMs;

    public AuthCookieService(
        @Value("${app.auth.cookie.name:LOANSPHERE_SESSION}") String cookieName,
        @Value("${app.auth.cookie.secure:false}") boolean secure,
        @Value("${app.auth.cookie.same-site:Strict}") String sameSite,
        @Value("${app.auth.cookie.path:/}") String path,
        @Value("${app.jwt.access-expiration-ms:900000}") long accessExpirationMs
    ) {
        this.cookieName = cookieName;
        this.secure = secure;
        this.sameSite = sameSite;
        this.path = path;
        this.accessExpirationMs = accessExpirationMs;
    }

    public ResponseCookie createSessionCookie(String token) {
        return ResponseCookie.from(cookieName, token)
            .httpOnly(true)
            .secure(secure)
            .sameSite(sameSite)
            .path(path)
            .maxAge(Duration.ofMillis(accessExpirationMs))
            .build();
    }

    public ResponseCookie clearSessionCookie() {
        return ResponseCookie.from(cookieName, "")
            .httpOnly(true)
            .secure(secure)
            .sameSite(sameSite)
            .path(path)
            .maxAge(Duration.ZERO)
            .build();
    }
}
