# LoanSphere — Loan Management & Financial Analysis System

A banking-style full-stack portfolio application designed for **Banking IT & FinTech** workflows: customer onboarding & KYC, loan origination, Maker-Checker approvals, exact amortization scheduling, waterfall repayment allocation, append-only ledger reversals, and financial analytics.

> **Current Status:** Frontend UI **Steps 1–5 complete** (running on realistic in-memory mock data). Step 6 (Analytics, Reports & User Management), Spring Boot 3 REST API, MySQL 8/Flyway schema, and Power BI dashboards are planned next.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, JavaScript, Tailwind CSS v4, Recharts, React Router v7, Lucide Icons |
| **Backend (Planned)** | Java 17+, Spring Boot 3, Spring Data JPA, Spring Security (JWT + HttpOnly Refresh), REST APIs, Flyway |
| **Database (Planned)** | MySQL 8 |
| **Analytics (Planned)** | Recharts (live operational dashboards) + Power BI (executive BI views) |
| **Tooling** | VS Code, Git & GitHub |

---

## Key FinTech & Banking Features Built (Frontend Steps 1–5)

- **Executive Admin Dashboard (`/`):** KPI cards (Total Customers, Active Loans, Loan Amount, Pending Applications, Total Repayments, Outstanding Balance), monthly trend chart (`6M`/`12M`), loan status donut chart, pending approvals queue, and recent repayments feed.
- **Authentication & Profile (`/login`, `/settings/profile`):** Institutional split-screen login with one-click demo role switcher (Admin, Credit Manager, Loan Officer, Cashier), plus tabbed profile settings (personal info, password strength meter, active sessions, notifications, currency/date preferences).
- **Customer & KYC Management (`/customers`, `/customers/:id`):** Borrower directory with NIC/BR masking toggle, duplicate NIC validation, masked CSV export, onboarding modal, credit score gauge (`300–850`), affordability metrics (DTI/Surplus), and KYC review workflow.
- **Loan Origination (`/applications`):** Product catalog (`REDUCING_BALANCE` & `FLAT_RATE`), draft submission, and New Loan Application modal with live **EMI, processing fee, total interest, projected DTI %, and risk band** calculator.
- **Maker-Checker Approvals (`/approvals`):** Underwriter split-screen queue enforcing **Segregation of Duties** (originator cannot approve/reject their own application), mandatory underwriting remarks, and decision audit timeline.
- **Active Loans & Schedules (`/loans`):** One-click disbursement of approved applications, DPD aging badges (`Current`, `1–30`, `31–60`, `60+`), and exact **amortization schedule** with final-installment reconciliation.
- **Repayments & Ledger (`/repayments`):** Append-only receipts ledger with **idempotency key** guard, live **waterfall allocation preview** (`Penalty → Interest → Principal`), printable payment advice receipt, and Maker-Checker compensating reversals.

---

## Project Structure

```text
LoanSphere/
├── frontend/
│   ├── src/
│   │   ├── app/              # AuthProvider session context
│   │   ├── components/       # Reusable UI, data-display, feedback, layout kit
│   │   ├── features/         # auth, dashboard, customers, applications, approvals, loans, repayments, settings
│   │   ├── layouts/          # AppShell, Sidebar, Topbar, AuthLayout
│   │   ├── lib/              # formatters, navigation, loanMath calculators, utils
│   │   ├── mocks/            # Realistic banking datasets
│   │   ├── routes/           # React Router configuration
│   │   └── styles/           # Tailwind v4 @theme navy/white/slate tokens
│   ├── package.json
│   └── vite.config.js        # Configured on port 3000
├── .gitignore
└── README.md
```

---

## Run the Frontend Locally

```powershell
cd frontend
npm install
npm run dev
```

Open **`http://localhost:3000/`** in your browser.

### Quality Checks

```powershell
cd frontend
npm run lint
npm run build
```

---

## Roadmap

- [x] **Step 1:** Design system, reusable components, responsive shell & Admin Dashboard
- [x] **Step 2:** Login page & Profile Settings
- [x] **Step 3:** Customer Management & Customer Details (KYC)
- [x] **Step 4:** Loan Applications (EMI/DTI engine) & Maker-Checker Approvals
- [x] **Step 5:** Active Loans (amortization schedules) & Repayments (waterfall ledger & reversals)
- [ ] **Step 6:** Financial Analytics, Reports & User Management UI
- [ ] **Backend:** Spring Boot 3 REST API, Spring Security JWT, MySQL 8 + Flyway migrations
- [ ] **BI Layer:** Masked MySQL analytical views & Power BI dashboard
