package com.loansphere.modules.origination.controller;

import com.loansphere.common.ApiErrorHandler;
import com.loansphere.common.enums.ApplicationStatus;
import com.loansphere.common.enums.InterestMethod;
import com.loansphere.config.SecurityConfig;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.auth.security.JwtAuthenticationFilter;
import com.loansphere.modules.auth.service.JwtService;
import com.loansphere.modules.origination.dto.LoanApplicationDetailsResponse;
import com.loansphere.modules.origination.dto.LoanApplicationDecisionResponse;
import com.loansphere.modules.origination.dto.LoanApplicationListResponse;
import com.loansphere.modules.origination.exception.LoanApplicationNotFoundException;
import com.loansphere.modules.origination.service.LoanApplicationDecisionService;
import com.loansphere.modules.origination.service.LoanApplicationService;
import com.loansphere.modules.product.dto.LoanTypeResponse;
import com.loansphere.modules.product.service.LoanTypeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({LoanApplicationController.class, com.loansphere.modules.product.controller.LoanTypeController.class})
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, ApiErrorHandler.class})
@TestPropertySource(properties = {
    "app.cors.allowed-origins=http://localhost:3000",
    "app.auth.cookie.secure=false"
})
class LoanApplicationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private LoanApplicationService applicationService;

    @MockitoBean
    private LoanApplicationDecisionService decisionService;

    @MockitoBean
    private LoanTypeService loanTypeService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void listLoanTypes_withoutAuthentication_returnsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/loan-types"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "cashier@example.test", roles = "CASHIER")
    void listLoanTypes_withUnsupportedRole_returnsForbidden() throws Exception {
        mockMvc.perform(get("/api/v1/loan-types"))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void listLoanTypes_withLoanOfficer_returnsTypes() throws Exception {
        when(loanTypeService.listActiveLoanTypes()).thenReturn(List.of(loanTypeResponse()));

        mockMvc.perform(get("/api/v1/loan-types"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].code").value("PL-01"))
            .andExpect(jsonPath("$[0].interestMethod").value("REDUCING_BALANCE"));
    }

    @Test
    @WithMockUser(username = "admin@example.test", roles = "ADMIN")
    void create_withAdminAndValidCsrf_returnsCreated() throws Exception {
        when(applicationService.createApplication(any(), eq("admin@example.test")))
            .thenReturn(detailsResponse());

        mockMvc.perform(post("/api/v1/applications")
                .with(csrf())
                .contentType("application/json")
                .content(validCreateJson()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.applicationNo").value("APP-123456789012"))
            .andExpect(jsonPath("$.status").value("DRAFT"));
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void create_withInvalidPayload_returnsValidationProblem() throws Exception {
        mockMvc.perform(post("/api/v1/applications")
                .with(csrf())
                .contentType("application/json")
                .content("""
                    {"customerId":null,"loanTypeId":null,"requestedAmount":-1,"annualInterestRate":101,"tenureMonths":0,"purpose":"","submit":false}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.title").value("Validation Failed"))
            .andExpect(jsonPath("$.errors").exists());
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void list_withFilters_returnsPagedApplications() throws Exception {
        when(applicationService.listApplications(
            eq("personal"),
            eq(10L),
            eq(5L),
            eq(ApplicationStatus.DRAFT),
            eq("HEAD"),
            any()
        )).thenReturn(new PageImpl<>(
            List.of(listResponse()),
            PageRequest.of(0, 20),
            1
        ));

        mockMvc.perform(get("/api/v1/applications")
                .param("query", "personal")
                .param("customerId", "10")
                .param("loanTypeId", "5")
                .param("status", "DRAFT")
                .param("branchCode", "HEAD"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content[0].applicationNo").value("APP-123456789012"))
            .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void get_whenMissing_returnsNotFoundProblem() throws Exception {
        when(applicationService.getApplication(99L))
            .thenThrow(new LoanApplicationNotFoundException(99L));

        mockMvc.perform(get("/api/v1/applications/99"))
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.title").value("Loan Application Not Found"));
    }

    @Test
    @WithMockUser(username = "admin@example.test", roles = "ADMIN")
    void approve_withAdminAndValidCsrf_returnsDecision() throws Exception {
        when(decisionService.approve(eq(20L), any(), eq("admin@example.test")))
            .thenReturn(decisionResponse(ApplicationStatus.APPROVED));

        mockMvc.perform(post("/api/v1/applications/20/approve")
                .with(csrf())
                .contentType("application/json")
                .content("""
                    {"remarks":"Approved after review.","approvedAmount":1000000,"approvedRate":14.5,"approvedTenureMonths":36}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("APPROVED"))
            .andExpect(jsonPath("$.decidedByEmail").value("admin@example.test"));
    }

    @Test
    @WithMockUser(username = "admin@example.test", roles = "ADMIN")
    void reject_withAdminAndValidCsrf_returnsDecision() throws Exception {
        when(decisionService.reject(eq(20L), any(), eq("admin@example.test")))
            .thenReturn(decisionResponse(ApplicationStatus.REJECTED));

        mockMvc.perform(post("/api/v1/applications/20/reject")
                .with(csrf())
                .contentType("application/json")
                .content("""
                    {"remarks":"Insufficient repayment capacity."}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("REJECTED"));
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void approve_withLoanOfficer_returnsForbidden() throws Exception {
        mockMvc.perform(post("/api/v1/applications/20/approve")
                .with(csrf())
                .contentType("application/json")
                .content("""
                    {"remarks":"Approved.","approvedTenureMonths":36}
                    """))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin@example.test", roles = "ADMIN")
    void approve_withMissingRemarks_returnsValidationProblem() throws Exception {
        mockMvc.perform(post("/api/v1/applications/20/approve")
                .with(csrf())
                .contentType("application/json")
                .content("""
                    {"remarks":"","approvedAmount":1000000,"approvedRate":14.5,"approvedTenureMonths":36}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.title").value("Validation Failed"));
    }

    @Test
    @WithMockUser(username = "admin@example.test", roles = "ADMIN")
    void approve_withMissingTenure_returnsValidationProblem() throws Exception {
        mockMvc.perform(post("/api/v1/applications/20/approve")
                .with(csrf())
                .contentType("application/json")
                .content("""
                    {"remarks":"Approved.","approvedAmount":1000000,"approvedRate":14.5}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.title").value("Validation Failed"))
            .andExpect(jsonPath("$.errors.approvedTenureMonths").exists());
    }

    private LoanTypeResponse loanTypeResponse() {
        return new LoanTypeResponse(
            5L,
            "PL-01",
            "Personal Loan",
            InterestMethod.REDUCING_BALANCE,
            new BigDecimal("14.5000"),
            new BigDecimal("100000.0000"),
            new BigDecimal("5000000.0000"),
            12,
            60,
            new BigDecimal("1.5000")
        );
    }

    private LoanApplicationDetailsResponse detailsResponse() {
        return new LoanApplicationDetailsResponse(
            20L,
            "APP-123456789012",
            10L,
            "CUST-123456789012",
            "Test Customer",
            5L,
            "PL-01",
            "Personal Loan",
            InterestMethod.REDUCING_BALANCE,
            "HEAD",
            new BigDecimal("1000000.0000"),
            new BigDecimal("14.5000"),
            36,
            new BigDecimal("34420.9800"),
            "Test purpose",
            ApplicationStatus.DRAFT,
            null,
            null,
            null,
            null,
            LocalDateTime.of(2026, 1, 1, 10, 0),
            LocalDateTime.of(2026, 1, 1, 10, 0)
        );
    }

    private LoanApplicationListResponse listResponse() {
        return new LoanApplicationListResponse(
            20L,
            "APP-123456789012",
            10L,
            "CUST-123456789012",
            "Test Customer",
            5L,
            "PL-01",
            "Personal Loan",
            new BigDecimal("1000000.0000"),
            new BigDecimal("14.5000"),
            36,
            new BigDecimal("34420.9800"),
            "Test purpose",
            ApplicationStatus.DRAFT,
            null,
            LocalDateTime.of(2026, 1, 1, 10, 0),
            LocalDateTime.of(2026, 1, 1, 10, 0)
        );
    }

    private LoanApplicationDecisionResponse decisionResponse(ApplicationStatus status) {
        return new LoanApplicationDecisionResponse(
            20L,
            "APP-123456789012",
            status,
            "Admin User",
            "admin@example.test",
            status == ApplicationStatus.APPROVED
                ? "Approved after review."
                : "Insufficient repayment capacity.",
            status == ApplicationStatus.APPROVED
                ? new BigDecimal("1000000.0000")
                : null,
            status == ApplicationStatus.APPROVED
                ? new BigDecimal("14.5000")
                : null,
            status == ApplicationStatus.APPROVED
                ? 36
                : null,
            LocalDateTime.of(2026, 1, 1, 10, 0)
        );
    }

    private String validCreateJson() {
        return """
            {"customerId":10,"loanTypeId":5,"requestedAmount":1000000,"annualInterestRate":14.5,"tenureMonths":36,"purpose":"Test purpose","submit":false}
            """;
    }
}
