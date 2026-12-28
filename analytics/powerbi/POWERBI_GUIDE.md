# LoanSphere — Power BI Analytics & DAX Guide

## 1. Included Fictional Datasets (`analytics/powerbi/data/`)

All datasets contain **100% fictional banking sample data** (zero real customer PII):

| CSV Dataset | Grain | Suggested Power BI Visual |
| :--- | :--- | :--- |
| `monthly_loan_applications.csv` | Month × Branch × Category | Clustered column + line chart (Volume vs. Avg DTI %) |
| `approved_rejected_loans.csv` | Month × Category | Stacked bar (Approved vs. Rejected) + Approval Rate % KPI |
| `total_outstanding_loans.csv` | Branch × Category × DPD Bucket | PAR Aging Bar Chart + Matrix Heatmap |
| `repayment_trends.csv` | Month | Combo chart (Scheduled vs. Net Collected + Efficiency %) |
| `loan_category_analysis.csv` | Product Category | Donut / Treemap (Portfolio Mix) + Risk vs. Yield Scatter |

## 2. Production MySQL Views (`analytics/powerbi/powerbi_views.sql`)

When MySQL 8 is running, execute `powerbi_views.sql` and connect Power BI Desktop via **Get Data → MySQL database** using a dedicated read-only user (`bi_readonly`) granted `SELECT` **only** on `vw_*` views.

## 3. Recommended DAX Measures

```dax
Total Outstanding =
SUM(total_outstanding_loans[total_outstanding_lkr])

PAR 30+ Balance =
CALCULATE(
    [Total Outstanding],
    total_outstanding_loans[dpd_bucket] IN { "31-60 DPD", "61-90 DPD", "90+ DPD (NPL)" }
)

PAR 30+ % =
DIVIDE([PAR 30+ Balance], [Total Outstanding], 0)

NPL Balance (90+) =
CALCULATE(
    [Total Outstanding],
    total_outstanding_loans[is_npl] = 1
)

NPL Ratio % =
DIVIDE([NPL Balance (90+)], [Total Outstanding], 0)

Approval Rate % =
DIVIDE(
    SUM(approved_rejected_loans[approved_count]),
    SUM(approved_rejected_loans[approved_count]) + SUM(approved_rejected_loans[rejected_count]),
    0
)

Collection Efficiency % =
DIVIDE(
    SUM(repayment_trends[net_collected_lkr]),
    SUM(repayment_trends[scheduled_due_lkr]),
    0
)
```

## 4. Import Quickstart (Power BI Desktop)
1. Open **Power BI Desktop → Get Data → Text/CSV**.
2. Load all 5 CSV files from `analytics/powerbi/data/`.
3. Verify `month` / `snapshot_date` types are set cleanly, and create a Calendar table linked on `month`.
4. Add the DAX measures above inside a `_Measures` table.
5. Style visuals using the LoanSphere palette: Navy `#0F2240`, Secondary Blue `#2B5B9E`, Soft Blue `#93B4E1`, Warning `#D97706`, Danger `#B91C1C`, Neutral Canvas `#F4F6F9`.
