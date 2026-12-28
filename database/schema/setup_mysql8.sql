-- ============================================================================
-- LoanSphere — Standalone MySQL 8.0+ Database Setup Script
-- Run directly in MySQL Workbench / DBeaver / MySQL CLI.
-- Strictly 8 normalized tables (exact mirror of Flyway V1__init_schema.sql).
-- ============================================================================

CREATE DATABASE IF NOT EXISTS loansphere
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE loansphere;

SOURCE ../../backend/src/main/resources/db/migration/V1__init_schema.sql;
SOURCE ../../backend/src/main/resources/db/migration/V2__seed_synthetic_data.sql;
