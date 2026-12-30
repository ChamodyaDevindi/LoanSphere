package com.loansphere.modules.origination.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.loansphere.common.enums.ApplicationStatus;
import com.loansphere.common.enums.UserRole;
import com.loansphere.modules.audit.entity.AuditLog;
import com.loansphere.modules.audit.repository.AuditLogRepository;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.origination.dto.LoanApplicationApprovalRequest;
import com.loansphere.modules.origination.dto.LoanApplicationDecisionResponse;
import com.loansphere.modules.origination.dto.LoanApplicationRejectionRequest;
import com.loansphere.modules.origination.entity.LoanApplication;
import com.loansphere.modules.origination.exception.LoanApplicationNotFoundException;
import com.loansphere.modules.origination.repository.LoanApplicationRepository;
import com.loansphere.modules.product.entity.LoanType;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class LoanApplicationDecisionServiceTest {

    private final LoanApplicationRepository applicationRepository =
        mock(LoanApplicationRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final AuditLogRepository auditLogRepository = mock(AuditLogRepository.class);
    private final LoanApplicationDecisionService decisionService =
        new LoanApplicationDecisionService(
            applicationRepository,
            userRepository,
            auditLogRepository,
            new ObjectMapper()
        );

    @Test
    void approve_withPendingApplication_recordsDecisionAndAudit() {
        User actor = user(1L, UserRole.ADMIN);
        LoanApplication application = pendingApplication(user(2L, UserRole.LOAN_OFFICER));
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.of(actor));
        when(applicationRepository.findByIdForDecision(20L))
            .thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);

        LoanApplicationDecisionResponse response = decisionService.approve(
            20L,
            new LoanApplicationApprovalRequest("Approved after review.", null, null, 36),
            "admin@example.test"
        );

        assertEquals(ApplicationStatus.APPROVED, response.status());
        assertEquals("Admin User", response.decidedByName());
        assertEquals(new BigDecimal("1000000.0000"), response.approvedAmount());
        assertEquals(new BigDecimal("14.5000"), response.approvedRate());
        assertEquals(36, response.approvedTenureMonths());
        assertNotNull(response.decidedAt());
        verify(applicationRepository).save(application);

        ArgumentCaptor<AuditLog> auditCaptor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(auditCaptor.capture());
        assertEquals("APPROVE_APPLICATION", auditCaptor.getValue().getAction());
        assertEquals("APPROVED", auditCaptor.getValue().getAfterState().contains("APPROVED") ? "APPROVED" : null);
    }

    @Test
    void reject_withPendingApplication_recordsRejectionAndAudit() {
        User actor = user(1L, UserRole.ADMIN);
        LoanApplication application = pendingApplication(user(2L, UserRole.LOAN_OFFICER));
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.of(actor));
        when(applicationRepository.findByIdForDecision(20L))
            .thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);

        LoanApplicationDecisionResponse response = decisionService.reject(
            20L,
            new LoanApplicationRejectionRequest("Insufficient repayment capacity."),
            "admin@example.test"
        );

        assertEquals(ApplicationStatus.REJECTED, response.status());
        assertNull(response.approvedAmount());
        assertNull(response.approvedRate());
        assertNull(response.approvedTenureMonths());
        assertEquals("Insufficient repayment capacity.", response.decisionRemarks());
        verify(auditLogRepository).save(any(AuditLog.class));
    }

    @Test
    void approve_withNonPendingApplication_rejectsDecision() {
        User actor = user(1L, UserRole.ADMIN);
        LoanApplication application = pendingApplication(user(2L, UserRole.LOAN_OFFICER));
        application.setStatus(ApplicationStatus.APPROVED);
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.of(actor));
        when(applicationRepository.findByIdForDecision(20L))
            .thenReturn(Optional.of(application));

        assertThrows(
            IllegalStateException.class,
            () -> decisionService.approve(
                20L,
                new LoanApplicationApprovalRequest("Approved.", null, null, 36),
                "admin@example.test"
            )
        );
        verify(applicationRepository, never()).save(any(LoanApplication.class));
    }

    @Test
    void approve_withSameActor_rejectsDecision() {
        User actor = user(1L, UserRole.ADMIN);
        LoanApplication application = pendingApplication(actor);
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.of(actor));
        when(applicationRepository.findByIdForDecision(20L))
            .thenReturn(Optional.of(application));

        assertThrows(
            IllegalStateException.class,
            () -> decisionService.approve(
                20L,
                new LoanApplicationApprovalRequest("Approved.", null, null, 36),
                "admin@example.test"
            )
        );
    }

    @Test
    void approve_withNonAdminActor_rejectsDecision() {
        User officer = user(1L, UserRole.LOAN_OFFICER);
        when(userRepository.findByEmailIgnoreCase("officer@example.test"))
            .thenReturn(Optional.of(officer));

        assertThrows(
            IllegalStateException.class,
            () -> decisionService.approve(
                20L,
                new LoanApplicationApprovalRequest("Approved.", null, null, 36),
                "officer@example.test"
            )
        );
    }

    @Test
    void approve_withAmountAboveRequest_rejectsDecision() {
        User actor = user(1L, UserRole.ADMIN);
        LoanApplication application = pendingApplication(user(2L, UserRole.LOAN_OFFICER));
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.of(actor));
        when(applicationRepository.findByIdForDecision(20L))
            .thenReturn(Optional.of(application));

        assertThrows(
            IllegalArgumentException.class,
            () -> decisionService.approve(
                20L,
                new LoanApplicationApprovalRequest(
                    "Approved.",
                    new BigDecimal("1000001.00"),
                    null,
                    36
                ),
                "admin@example.test"
            )
        );
    }

    @Test
    void approve_withMissingTenure_rejectsDecision() {
        User actor = user(1L, UserRole.ADMIN);
        LoanApplication application = pendingApplication(user(2L, UserRole.LOAN_OFFICER));
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.of(actor));
        when(applicationRepository.findByIdForDecision(20L))
            .thenReturn(Optional.of(application));

        assertThrows(
            IllegalArgumentException.class,
            () -> decisionService.approve(
                20L,
                new LoanApplicationApprovalRequest("Approved.", null, null, null),
                "admin@example.test"
            )
        );
    }

    @Test
    void approve_withTenureAboveLoanTypeMaximum_rejectsDecision() {
        User actor = user(1L, UserRole.ADMIN);
        LoanApplication application = pendingApplication(user(2L, UserRole.LOAN_OFFICER));
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.of(actor));
        when(applicationRepository.findByIdForDecision(20L))
            .thenReturn(Optional.of(application));

        assertThrows(
            IllegalArgumentException.class,
            () -> decisionService.approve(
                20L,
                new LoanApplicationApprovalRequest("Approved.", null, null, 61),
                "admin@example.test"
            )
        );
    }

    @Test
    void approve_withMissingApplication_returnsNotFound() {
        User actor = user(1L, UserRole.ADMIN);
        when(userRepository.findByEmailIgnoreCase("admin@example.test"))
            .thenReturn(Optional.of(actor));
        when(applicationRepository.findByIdForDecision(99L))
            .thenReturn(Optional.empty());

        assertThrows(
            LoanApplicationNotFoundException.class,
            () -> decisionService.approve(
                99L,
                new LoanApplicationApprovalRequest("Approved.", null, null, 36),
                "admin@example.test"
            )
        );
    }

    private LoanApplication pendingApplication(User createdBy) {
        LoanApplication application = new LoanApplication();
        application.setId(20L);
        application.setApplicationNo("APP-123456789012");
        application.setCreatedBy(createdBy);
        application.setStatus(ApplicationStatus.PENDING);
        application.setRequestedAmount(new BigDecimal("1000000.0000"));
        application.setAnnualInterestRate(new BigDecimal("14.5000"));
        application.setRequestedTenureMonths(36);
        LoanType loanType = new LoanType();
        loanType.setCode("PL-01");
        loanType.setMaxTenureMonths(60);
        application.setLoanType(loanType);
        return application;
    }

    private User user(Long id, UserRole role) {
        User user = new User();
        user.setId(id);
        user.setFullName(role == UserRole.ADMIN ? "Admin User" : "Loan Officer");
        user.setEmail(role == UserRole.ADMIN
            ? "admin@example.test"
            : "officer@example.test");
        user.setRole(role);
        user.setActive(true);
        return user;
    }
}
