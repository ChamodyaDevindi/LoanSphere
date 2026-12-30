package com.loansphere.modules.loan.controller;

import com.loansphere.common.ApiErrorHandler;
import com.loansphere.common.enums.InterestMethod;
import com.loansphere.common.enums.LoanStatus;
import com.loansphere.config.SecurityConfig;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.auth.security.JwtAuthenticationFilter;
import com.loansphere.modules.auth.service.JwtService;
import com.loansphere.modules.loan.dto.LoanDetailsResponse;
import com.loansphere.modules.loan.exception.DuplicateLoanException;
import com.loansphere.modules.loan.exception.LoanNotFoundException;
import com.loansphere.modules.loan.service.LoanService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(LoanController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, ApiErrorHandler.class})
@TestPropertySource(properties = {
    "app.cors.allowed-origins=http://localhost:3000",
    "app.auth.cookie.secure=false"
})
class LoanControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private LoanService loanService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void create_withoutAuthentication_returnsUnauthorized() throws Exception {
        mockMvc.perform(post("/api/v1/loans/from-application/20").with(csrf()))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void get_withoutAuthentication_returnsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/loans/7"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "cashier@example.test", roles = "CASHIER")
    void create_withUnsupportedRole_returnsForbidden() throws Exception {
        mockMvc.perform(post("/api/v1/loans/from-application/20").with(csrf()))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin@example.test", roles = "ADMIN")
    void create_withAdmin_returnsCreated() throws Exception {
        when(loanService.createLoan(eq(20L), eq("admin@example.test")))
            .thenReturn(detailsResponse());

        mockMvc.perform(post("/api/v1/loans/from-application/20").with(csrf()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.loanNo").value("LN-123456789012"))
            .andExpect(jsonPath("$.status").value("ACTIVE"))
            .andExpect(jsonPath("$.tenureMonths").value(36))
            .andExpect(jsonPath("$.schedule.length()").value(0));
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void create_withLoanOfficer_returnsCreated() throws Exception {
        when(loanService.createLoan(eq(20L), eq("officer@example.test")))
            .thenReturn(detailsResponse());

        mockMvc.perform(post("/api/v1/loans/from-application/20").with(csrf()))
            .andExpect(status().isCreated());
    }

    @Test
    @WithMockUser(username = "admin@example.test", roles = "ADMIN")
    void create_whenDuplicate_returnsConflict() throws Exception {
        when(loanService.createLoan(eq(20L), eq("admin@example.test")))
            .thenThrow(new DuplicateLoanException(20L));

        mockMvc.perform(post("/api/v1/loans/from-application/20").with(csrf()))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.title").value("Duplicate Loan"));
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void getById_withLoanOfficer_returnsLoan() throws Exception {
        when(loanService.getLoan(7L)).thenReturn(detailsResponse());

        mockMvc.perform(get("/api/v1/loans/7"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(7));
    }

    @Test
    @WithMockUser(username = "admin@example.test", roles = "ADMIN")
    void getByApplication_withAdmin_returnsLoan() throws Exception {
        when(loanService.getLoanByApplicationId(20L)).thenReturn(detailsResponse());

        mockMvc.perform(get("/api/v1/loans/application/20"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.applicationId").value(20));
    }

    @Test
    @WithMockUser(username = "admin@example.test", roles = "ADMIN")
    void getById_whenMissing_returnsNotFound() throws Exception {
        when(loanService.getLoan(99L)).thenThrow(new LoanNotFoundException(99L));

        mockMvc.perform(get("/api/v1/loans/99"))
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.title").value("Loan Not Found"));
    }

    private LoanDetailsResponse detailsResponse() {
        return new LoanDetailsResponse(
            7L,
            "LN-123456789012",
            20L,
            10L,
            5L,
            "HEAD",
            new BigDecimal("1000000.0000"),
            new BigDecimal("14.5000"),
            36,
            InterestMethod.REDUCING_BALANCE,
            new BigDecimal("34420.9800"),
            new BigDecimal("15000.0000"),
            new BigDecimal("1000000.0000"),
            new BigDecimal("239155.1800"),
            BigDecimal.ZERO,
            0,
            LoanStatus.ACTIVE,
            LocalDate.of(2026, 12, 27),
            LocalDate.of(2029, 12, 27),
            "Admin User",
            LocalDateTime.of(2026, 12, 27, 10, 0),
            LocalDateTime.of(2026, 12, 27, 10, 0),
            List.of()
        );
    }
}
