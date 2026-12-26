import { createContext, useContext, useMemo, useState } from 'react';
import {
  calculateEmi,
  generateAmortizationSchedule,
  previewWaterfallAllocation,
} from '../../lib/loanMath';
import { LOANS_SEED, REPAYMENTS_SEED } from '../../mocks/servicingData';

const LoansContext = createContext(null);

function round2(v) {
  return Math.round((Number(v) + Number.EPSILON) * 100) / 100;
}

function recomputeLoanTotals(loan, schedules) {
  const outstandingPrincipal = round2(
    schedules.reduce((s, r) => s + Math.max(0, r.principalDue - r.principalPaid), 0)
  );
  const outstandingInterest = round2(
    schedules.reduce((s, r) => s + Math.max(0, r.interestDue - r.interestPaid), 0)
  );
  const outstandingPenalty = round2(
    schedules.reduce((s, r) => s + Math.max(0, r.penaltyDue - r.penaltyPaid), 0)
  );
  const totalOutstanding = round2(outstandingPrincipal + outstandingInterest + outstandingPenalty);
  const nextUnpaid = schedules.find((r) => r.status !== 'PAID') ?? null;
  const hasOverdue = schedules.some((r) => r.status === 'OVERDUE');

  let status = loan.status;
  let daysPastDue = loan.daysPastDue;
  if (totalOutstanding <= 0) {
    status = 'CLOSED';
    daysPastDue = 0;
  } else if (!hasOverdue) {
    status = 'ACTIVE';
    daysPastDue = 0;
  }

  return {
    ...loan,
    schedules,
    outstandingPrincipal,
    outstandingInterest,
    outstandingPenalty,
    totalOutstanding,
    nextDueDate: nextUnpaid?.dueDate ?? null,
    paidCount: schedules.filter((r) => r.status === 'PAID').length,
    status,
    daysPastDue,
  };
}

