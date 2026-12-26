-- ============================================================================
-- LoanSphere — Power BI Read-Only Analytical Views (MySQL 8.0+)
-- Built strictly on the approved 8-table schema with NO customer PII exposed.
-- Grant SELECT on these views to a dedicated `bi_readonly` MySQL user.
-- ============================================================================

-- 1. Monthly Loan Applications
CREATE OR REPLACE VIEW vw_monthly_loan_applications AS
SELECT
    DATE_FORMAT(COALESCE(la.submitted_at, la.created_at), '%Y-%m') AS month,
    la.branch_code,
    lt.name AS loan_category,
    SUM(CASE WHEN la.status = 'DRAFT' THEN 1 ELSE 0 END) AS draft_count,
    SUM(CASE WHEN la.status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED') THEN 1 ELSE 0 END) AS submitted_count,
    SUM(CASE WHEN la.status = 'UNDER_REVIEW' THEN 1 ELSE 0 END) AS under_review_count,
    COUNT(*) AS total_applications,
    SUM(la.requested_amount) AS requested_volume_lkr,
    ROUND(AVG(la.dti_ratio_pct), 2) AS avg_dti_pct,
    ROUND(AVG(c.credit_score), 0) AS avg_credit_score
FROM loan_applications la
INNER JOIN loan_types lt ON lt.id = la.loan_type_id
INNER JOIN customers c ON c.id = la.customer_id
GROUP BY
    DATE_FORMAT(COALESCE(la.submitted_at, la.created_at), '%Y-%m'),
    la.branch_code,
    lt.name;

-- 2. Approved and Rejected Loans
CREATE OR REPLACE VIEW vw_approved_rejected_loans AS
SELECT
    DATE_FORMAT(la.decided_at, '%Y-%m') AS month,
    lt.name AS loan_category,
    SUM(CASE WHEN la.status = 'APPROVED' THEN 1 ELSE 0 END) AS approved_count,
    SUM(CASE WHEN la.status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected_count,
    SUM(CASE WHEN la.status = 'APPROVED' THEN COALESCE(la.approved_amount, la.requested_amount) ELSE 0 END) AS approved_amount_lkr,
    SUM(CASE WHEN la.status = 'REJECTED' THEN la.requested_amount ELSE 0 END) AS rejected_amount_lkr,
    ROUND(
        100.0 * SUM(CASE WHEN la.status = 'APPROVED' THEN 1 ELSE 0 END)
        / NULLIF(COUNT(*), 0),
        2
    ) AS approval_rate_pct
FROM loan_applications la
INNER JOIN loan_types lt ON lt.id = la.loan_type_id
WHERE la.status IN ('APPROVED', 'REJECTED')
  AND la.decided_at IS NOT NULL
GROUP BY
    DATE_FORMAT(la.decided_at, '%Y-%m'),
    lt.name;

-- 3. Total Outstanding Loans & DPD Aging Buckets
CREATE OR REPLACE VIEW vw_total_outstanding_loans AS
SELECT
    CURRENT_DATE() AS snapshot_date,
    l.branch_code,
    lt.name AS loan_category,
    CASE
        WHEN l.days_past_due = 0 THEN 'Current (0d)'
        WHEN l.days_past_due <= 30 THEN '1-30 DPD'
        WHEN l.days_past_due <= 60 THEN '31-60 DPD'
        WHEN l.days_past_due <= 90 THEN '61-90 DPD'
        ELSE '90+ DPD (NPL)'
    END AS dpd_bucket,
    CASE WHEN l.days_past_due >= 90 THEN 1 ELSE 0 END AS is_npl,
    COUNT(*) AS account_count,
    SUM(l.outstanding_principal) AS outstanding_principal_lkr,
    SUM(l.outstanding_interest) AS outstanding_interest_lkr,
    SUM(l.outstanding_penalty) AS outstanding_penalty_lkr,
    SUM(l.outstanding_principal + l.outstanding_interest + l.outstanding_penalty) AS total_outstanding_lkr
FROM loans l
INNER JOIN loan_types lt ON lt.id = l.loan_type_id
WHERE l.status IN ('ACTIVE', 'DELINQUENT')
GROUP BY
    l.branch_code,
    lt.name,
    CASE
        WHEN l.days_past_due = 0 THEN 'Current (0d)'
        WHEN l.days_past_due <= 30 THEN '1-30 DPD'
        WHEN l.days_past_due <= 60 THEN '31-60 DPD'
        WHEN l.days_past_due <= 90 THEN '61-90 DPD'
        ELSE '90+ DPD (NPL)'
    END,
    CASE WHEN l.days_past_due >= 90 THEN 1 ELSE 0 END;

-- 4. Monthly Repayment Trends
CREATE OR REPLACE VIEW vw_repayment_trends AS
SELECT
    DATE_FORMAT(r.payment_date, '%Y-%m') AS month,
    SUM(CASE WHEN r.entry_type = 'PAYMENT' THEN r.amount ELSE 0 END) AS collected_total_lkr,
    SUM(CASE WHEN r.entry_type = 'PAYMENT' THEN r.allocated_principal ELSE 0 END) AS principal_collected_lkr,
    SUM(CASE WHEN r.entry_type = 'PAYMENT' THEN r.allocated_interest ELSE 0 END) AS interest_collected_lkr,
    SUM(CASE WHEN r.entry_type = 'PAYMENT' THEN r.allocated_penalty ELSE 0 END) AS penalty_collected_lkr,
    ABS(SUM(CASE WHEN r.entry_type = 'REVERSAL' THEN r.amount ELSE 0 END)) AS reversals_lkr,
    SUM(r.amount) AS net_collected_lkr
FROM repayments r
GROUP BY DATE_FORMAT(r.payment_date, '%Y-%m');

-- 5. Loan Category Analysis
CREATE OR REPLACE VIEW vw_loan_category_analysis AS
SELECT
    lt.code AS product_code,
    lt.name AS loan_category,
    lt.interest_method,
    COUNT(l.id) AS active_loans,
    COALESCE(SUM(l.principal_amount), 0) AS disbursed_total_lkr,
    COALESCE(SUM(l.outstanding_principal + l.outstanding_interest + l.outstanding_penalty), 0) AS outstanding_total_lkr,
    COALESCE(ROUND(AVG(l.principal_amount), 2), 0) AS avg_ticket_size_lkr,
    COALESCE(ROUND(AVG(l.annual_interest_rate), 2), 0) AS avg_interest_rate_pct,
    ROUND(
        100.0 * COALESCE(SUM(CASE WHEN l.days_past_due > 30 THEN l.outstanding_principal ELSE 0 END), 0)
        / NULLIF(SUM(l.outstanding_principal), 0),
        2
    ) AS par_30_plus_pct,
    ROUND(
        100.0 * COALESCE(SUM(CASE WHEN l.days_past_due >= 90 THEN l.outstanding_principal ELSE 0 END), 0)
        / NULLIF(SUM(l.outstanding_principal), 0),
        2
    ) AS npl_90_plus_pct
FROM loan_types lt
LEFT JOIN loans l
    ON l.loan_type_id = lt.id
    AND l.status IN ('ACTIVE', 'DELINQUENT')
GROUP BY lt.code, lt.name, lt.interest_method;
