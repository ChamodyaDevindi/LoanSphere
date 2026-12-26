-- ============================================================================
-- LoanSphere — Flyway V2: Synthetic Banking Seed Data
-- Fictional records ONLY — zero real customer PII.
-- Loan products are ready immediately for origination & underwriting tests.
-- ============================================================================

INSERT INTO loan_types (
    code, name, interest_method, annual_interest_rate,
    min_amount, max_amount, min_tenure_months, max_tenure_months,
    processing_fee_pct, late_penalty_pct, grace_period_days, is_active
) VALUES
    ('PL-01',  'Personal Loan',       'REDUCING_BALANCE', 14.5000,  100000.0000,  5000000.0000, 12,  60, 1.5000, 2.0000, 5, 1),
    ('AF-01',  'Auto Finance',        'REDUCING_BALANCE', 13.7500,  500000.0000, 15000000.0000, 12,  84, 1.2500, 2.0000, 5, 1),
    ('SME-01', 'SME Working Capital', 'REDUCING_BALANCE', 16.2500, 1000000.0000, 30000000.0000, 12,  60, 2.0000, 2.5000, 7, 1),
    ('HL-01',  'Housing Loan',        'REDUCING_BALANCE', 12.2500, 2000000.0000, 50000000.0000, 60, 240, 1.0000, 1.5000, 7, 1),
    ('ED-01',  'Education Loan',      'FLAT_RATE',         9.5000,  250000.0000,  6000000.0000, 12,  72, 0.7500, 1.5000, 5, 1);