export function LoansProvider({ children }) {
  const [loans, setLoans] = useState(LOANS_SEED);
  const [repayments, setRepayments] = useState(REPAYMENTS_SEED);

  const disbursedAppIds = useMemo(
    () => new Set(loans.map((loan) => loan.applicationId)),
    [loans]
  );

  const disburseApplication = (application, _actor) => {
    if (!application) throw new Error('Application is required for disbursement.');
    if (application.status !== 'APPROVED') {
      throw new Error('Only APPROVED applications can be disbursed.');
    }
    if (disbursedAppIds.has(application.id)) {
      throw new Error(`Application ${application.id} has already been disbursed.`);
    }

    const nextSeq = 1205 + loans.length;
    const loanNo = `LN-00${nextSeq}`;
    const today = new Date().toISOString().slice(0, 10);

    const { emi } = calculateEmi({
      principal: application.requestedAmount,
      annualRatePercent: application.annualRate,
      tenureMonths: application.tenureMonths,
      interestMethod: application.interestMethod,
    });

    const schedules = generateAmortizationSchedule({
      principal: application.requestedAmount,
      annualRatePercent: application.annualRate,
      tenureMonths: application.tenureMonths,
      interestMethod: application.interestMethod,
      startDate: today,
      paidInstallments: 0,
    });

    const newLoan = recomputeLoanTotals(
      {
        id: loanNo,
        loanNo,
        applicationId: application.id,
        customerId: application.customerId,
        customerName: application.customerName,
        customerNo: application.customerNo,
        productCode: application.productCode,
        productName: application.productName,
        interestMethod: application.interestMethod,
        annualRate: application.annualRate,
        principal: application.requestedAmount,
        tenureMonths: application.tenureMonths,
        emiAmount: round2(emi),
        disbursedDate: today,
        branch: application.branch,
        daysPastDue: 0,
        status: 'ACTIVE',
      },
      schedules
    );

    setLoans((prev) => [newLoan, ...prev]);
    return newLoan;
  };

  const postRepayment = ({
    loanNo,
    amount,
    paymentMethod,
    referenceNo,
    idempotencyKey,
    paymentDate,
    remarks,
    recordedBy,
  }) => {
    const cleanKey = idempotencyKey?.trim();
    if (!cleanKey) {
      throw new Error('An idempotency key is required to prevent duplicate posting.');
    }
    const existing = repayments.find((r) => r.idempotencyKey === cleanKey);
    if (existing) {
      throw new Error(`Duplicate request blocked: idempotency key "${cleanKey}" already posted (${existing.receiptNo}).`);
    }

    const loan = loans.find((l) => l.loanNo === loanNo);
    if (!loan) throw new Error('Loan account not found.');
    if (loan.status === 'CLOSED') throw new Error('This loan is already closed.');

    const paymentAmount = round2(Number(amount));
    if (paymentAmount <= 0) throw new Error('Payment amount must be greater than zero.');

    const waterfall = previewWaterfallAllocation({
      amount: paymentAmount,
      schedules: loan.schedules,
    });

    if (waterfall.totalApplied <= 0) {
      throw new Error('No outstanding installment balance remains on this loan.');
    }

    const allocByInst = new Map(waterfall.allocations.map((a) => [a.installmentNo, a]));
    const updatedSchedules = loan.schedules.map((row) => {
      const alloc = allocByInst.get(row.installmentNo);
      if (!alloc) return row;
      const penaltyPaid = round2(row.penaltyPaid + alloc.allocatedPenalty);
      const interestPaid = round2(row.interestPaid + alloc.allocatedInterest);
      const principalPaid = round2(row.principalPaid + alloc.allocatedPrincipal);
      const fullyPaid =
        penaltyPaid >= row.penaltyDue &&
        interestPaid >= row.interestDue &&
        principalPaid >= row.principalDue;
      return {
        ...row,
        penaltyPaid,
        interestPaid,
        principalPaid,
        status: fullyPaid ? 'PAID' : 'PARTIAL',
      };
    });

    setLoans((prev) =>
      prev.map((item) => (item.loanNo === loanNo ? recomputeLoanTotals(item, updatedSchedules) : item))
    );

    const receiptNo = `RCP-${88422 + repayments.length}`;
    const receipt = {
      receiptNo,
      idempotencyKey: cleanKey,
      loanNo: loan.loanNo,
      customerId: loan.customerId,
      customerName: loan.customerName,
      paymentDate: paymentDate || new Date().toISOString().slice(0, 10),
      paymentMethod,
      referenceNo: referenceNo?.trim() || `REF-${Date.now().toString().slice(-6)}`,
      amount: waterfall.totalApplied,
      allocatedPenalty: waterfall.totalPenalty,
      allocatedInterest: waterfall.totalInterest,
      allocatedPrincipal: waterfall.totalPrincipal,
      unappliedSurplus: waterfall.unappliedSurplus,
      allocations: waterfall.allocations,
      status: 'POSTED',
      recordedBy: {
        name: recordedBy.name,
        email: recordedBy.email,
        role: recordedBy.role,
      },
      remarks: remarks?.trim() || 'Repayment posted via collections console.',
      reversalOf: null,
    };

    setRepayments((prev) => [receipt, ...prev]);
    return receipt;
  };

  const reverseRepayment = (receiptNo, { reason, reversedBy }) => {
    const original = repayments.find((r) => r.receiptNo === receiptNo);
    if (!original) throw new Error('Receipt not found.');
    if (original.status !== 'POSTED') {
      throw new Error('Only POSTED receipts can be reversed.');
    }
    if (original.recordedBy.email.toLowerCase() === reversedBy.email.toLowerCase()) {
      throw new Error(
        'Segregation of Duties violation: You cannot reverse a payment you posted.'
      );
    }
    if (!reason?.trim()) {
      throw new Error('A reversal reason is mandatory for the audit trail.');
    }

    const loan = loans.find((l) => l.loanNo === original.loanNo);
    if (loan && original.allocations.length > 0) {
      const allocByInst = new Map(original.allocations.map((a) => [a.installmentNo, a]));
      const restoredSchedules = loan.schedules.map((row) => {
        const alloc = allocByInst.get(row.installmentNo);
        if (!alloc) return row;
        const penaltyPaid = round2(Math.max(0, row.penaltyPaid - alloc.allocatedPenalty));
        const interestPaid = round2(Math.max(0, row.interestPaid - alloc.allocatedInterest));
        const principalPaid = round2(Math.max(0, row.principalPaid - alloc.allocatedPrincipal));
        const anyPaid = penaltyPaid + interestPaid + principalPaid > 0;
        return {
          ...row,
          penaltyPaid,
          interestPaid,
          principalPaid,
          status: row.penaltyDue > 0 ? 'OVERDUE' : anyPaid ? 'PARTIAL' : 'DUE',
        };
      });

      setLoans((prev) =>
        prev.map((item) =>
          item.loanNo === loan.loanNo ? recomputeLoanTotals(item, restoredSchedules) : item
        )
      );
    }

    const reversalReceipt = {
      receiptNo: `REV-${original.receiptNo.replace(/^RCP-/, '')}`,
      idempotencyKey: `idem-rev-${original.receiptNo}-${Date.now()}`,
      loanNo: original.loanNo,
      customerId: original.customerId,
      customerName: original.customerName,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: original.paymentMethod,
      referenceNo: `${original.referenceNo}-REV`,
      amount: -original.amount,
      allocatedPenalty: -original.allocatedPenalty,
      allocatedInterest: -original.allocatedInterest,
      allocatedPrincipal: -original.allocatedPrincipal,
      unappliedSurplus: 0,
      allocations: [],
      status: 'REVERSAL',
      recordedBy: {
        name: reversedBy.name,
        email: reversedBy.email,
        role: reversedBy.role,
      },
      remarks: reason.trim(),
      reversalOf: original.receiptNo,
    };

    setRepayments((prev) => [
      reversalReceipt,
      ...prev.map((r) => (r.receiptNo === receiptNo ? { ...r, status: 'REVERSED' } : r)),
    ]);

    return reversalReceipt;
  };

  return (
    <LoansContext.Provider
      value={{
        loans,
        repayments,
        disbursedAppIds,
        disburseApplication,
        postRepayment,
        reverseRepayment,
      }}
    >
      {children}
    </LoansContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLoans() {
  const ctx = useContext(LoansContext);
  if (!ctx) {
    throw new Error('useLoans must be used inside a LoansProvider');
  }
  return ctx;
}
