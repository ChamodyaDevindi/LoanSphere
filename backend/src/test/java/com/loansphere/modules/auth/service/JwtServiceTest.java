package com.loansphere.modules.auth.service;

import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.auth.entity.User;
import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class JwtServiceTest {

    private final JwtService jwtService = new JwtService(
        "0123456789012345678901234567890123456789",
        900000
    );

    @Test
    void generateToken_createsSignedTokenWithEmailAndRole() {
        User user = new User();
        user.setEmail("officer@example.test");
        user.setRole(UserRole.LOAN_OFFICER);

        String token = jwtService.generateToken(user);

        assertEquals("officer@example.test", jwtService.extractEmail(token));
        assertEquals(UserRole.LOAN_OFFICER, jwtService.extractRole(token));
    }

    @Test
    void extractEmail_withTamperedToken_rejectsToken() {
        User user = new User();
        user.setEmail("admin@example.test");
        user.setRole(UserRole.ADMIN);
        String token = jwtService.generateToken(user);

        assertThrows(JwtException.class, () -> jwtService.extractEmail(token + "tampered"));
    }

    @Test
    void constructor_withShortSecret_rejectsConfiguration() {
        assertThrows(
            IllegalStateException.class,
            () -> new JwtService("too-short", 900000)
        );
    }
}
