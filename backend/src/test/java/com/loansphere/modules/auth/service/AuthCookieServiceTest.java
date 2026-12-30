package com.loansphere.modules.auth.service;

import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseCookie;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AuthCookieServiceTest {

    private final AuthCookieService cookieService = new AuthCookieService(
        "LOANSPHERE_SESSION",
        true,
        "Strict",
        "/",
        900000
    );

    @Test
    void createSessionCookie_usesHttpOnlySecureStrictSettings() {
        ResponseCookie cookie = cookieService.createSessionCookie("signed.jwt");

        assertEquals("LOANSPHERE_SESSION", cookie.getName());
        assertEquals("signed.jwt", cookie.getValue());
        assertTrue(cookie.isHttpOnly());
        assertTrue(cookie.isSecure());
        assertEquals("Strict", cookie.getSameSite());
        assertEquals("/", cookie.getPath());
        assertEquals(900, cookie.getMaxAge().toSeconds());
    }

    @Test
    void clearSessionCookie_expiresImmediately() {
        ResponseCookie cookie = cookieService.clearSessionCookie();

        assertEquals("", cookie.getValue());
        assertEquals(0, cookie.getMaxAge().toSeconds());
    }
}
