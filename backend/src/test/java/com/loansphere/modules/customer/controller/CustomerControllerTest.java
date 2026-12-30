package com.loansphere.modules.customer.controller;

import com.loansphere.common.ApiErrorHandler;
import com.loansphere.common.enums.EmploymentType;
import com.loansphere.common.enums.KycStatus;
import com.loansphere.config.SecurityConfig;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.auth.security.JwtAuthenticationFilter;
import com.loansphere.modules.auth.service.JwtService;
import com.loansphere.modules.customer.dto.CustomerDetailsResponse;
import com.loansphere.modules.customer.dto.CustomerListResponse;
import com.loansphere.modules.customer.exception.CustomerNotFoundException;
import com.loansphere.modules.customer.service.CustomerService;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CustomerController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, ApiErrorHandler.class})
@TestPropertySource(properties = {
    "app.cors.allowed-origins=http://localhost:3000",
    "app.auth.cookie.secure=false"
})
class CustomerControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CustomerService customerService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void list_withoutAuthentication_returnsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/customers"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "cashier@example.test", roles = "CASHIER")
    void list_withUnsupportedRole_returnsForbidden() throws Exception {
        mockMvc.perform(get("/api/v1/customers"))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void list_withLoanOfficer_returnsPagedCustomers() throws Exception {
        CustomerListResponse customer = listResponse();
        when(customerService.listCustomers(
            eq("nimal"),
            eq("HEAD"),
            eq(KycStatus.PENDING),
            any()
        )).thenReturn(new PageImpl<>(
            List.of(customer),
            PageRequest.of(0, 20),
            1
        ));

        mockMvc.perform(get("/api/v1/customers")
                .param("query", "nimal")
                .param("branchCode", "HEAD")
                .param("kycStatus", "PENDING"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content[0].customerNo").value("CUST-123456789012"))
            .andExpect(jsonPath("$.content[0].nationalIdMasked").value("********1234"))
            .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    @WithMockUser(username = "admin@example.test", roles = "ADMIN")
    void create_withAdminAndValidCsrf_returnsCreated() throws Exception {
        when(customerService.createCustomer(any(), eq("admin@example.test")))
            .thenReturn(detailsResponse());

        mockMvc.perform(post("/api/v1/customers")
                .with(csrf())
                .contentType("application/json")
                .content(validCreateJson()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.customerNo").value("CUST-123456789012"))
            .andExpect(jsonPath("$.nationalIdMasked").value("********1234"));
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void create_withInvalidPayload_returnsValidationProblem() throws Exception {
        mockMvc.perform(post("/api/v1/customers")
                .with(csrf())
                .contentType("application/json")
                .content("""
                    {"fullName":"","nationalId":"","email":"not-an-email","phone":"","dateOfBirth":"2027-01-01","address":"","branchCode":"","employmentType":"SALARIED_PRIVATE","monthlyIncome":-1,"existingMonthlyDebt":-1,"creditScore":999}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.title").value("Validation Failed"))
            .andExpect(jsonPath("$.errors").exists());
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void get_whenCustomerMissing_returnsNotFoundProblem() throws Exception {
        when(customerService.getCustomer(99L))
            .thenThrow(new CustomerNotFoundException(99L));

        mockMvc.perform(get("/api/v1/customers/99"))
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.title").value("Customer Not Found"))
            .andExpect(jsonPath("$.detail").value("Customer not found: 99"));
    }

    @Test
    @WithMockUser(username = "officer@example.test", roles = "LOAN_OFFICER")
    void update_withValidCsrf_returnsUpdatedCustomer() throws Exception {
        when(customerService.updateCustomer(eq(10L), any()))
            .thenReturn(detailsResponse());

        mockMvc.perform(put("/api/v1/customers/10")
                .with(csrf())
                .contentType("application/json")
                .content(validUpdateJson()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.customerNo").value("CUST-123456789012"));
    }

    private CustomerDetailsResponse detailsResponse() {
        return new CustomerDetailsResponse(
            10L,
            "CUST-123456789012",
            "********1234",
            "Test Customer",
            "test@example.test",
            "+94 77 123 4567",
            LocalDate.of(1990, 1, 1),
            "Test Address",
            "HEAD",
            EmploymentType.SALARIED_PRIVATE,
            "Test Employer",
            new BigDecimal("250000.00"),
            new BigDecimal("10000.00"),
            680,
            KycStatus.PENDING,
            LocalDateTime.of(2026, 1, 1, 10, 0),
            LocalDateTime.of(2026, 1, 1, 10, 0)
        );
    }

    private CustomerListResponse listResponse() {
        return new CustomerListResponse(
            10L,
            "CUST-123456789012",
            "********1234",
            "Test Customer",
            "test@example.test",
            "+94 77 123 4567",
            "HEAD",
            new BigDecimal("250000.00"),
            new BigDecimal("10000.00"),
            680,
            KycStatus.PENDING,
            LocalDateTime.of(2026, 1, 1, 10, 0),
            LocalDateTime.of(2026, 1, 1, 10, 0)
        );
    }

    private String validCreateJson() {
        return """
            {"fullName":"Test Customer","nationalId":"199001011234","email":"test@example.test","phone":"+94 77 123 4567","dateOfBirth":"1990-01-01","address":"Test Address","branchCode":"HEAD","employmentType":"SALARIED_PRIVATE","employerName":"Test Employer","monthlyIncome":250000,"existingMonthlyDebt":10000,"creditScore":680}
            """;
    }

    private String validUpdateJson() {
        return """
            {"fullName":"Updated Customer","email":"updated@example.test","phone":"+94 77 999 9999","dateOfBirth":"1990-01-01","address":"Updated Address","branchCode":"HEAD","employmentType":"SALARIED_GOVERNMENT","employerName":"Updated Employer","monthlyIncome":300000,"existingMonthlyDebt":12000,"creditScore":720}
            """;
    }
}
