package com.loansphere.modules.origination.service;

import com.fasterxml.jackson.core.JsonProcessingException;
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
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class LoanApplicationDecisionService {

    private final LoanApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    public LoanApplicationDecisionService(
        LoanApplicationRepository applicationRepository,
        UserRepository userRepository,
        AuditLogRepository auditLogRepository,
        ObjectMapper objectMapper
    ) {
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.auditLogRepository = auditLogRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public LoanApplicationDecisionResponse approve(
        Long applicationId,
        LoanApplicationApprovalRequest request,
        String actorEmail
    ) {
        User actor = findAdmin(actorEmail);
        LoanApplication application = findApplicationForDecision(applicationId);
        validatePending(application);
        validateDifferentActor(application, actor);

        BigDecimal approvedAmount = request.approvedAmount() == null
            ? application.getRequestedAmount()
            : request.approvedAmount();
        BigDecimal approvedRate = request.approvedRate() == null
            ? application.getAnnualInterestRate()
            : request.approvedRate();
        Integer approvedTenureMonths = request.approvedTenureMonths();

        if (approvedAmount.compareTo(application.getRequestedAmount()) > 0) {
            throw new IllegalArgumentException(
                "Approved amount cannot exceed the requested amount."
            );
        }
        if (approvedTenureMonths == null || approvedTenureMonths < 1) {
            throw new IllegalArgumentException(
                "Approved tenure must be at least one month."
            );
        }
        if (approvedTenureMonths > application.getLoanType().getMaxTenureMonths()) {
            throw new IllegalArgumentException(
                "Approved tenure cannot exceed "
                    + application.getLoanType().getMaxTenureMonths()
                    + " months for loan type "
                    + application.getLoanType().getCode()
                    + "."
            );
        }

        LocalDateTime decidedAt = LocalDateTime.now();
        application.setStatus(ApplicationStatus.APPROVED);
        application.setApprovedAmount(approvedAmount);
        application.setApprovedRate(approvedRate);
        application.setApprovedTenureMonths(approvedTenureMonths);
        application.setDecidedBy(actor);
        application.setDecisionRemarks(request.remarks().trim());
        application.setDecidedAt(decidedAt);

        applicationRepository.save(application);
        saveAuditRecord(
            application,
            actor,
            "APPROVE_APPLICATION",
            ApplicationStatus.APPROVED,
            request.remarks().trim()
        );

        return toResponse(application, actor);
    }

    @Transactional
    public LoanApplicationDecisionResponse reject(
        Long applicationId,
        LoanApplicationRejectionRequest request,
        String actorEmail
    ) {
        User actor = findAdmin(actorEmail);
        LoanApplication application = findApplicationForDecision(applicationId);
        validatePending(application);
        validateDifferentActor(application, actor);

        LocalDateTime decidedAt = LocalDateTime.now();
        application.setStatus(ApplicationStatus.REJECTED);
        application.setApprovedAmount(null);
        application.setApprovedRate(null);
        application.setDecidedBy(actor);
        application.setDecisionRemarks(request.remarks().trim());
        application.setDecidedAt(decidedAt);

        applicationRepository.save(application);
        saveAuditRecord(
            application,
            actor,
            "REJECT_APPLICATION",
            ApplicationStatus.REJECTED,
            request.remarks().trim()
        );

        return toResponse(application, actor);
    }

    private User findAdmin(String actorEmail) {
        User actor = userRepository.findByEmailIgnoreCase(actorEmail)
            .orElseThrow(() -> new BadCredentialsException("Authenticated user was not found."));
        if (!actor.isActive() || actor.getRole() != UserRole.ADMIN) {
            throw new IllegalStateException("Only ADMIN users can decide loan applications.");
        }
        return actor;
    }

    private LoanApplication findApplicationForDecision(Long applicationId) {
        return applicationRepository.findByIdForDecision(applicationId)
            .orElseThrow(() -> new LoanApplicationNotFoundException(applicationId));
    }

    private void validatePending(LoanApplication application) {
        if (application.getStatus() != ApplicationStatus.PENDING) {
            throw new IllegalStateException(
                "Only PENDING applications can be approved or rejected."
            );
        }
    }

    private void validateDifferentActor(LoanApplication application, User actor) {
        if (application.getCreatedBy() != null
            && application.getCreatedBy().getId().equals(actor.getId())) {
            throw new IllegalStateException(
                "The application creator cannot approve or reject their own application."
            );
        }
    }

    private void saveAuditRecord(
        LoanApplication application,
        User actor,
        String action,
        ApplicationStatus status,
        String remarks
    ) {
        AuditLog auditLog = new AuditLog();
        auditLog.setActor(actor);
        auditLog.setActorRole(actor.getRole().name());
        auditLog.setAction(action);
        auditLog.setEntityType("LOAN_APPLICATION");
        auditLog.setEntityId(application.getId());
        auditLog.setBeforeState(toJson(Map.of("status", ApplicationStatus.PENDING.name())));
        auditLog.setAfterState(toJson(Map.of(
            "status", status.name(),
            "remarks", remarks
        )));
        auditLogRepository.save(auditLog);
    }

    private String toJson(Map<String, String> values) {
        try {
            return objectMapper.writeValueAsString(new LinkedHashMap<>(values));
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Unable to create decision audit record.", ex);
        }
    }

    private LoanApplicationDecisionResponse toResponse(
        LoanApplication application,
        User actor
    ) {
        return new LoanApplicationDecisionResponse(
            application.getId(),
            application.getApplicationNo(),
            application.getStatus(),
            actor.getFullName(),
            actor.getEmail(),
            application.getDecisionRemarks(),
            application.getApprovedAmount(),
            application.getApprovedRate(),
            application.getApprovedTenureMonths(),
            application.getDecidedAt()
        );
    }
}
