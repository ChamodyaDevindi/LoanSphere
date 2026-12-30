package com.loansphere.modules.repayment.repository;

import com.loansphere.modules.repayment.entity.RepaymentAllocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RepaymentAllocationRepository extends JpaRepository<RepaymentAllocation, Long> {

    /**
     * Phase 6B must verify inside its transactional repayment service that each
     * schedule belongs to the repayment's loan before persisting an allocation.
     */
    @Query("""
        SELECT allocation FROM RepaymentAllocation allocation
        JOIN FETCH allocation.schedule schedule
        WHERE allocation.repayment.id = :repaymentId
        ORDER BY schedule.installmentNo ASC
        """)
    List<RepaymentAllocation> findByRepaymentIdOrderByScheduleInstallmentNoAsc(
        @Param("repaymentId") Long repaymentId
    );

    boolean existsByRepaymentIdAndScheduleId(Long repaymentId, Long scheduleId);
}
