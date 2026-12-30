package com.loansphere.modules.repayment.repository;

import com.loansphere.modules.repayment.entity.Repayment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RepaymentRepository extends JpaRepository<Repayment, Long> {

    /**
     * Phase 6B idempotency policy:
     * same key and payload returns the original repayment; same key and a different
     * payload returns HTTP 409 Conflict.
     */
    Optional<Repayment> findByIdempotencyKey(String idempotencyKey);

    List<Repayment> findByLoanIdOrderByCreatedAtDescIdDesc(Long loanId);
}
