-- ============================================================================
-- LoanSphere — Flyway V1: Core Banking Schema (MySQL 8.0+)
-- Strictly 8 normalized tables with CHECK, UNIQUE, and FK integrity rules
-- ============================================================================

-- 1. USERS (Staff Identity & RBAC)
CREATE TABLE users (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    employee_id     VARCHAR(24)     NOT NULL,
    full_name       VARCHAR(120)    NOT NULL,
    email           VARCHAR(160)    NOT NULL,
    password_hash   VARCHAR(255)    NOT NULL,
    role            ENUM(
                        'ADMIN',
                        'CREDIT_MANAGER',
                        'LOAN_OFFICER',
                        'CASHIER',
                        'ANALYST'
                    )               NOT NULL,
    branch_code     VARCHAR(20)     NOT NULL,
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
    last_login_at   DATETIME(3)     NULL,
    created_at      DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at      DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uq_users_employee_id UNIQUE (employee_id),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_active CHECK (is_active IN (0, 1)),

    INDEX idx_users_role_branch (role, branch_code),
    INDEX idx_users_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2. CUSTOMERS (Borrower Profile & KYC Compliance)
CREATE TABLE customers (
    id                      BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
    customer_no             VARCHAR(24)       NOT NULL,
    national_id             VARCHAR(30)       NOT NULL,
    full_name               VARCHAR(150)      NOT NULL,
    email                   VARCHAR(160)      NOT NULL,
    phone                   VARCHAR(30)       NOT NULL,
    date_of_birth           DATE              NOT NULL,
    address                 VARCHAR(300)      NOT NULL,
    branch_code             VARCHAR(20)       NOT NULL,
    employment_type         ENUM(
                                'SALARIED_PRIVATE',
                                'SALARIED_GOVERNMENT',
                                'SELF_EMPLOYED',
                                'SME_OWNER'
                            )                 NOT NULL,
    employer_name           VARCHAR(150)      NULL,
    monthly_income          DECIMAL(19,4)     NOT NULL,
    existing_monthly_debt   DECIMAL(19,4)     NOT NULL DEFAULT 0.0000,
    credit_score            SMALLINT UNSIGNED NOT NULL DEFAULT 680,
    kyc_status              ENUM(
                                'PENDING',
                                'VERIFIED',
                                'REJECTED'
                            )                 NOT NULL DEFAULT 'PENDING',
    kyc_remarks             TEXT              NULL,
    kyc_verified_by         BIGINT UNSIGNED   NULL,
    kyc_verified_at         DATETIME(3)       NULL,
    created_by              BIGINT UNSIGNED   NOT NULL,
    created_at              DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at              DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_customers PRIMARY KEY (id),
    CONSTRAINT uq_customers_customer_no UNIQUE (customer_no),
    CONSTRAINT uq_customers_national_id UNIQUE (national_id),
    CONSTRAINT fk_customers_created_by FOREIGN KEY (created_by)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_customers_kyc_verified_by FOREIGN KEY (kyc_verified_by)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,

    CONSTRAINT chk_customers_income CHECK (monthly_income >= 0.0000),
    CONSTRAINT chk_customers_debt CHECK (existing_monthly_debt >= 0.0000),
    CONSTRAINT chk_customers_credit_score CHECK (credit_score BETWEEN 300 AND 850),
    CONSTRAINT chk_customers_kyc_audit CHECK (
        (kyc_status = 'VERIFIED' AND kyc_verified_by IS NOT NULL AND kyc_verified_at IS NOT NULL)
        OR kyc_status IN ('PENDING', 'REJECTED')
    ),

    INDEX idx_customers_branch_kyc (branch_code, kyc_status),
    INDEX idx_customers_full_name (full_name),
    INDEX idx_customers_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 3. LOAN_TYPES (Loan Product Catalog & Policy Rules)
CREATE TABLE loan_types (
    id                      BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
    code                    VARCHAR(20)       NOT NULL,
    name                    VARCHAR(100)      NOT NULL,
    interest_method         ENUM(
                                'REDUCING_BALANCE',
                                'FLAT_RATE'
                            )                 NOT NULL DEFAULT 'REDUCING_BALANCE',
    annual_interest_rate    DECIMAL(7,4)      NOT NULL,
    min_amount              DECIMAL(19,4)     NOT NULL,
    max_amount              DECIMAL(19,4)     NOT NULL,
    min_tenure_months       SMALLINT UNSIGNED NOT NULL,
    max_tenure_months       SMALLINT UNSIGNED NOT NULL,
    processing_fee_pct      DECIMAL(7,4)      NOT NULL DEFAULT 0.0000,
    late_penalty_pct        DECIMAL(7,4)      NOT NULL DEFAULT 0.0000,
    grace_period_days       TINYINT UNSIGNED  NOT NULL DEFAULT 5,
    is_active               TINYINT(1)        NOT NULL DEFAULT 1,
    created_at              DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at              DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_loan_types PRIMARY KEY (id),
    CONSTRAINT uq_loan_types_code UNIQUE (code),
    CONSTRAINT uq_loan_types_name UNIQUE (name),

    CONSTRAINT chk_loan_types_rate CHECK (annual_interest_rate >= 0.0000 AND annual_interest_rate <= 100.0000),
    CONSTRAINT chk_loan_types_amounts CHECK (min_amount > 0.0000 AND max_amount >= min_amount),
    CONSTRAINT chk_loan_types_tenure CHECK (min_tenure_months >= 1 AND max_tenure_months >= min_tenure_months),
    CONSTRAINT chk_loan_types_fees CHECK (processing_fee_pct BETWEEN 0.0000 AND 25.0000 AND late_penalty_pct BETWEEN 0.0000 AND 25.0000),
    CONSTRAINT chk_loan_types_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 4. LOAN_APPLICATIONS (Origination & Maker-Checker Approval Workflow)
CREATE TABLE loan_applications (
    id                          BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
    application_no              VARCHAR(24)       NOT NULL,
    customer_id                 BIGINT UNSIGNED   NOT NULL,
    loan_type_id                BIGINT UNSIGNED   NOT NULL,
    branch_code                 VARCHAR(20)       NOT NULL,
    requested_amount            DECIMAL(19,4)     NOT NULL,
    requested_tenure_months     SMALLINT UNSIGNED NOT NULL,
    annual_interest_rate        DECIMAL(7,4)      NOT NULL,
    calculated_emi              DECIMAL(19,4)     NOT NULL,
    dti_ratio_pct               DECIMAL(7,4)      NOT NULL,
    risk_band                   ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL,
    purpose                     VARCHAR(300)      NOT NULL,
    status                      ENUM(
                                    'DRAFT',
                                    'PENDING',
                                    'UNDER_REVIEW',
                                    'APPROVED',
                                    'REJECTED',
                                    'CANCELLED'
                                )                 NOT NULL DEFAULT 'DRAFT',
    approved_amount             DECIMAL(19,4)     NULL,
    approved_rate               DECIMAL(7,4)      NULL,
    created_by                  BIGINT UNSIGNED   NOT NULL,
    decided_by                  BIGINT UNSIGNED   NULL,
    decision_remarks            TEXT              NULL,
    submitted_at                DATETIME(3)       NULL,
    decided_at                  DATETIME(3)       NULL,
    created_at                  DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at                  DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_loan_applications PRIMARY KEY (id),
    CONSTRAINT uq_loan_applications_no UNIQUE (application_no),
    CONSTRAINT fk_applications_customer FOREIGN KEY (customer_id)
        REFERENCES customers (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_applications_loan_type FOREIGN KEY (loan_type_id)
        REFERENCES loan_types (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_applications_created_by FOREIGN KEY (created_by)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_applications_decided_by FOREIGN KEY (decided_by)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,

    CONSTRAINT chk_app_amount CHECK (requested_amount > 0.0000),
    CONSTRAINT chk_app_tenure CHECK (requested_tenure_months >= 1),
    CONSTRAINT chk_app_rate CHECK (annual_interest_rate >= 0.0000 AND annual_interest_rate <= 100.0000),
    CONSTRAINT chk_app_emi CHECK (calculated_emi > 0.0000),
    CONSTRAINT chk_app_dti CHECK (dti_ratio_pct >= 0.0000),
    CONSTRAINT chk_app_approved_amount CHECK (approved_amount IS NULL OR approved_amount > 0.0000),
    CONSTRAINT chk_app_approved_rate CHECK (approved_rate IS NULL OR (approved_rate >= 0.0000 AND approved_rate <= 100.0000)),
    CONSTRAINT chk_app_maker_checker CHECK (decided_by IS NULL OR decided_by <> created_by),
    CONSTRAINT chk_app_decision_fields CHECK (
        (status IN ('APPROVED', 'REJECTED') AND decided_by IS NOT NULL AND decided_at IS NOT NULL)
        OR status NOT IN ('APPROVED', 'REJECTED')
    ),

    INDEX idx_applications_status_branch (status, branch_code, submitted_at),
    INDEX idx_applications_customer (customer_id),
    INDEX idx_applications_maker (created_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 5. LOANS (Disbursed Core Loan Accounts & Servicing Totals)
CREATE TABLE loans (
    id                      BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
    loan_no                 VARCHAR(24)       NOT NULL,
    application_id          BIGINT UNSIGNED   NOT NULL,
    customer_id             BIGINT UNSIGNED   NOT NULL,
    loan_type_id            BIGINT UNSIGNED   NOT NULL,
    branch_code             VARCHAR(20)       NOT NULL,
    principal_amount        DECIMAL(19,4)     NOT NULL,
    annual_interest_rate    DECIMAL(7,4)      NOT NULL,
    tenure_months           SMALLINT UNSIGNED NOT NULL,
    interest_method         ENUM(
                                'REDUCING_BALANCE',
                                'FLAT_RATE'
                            )                 NOT NULL,
    emi_amount              DECIMAL(19,4)     NOT NULL,
    processing_fee_amount   DECIMAL(19,4)     NOT NULL DEFAULT 0.0000,
    outstanding_principal   DECIMAL(19,4)     NOT NULL,
    outstanding_interest    DECIMAL(19,4)     NOT NULL,
    outstanding_penalty     DECIMAL(19,4)     NOT NULL DEFAULT 0.0000,
    days_past_due           SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    status                  ENUM(
                                'ACTIVE',
                                'DELINQUENT',
                                'CLOSED',
                                'WRITTEN_OFF'
                            )                 NOT NULL DEFAULT 'ACTIVE',
    disbursed_date          DATE              NOT NULL,
    maturity_date           DATE              NOT NULL,
    disbursed_by            BIGINT UNSIGNED   NOT NULL,
    version                 INT UNSIGNED      NOT NULL DEFAULT 0,
    created_at              DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at              DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_loans PRIMARY KEY (id),
    CONSTRAINT uq_loans_loan_no UNIQUE (loan_no),
    CONSTRAINT uq_loans_application_id UNIQUE (application_id),
    CONSTRAINT fk_loans_application FOREIGN KEY (application_id)
        REFERENCES loan_applications (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_loans_customer FOREIGN KEY (customer_id)
        REFERENCES customers (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_loans_loan_type FOREIGN KEY (loan_type_id)
        REFERENCES loan_types (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_loans_disbursed_by FOREIGN KEY (disbursed_by)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,

    CONSTRAINT chk_loans_principal CHECK (principal_amount > 0.0000),
    CONSTRAINT chk_loans_rate CHECK (annual_interest_rate >= 0.0000 AND annual_interest_rate <= 100.0000),
    CONSTRAINT chk_loans_tenure CHECK (tenure_months >= 1),
    CONSTRAINT chk_loans_emi CHECK (emi_amount > 0.0000),
    CONSTRAINT chk_loans_fee CHECK (processing_fee_amount >= 0.0000),
    CONSTRAINT chk_loans_balances CHECK (
        outstanding_principal >= 0.0000
        AND outstanding_interest >= 0.0000
        AND outstanding_penalty >= 0.0000
        AND outstanding_principal <= principal_amount
    ),
    CONSTRAINT chk_loans_dates CHECK (maturity_date > disbursed_date),
    CONSTRAINT chk_loans_closed_zero CHECK (
        status <> 'CLOSED'
        OR (outstanding_principal = 0.0000 AND outstanding_interest = 0.0000 AND outstanding_penalty = 0.0000)
    ),

    INDEX idx_loans_status_dpd (status, days_past_due),
    INDEX idx_loans_customer (customer_id),
    INDEX idx_loans_branch_disbursed (branch_code, disbursed_date),
    INDEX idx_loans_loan_type (loan_type_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 6. REPAYMENT_SCHEDULES (Amortization Installments)
CREATE TABLE repayment_schedules (
    id                  BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
    loan_id             BIGINT UNSIGNED   NOT NULL,
    installment_no      SMALLINT UNSIGNED NOT NULL,
    due_date            DATE              NOT NULL,
    opening_balance     DECIMAL(19,4)     NOT NULL,
    principal_due       DECIMAL(19,4)     NOT NULL,
    interest_due        DECIMAL(19,4)     NOT NULL,
    penalty_due         DECIMAL(19,4)     NOT NULL DEFAULT 0.0000,
    principal_paid      DECIMAL(19,4)     NOT NULL DEFAULT 0.0000,
    interest_paid       DECIMAL(19,4)     NOT NULL DEFAULT 0.0000,
    penalty_paid        DECIMAL(19,4)     NOT NULL DEFAULT 0.0000,
    closing_balance     DECIMAL(19,4)     NOT NULL,
    status              ENUM(
                            'UPCOMING',
                            'DUE',
                            'PARTIAL',
                            'OVERDUE',
                            'PAID'
                        )                 NOT NULL DEFAULT 'UPCOMING',
    paid_date           DATE              NULL,
    created_at          DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at          DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_repayment_schedules PRIMARY KEY (id),
    CONSTRAINT uq_schedule_loan_installment UNIQUE (loan_id, installment_no),
    CONSTRAINT fk_schedules_loan FOREIGN KEY (loan_id)
        REFERENCES loans (id) ON DELETE RESTRICT ON UPDATE RESTRICT,

    CONSTRAINT chk_sched_installment_no CHECK (installment_no >= 1),
    CONSTRAINT chk_sched_balances CHECK (opening_balance >= 0.0000 AND closing_balance >= 0.0000),
    CONSTRAINT chk_sched_dues CHECK (principal_due >= 0.0000 AND interest_due >= 0.0000 AND penalty_due >= 0.0000),
    CONSTRAINT chk_sched_paid_bounds CHECK (
        principal_paid >= 0.0000 AND principal_paid <= principal_due
        AND interest_paid >= 0.0000 AND interest_paid <= interest_due
        AND penalty_paid >= 0.0000 AND penalty_paid <= penalty_due
    ),
    CONSTRAINT chk_sched_paid_status CHECK (
        status <> 'PAID'
        OR (principal_paid = principal_due AND interest_paid = interest_due AND penalty_paid = penalty_due)
    ),

    INDEX idx_schedules_due_status (due_date, status),
    INDEX idx_schedules_loan_status (loan_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 7. REPAYMENTS (Append-Only Collections & Reversal Ledger)
CREATE TABLE repayments (
    id                      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    receipt_no              VARCHAR(24)     NOT NULL,
    idempotency_key         VARCHAR(64)     NOT NULL,
    loan_id                 BIGINT UNSIGNED NOT NULL,
    schedule_id             BIGINT UNSIGNED NULL,
    amount                  DECIMAL(19,4)   NOT NULL,
    allocated_penalty       DECIMAL(19,4)   NOT NULL DEFAULT 0.0000,
    allocated_interest      DECIMAL(19,4)   NOT NULL DEFAULT 0.0000,
    allocated_principal     DECIMAL(19,4)   NOT NULL DEFAULT 0.0000,
    payment_date            DATE            NOT NULL,
    payment_method          ENUM(
                                'BANK_TRANSFER',
                                'STANDING_ORDER',
                                'COUNTER_CASH',
                                'ONLINE_PORTAL',
                                'CHEQUE'
                            )               NOT NULL,
    reference_no            VARCHAR(64)     NULL,
    entry_type              ENUM('PAYMENT', 'REVERSAL') NOT NULL DEFAULT 'PAYMENT',
    status                  ENUM('POSTED', 'REVERSED', 'REVERSAL') NOT NULL DEFAULT 'POSTED',
    reversal_of_id          BIGINT UNSIGNED NULL,
    remarks                 TEXT            NULL,
    recorded_by             BIGINT UNSIGNED NOT NULL,
    created_at              DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_repayments PRIMARY KEY (id),
    CONSTRAINT uq_repayments_receipt_no UNIQUE (receipt_no),
    CONSTRAINT uq_repayments_idempotency_key UNIQUE (idempotency_key),
    CONSTRAINT uq_repayments_reversal_of UNIQUE (reversal_of_id),
    CONSTRAINT fk_repayments_loan FOREIGN KEY (loan_id)
        REFERENCES loans (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_repayments_schedule FOREIGN KEY (schedule_id)
        REFERENCES repayment_schedules (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_repayments_reversal_of FOREIGN KEY (reversal_of_id)
        REFERENCES repayments (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_repayments_recorded_by FOREIGN KEY (recorded_by)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,

    CONSTRAINT chk_repay_waterfall_sum CHECK (
        allocated_penalty + allocated_interest + allocated_principal = amount
    ),
    CONSTRAINT chk_repay_entry_semantics CHECK (
        (entry_type = 'PAYMENT'
            AND amount > 0.0000
            AND allocated_penalty >= 0.0000
            AND allocated_interest >= 0.0000
            AND allocated_principal >= 0.0000
            AND reversal_of_id IS NULL
            AND status IN ('POSTED', 'REVERSED'))
        OR
        (entry_type = 'REVERSAL'
            AND amount < 0.0000
            AND allocated_penalty <= 0.0000
            AND allocated_interest <= 0.0000
            AND allocated_principal <= 0.0000
            AND reversal_of_id IS NOT NULL
            AND status = 'REVERSAL')
    ),

    INDEX idx_repayments_loan_date (loan_id, payment_date),
    INDEX idx_repayments_date_status (payment_date, status),
    INDEX idx_repayments_recorded_by (recorded_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 8. AUDIT_LOGS (Immutable Compliance & Change History Trail)
CREATE TABLE audit_logs (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    request_id      VARCHAR(64)     NULL,
    actor_id        BIGINT UNSIGNED NULL,
    actor_role      VARCHAR(30)     NOT NULL,
    action          VARCHAR(64)     NOT NULL,
    entity_type     VARCHAR(50)     NOT NULL,
    entity_id       BIGINT UNSIGNED NOT NULL,
    before_state    JSON            NULL,
    after_state     JSON            NULL,
    ip_address      VARCHAR(45)     NULL,
    created_at      DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT pk_audit_logs PRIMARY KEY (id),
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT,

    INDEX idx_audit_entity (entity_type, entity_id, created_at),
    INDEX idx_audit_actor (actor_id, created_at),
    INDEX idx_audit_action_date (action, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
