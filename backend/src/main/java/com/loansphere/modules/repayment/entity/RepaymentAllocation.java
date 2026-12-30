package com.loansphere.modules.repayment.entity;

import com.loansphere.modules.loan.entity.RepaymentSchedule;
import jakarta.persistence.*;
import org.hibernate.annotations.Check;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "repayment_allocations",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uq_repayment_schedule_allocation",
            columnNames = {"repayment_id", "schedule_id"}
        )
    }
)
@Check(constraints =
    "allocated_penalty >= 0.0000 "
        + "AND allocated_interest >= 0.0000 "
        + "AND allocated_principal >= 0.0000 "
        + "AND (allocated_penalty > 0.0000 "
        + "OR allocated_interest > 0.0000 "
        + "OR allocated_principal > 0.0000)"
)
public class RepaymentAllocation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "repayment_id", nullable = false)
    private Repayment repayment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "schedule_id", nullable = false)
    private RepaymentSchedule schedule;

    @Column(name = "allocated_penalty", nullable = false, precision = 19, scale = 4)
    private BigDecimal allocatedPenalty = BigDecimal.ZERO;

    @Column(name = "allocated_interest", nullable = false, precision = 19, scale = 4)
    private BigDecimal allocatedInterest = BigDecimal.ZERO;

    @Column(name = "allocated_principal", nullable = false, precision = 19, scale = 4)
    private BigDecimal allocatedPrincipal = BigDecimal.ZERO;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Repayment getRepayment() { return repayment; }
    public void setRepayment(Repayment repayment) { this.repayment = repayment; }
    public RepaymentSchedule getSchedule() { return schedule; }
    public void setSchedule(RepaymentSchedule schedule) { this.schedule = schedule; }
    public BigDecimal getAllocatedPenalty() { return allocatedPenalty; }
    public void setAllocatedPenalty(BigDecimal allocatedPenalty) {
        this.allocatedPenalty = allocatedPenalty;
    }
    public BigDecimal getAllocatedInterest() { return allocatedInterest; }
    public void setAllocatedInterest(BigDecimal allocatedInterest) {
        this.allocatedInterest = allocatedInterest;
    }
    public BigDecimal getAllocatedPrincipal() { return allocatedPrincipal; }
    public void setAllocatedPrincipal(BigDecimal allocatedPrincipal) {
        this.allocatedPrincipal = allocatedPrincipal;
    }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
