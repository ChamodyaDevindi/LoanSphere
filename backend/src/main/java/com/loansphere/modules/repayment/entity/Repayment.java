package com.loansphere.modules.repayment.entity;

import com.loansphere.common.enums.PaymentMethod;
import com.loansphere.common.enums.RepaymentEntryType;
import com.loansphere.common.enums.RepaymentStatus;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.loan.entity.Loan;
import com.loansphere.modules.loan.entity.RepaymentSchedule;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "repayments")
public class Repayment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "receipt_no", nullable = false, unique = true, length = 24)
    private String receiptNo;

    @Column(name = "idempotency_key", nullable = false, unique = true, length = 64)
    private String idempotencyKey;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "loan_id", nullable = false)
    private Loan loan;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "schedule_id")
    private RepaymentSchedule schedule;

    @Column(name = "amount", nullable = false, precision = 19, scale = 4)
    private BigDecimal amount;

    @Column(name = "allocated_penalty", nullable = false, precision = 19, scale = 4)
    private BigDecimal allocatedPenalty = BigDecimal.ZERO;

    @Column(name = "allocated_interest", nullable = false, precision = 19, scale = 4)
    private BigDecimal allocatedInterest = BigDecimal.ZERO;

    @Column(name = "allocated_principal", nullable = false, precision = 19, scale = 4)
    private BigDecimal allocatedPrincipal = BigDecimal.ZERO;

    @Column(name = "payment_date", nullable = false)
    private LocalDate paymentDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, length = 25)
    private PaymentMethod paymentMethod;

    @Column(name = "reference_no", length = 64)
    private String referenceNo;

    @Enumerated(EnumType.STRING)
    @Column(name = "entry_type", nullable = false, length = 15)
    private RepaymentEntryType entryType = RepaymentEntryType.PAYMENT;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 15)
    private RepaymentStatus status = RepaymentStatus.POSTED;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reversal_of_id", unique = true)
    private Repayment reversalOf;

    @Column(name = "remarks", columnDefinition = "TEXT")
    private String remarks;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recorded_by", nullable = false)
    private User recordedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getReceiptNo() { return receiptNo; }
    public void setReceiptNo(String receiptNo) { this.receiptNo = receiptNo; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public Loan getLoan() { return loan; }
    public void setLoan(Loan loan) { this.loan = loan; }
    public RepaymentSchedule getSchedule() { return schedule; }
    public void setSchedule(RepaymentSchedule schedule) { this.schedule = schedule; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public BigDecimal getAllocatedPenalty() { return allocatedPenalty; }
    public void setAllocatedPenalty(BigDecimal allocatedPenalty) { this.allocatedPenalty = allocatedPenalty; }
    public BigDecimal getAllocatedInterest() { return allocatedInterest; }
    public void setAllocatedInterest(BigDecimal allocatedInterest) { this.allocatedInterest = allocatedInterest; }
    public BigDecimal getAllocatedPrincipal() { return allocatedPrincipal; }
    public void setAllocatedPrincipal(BigDecimal allocatedPrincipal) { this.allocatedPrincipal = allocatedPrincipal; }
    public LocalDate getPaymentDate() { return paymentDate; }
    public void setPaymentDate(LocalDate paymentDate) { this.paymentDate = paymentDate; }
    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(PaymentMethod paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getReferenceNo() { return referenceNo; }
    public void setReferenceNo(String referenceNo) { this.referenceNo = referenceNo; }
    public RepaymentEntryType getEntryType() { return entryType; }
    public void setEntryType(RepaymentEntryType entryType) { this.entryType = entryType; }
    public RepaymentStatus getStatus() { return status; }
    public void setStatus(RepaymentStatus status) { this.status = status; }
    public Repayment getReversalOf() { return reversalOf; }
    public void setReversalOf(Repayment reversalOf) { this.reversalOf = reversalOf; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public User getRecordedBy() { return recordedBy; }
    public void setRecordedBy(User recordedBy) { this.recordedBy = recordedBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
