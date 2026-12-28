package com.loansphere.modules.origination.repository;

import com.loansphere.common.enums.ApplicationStatus;
import com.loansphere.modules.origination.entity.LoanApplication;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface LoanApplicationRepository extends JpaRepository<LoanApplication, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT la FROM LoanApplication la WHERE la.id = :applicationId")
    Optional<LoanApplication> findByIdForDecision(
        @Param("applicationId") Long applicationId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT la FROM LoanApplication la WHERE la.id = :applicationId")
    Optional<LoanApplication> findByIdForDisbursement(
        @Param("applicationId") Long applicationId
    );

    @Query("""
        SELECT la FROM LoanApplication la
        JOIN la.customer customer
        JOIN la.loanType loanType
        WHERE (:query IS NULL OR
               LOWER(la.applicationNo) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(customer.fullName) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(customer.customerNo) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(loanType.code) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(loanType.name) LIKE LOWER(CONCAT('%', :query, '%')))
          AND (:customerId IS NULL OR customer.id = :customerId)
          AND (:loanTypeId IS NULL OR loanType.id = :loanTypeId)
          AND (:status IS NULL OR la.status = :status)
          AND (:branchCode IS NULL OR la.branchCode = :branchCode)
        """)
    Page<LoanApplication> searchApplications(
        @Param("query") String query,
        @Param("customerId") Long customerId,
        @Param("loanTypeId") Long loanTypeId,
        @Param("status") ApplicationStatus status,
        @Param("branchCode") String branchCode,
        Pageable pageable
    );
}
