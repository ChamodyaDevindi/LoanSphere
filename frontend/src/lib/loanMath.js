/**
 * Pure client-side lending preview calculators.
 * Final authoritative calculations use BigDecimal on the Spring Boot backend.
 */
export function calculateEmi({
  principal,
  annualRatePercent,
  tenureMonths,
  interestMethod = 'REDUCING_BALANCE',
}) {
  const p = Number(principal) || 0;
  const n = Math.max(1, Math.round(Number(tenureMonths) || 1));
  const annualRate = Number(annualRatePercent) || 0;

  if (p <= 0) {
    return { emi: 0, totalInterest: 0, totalPayable: 0 };
  }

  if (interestMethod === 'FLAT_RATE') {
    const totalInterest = p * (annualRate / 100) * (n / 12);
    const totalPayable = p + totalInterest;
    return {
      emi: totalPayable / n,
      totalInterest,
      totalPayable,
    };
  }

  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) {
    return { emi: p / n, totalInterest: 0, totalPayable: p };
  }

  const factor = Math.pow(1 + monthlyRate, n);
  const emi = (p * monthlyRate * factor) / (factor - 1);
  const totalPayable = emi * n;
  const totalInterest = totalPayable - p;

  return { emi, totalInterest, totalPayable };
}

export function calculateDti({ existingMonthlyDebt, proposedEmi, monthlyIncome }) {
  const income = Number(monthlyIncome) || 0;
  if (income <= 0) return 100;
  return (((Number(existingMonthlyDebt) || 0) + (Number(proposedEmi) || 0)) / income) * 100;
}

export function classifyRiskBand({ dtiRatio, creditScore = 680 }) {
  const dti = Number(dtiRatio) || 0;
  const score = Number(creditScore) || 0;

  if (dti >= 45 || score < 600) return 'HIGH';
  if (dti >= 35 || score < 700) return 'MEDIUM';
  return 'LOW';
}

export function calculateProcessingFee({ principal, feePercent }) {
  return (Number(principal) || 0) * ((Number(feePercent) || 0) / 100);
}

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function addMonths(isoDate, monthsToAdd) {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  const day = date.getDate();
  date.setMonth(date.getMonth() + monthsToAdd);
  if (date.getDate() !== day) date.setDate(0);
  return date.toISOString().slice(0, 10);
}

/**
 * Generates an exact amortization schedule where SUM(principalDue) === principal
 * via final-installment reconciliation (matching core banking rounding rules).
 */
export function generateAmortizationSchedule({
  principal,
  annualRatePercent,
  tenureMonths,
  interestMethod = 'REDUCING_BALANCE',
  startDate = '2026-01-05',
  paidInstallments = 0,
  partialPaid = null,
  overduePenalties = {},
}) {
  const p = round2(principal);
  const n = Math.max(1, Math.round(Number(tenureMonths) || 1));
  const rate = Number(annualRatePercent) || 0;
  const monthlyRate = rate / 12 / 100;
  const { emi } = calculateEmi({
    principal: p,
    annualRatePercent: rate,
    tenureMonths: n,
    interestMethod,
  });

  const roundedEmi = round2(emi);
  const flatMonthlyInterest =
    interestMethod === 'FLAT_RATE' ? round2((p * (rate / 100) * (n / 12)) / n) : 0;

  let openingBalance = p;
  const rows = [];

  for (let i = 1; i <= n; i += 1) {
    const isLast = i === n;
    const dueDate = addMonths(startDate, i);
    const interestDue =
      interestMethod === 'FLAT_RATE'
        ? flatMonthlyInterest
        : round2(openingBalance * monthlyRate);

    let principalDue = isLast
      ? round2(openingBalance)
      : round2(Math.min(openingBalance, roundedEmi - interestDue));

    if (principalDue < 0) principalDue = 0;
    const closingBalance = round2(Math.max(0, openingBalance - principalDue));
    const penaltyDue = round2(overduePenalties[i] ?? 0);

    let penaltyPaid = 0;
    let interestPaid = 0;
    let principalPaid = 0;
    let status = 'UPCOMING';

    if (i <= paidInstallments) {
      penaltyPaid = penaltyDue;
      interestPaid = interestDue;
      principalPaid = principalDue;
      status = 'PAID';
    } else if (partialPaid && partialPaid.installmentNo === i) {
      penaltyPaid = round2(Math.min(penaltyDue, partialPaid.penaltyPaid ?? 0));
      interestPaid = round2(Math.min(interestDue, partialPaid.interestPaid ?? 0));
      principalPaid = round2(Math.min(principalDue, partialPaid.principalPaid ?? 0));
      status = penaltyDue > 0 ? 'OVERDUE' : 'PARTIAL';
    } else if (penaltyDue > 0) {
      status = 'OVERDUE';
    } else if (dueDate < '2026-12-26') {
      status = 'OVERDUE';
    } else if (i === paidInstallments + 1) {
      status = 'DUE';
    }

    rows.push({
      installmentNo: i,
      dueDate,
      openingBalance,
      principalDue,
      interestDue,
      penaltyDue,
      principalPaid,
      interestPaid,
      penaltyPaid,
      closingBalance,
      status,
    });

    openingBalance = closingBalance;
  }

  return rows;
}

/**
 * Computes banking waterfall repayment allocation:
 * Priority: Penalty -> Accrued Interest -> Principal across earliest unpaid installments.
 */
export function previewWaterfallAllocation({ amount, schedules = [] }) {
  let remaining = round2(Math.max(0, Number(amount) || 0));
  const allocations = [];

  for (const row of schedules) {
    if (remaining <= 0) break;
    if (row.status === 'PAID') continue;

    const penOwed = round2(Math.max(0, row.penaltyDue - row.penaltyPaid));
    const intOwed = round2(Math.max(0, row.interestDue - row.interestPaid));
    const priOwed = round2(Math.max(0, row.principalDue - row.principalPaid));

    if (penOwed + intOwed + priOwed <= 0) continue;

    const allocatedPenalty = round2(Math.min(remaining, penOwed));
    remaining = round2(remaining - allocatedPenalty);

    const allocatedInterest = round2(Math.min(remaining, intOwed));
    remaining = round2(remaining - allocatedInterest);

    const allocatedPrincipal = round2(Math.min(remaining, priOwed));
    remaining = round2(remaining - allocatedPrincipal);

    const totalForInstallment = round2(allocatedPenalty + allocatedInterest + allocatedPrincipal);
    if (totalForInstallment > 0) {
      const fullySettled =
        allocatedPenalty === penOwed &&
        allocatedInterest === intOwed &&
        allocatedPrincipal === priOwed;
      allocations.push({
        installmentNo: row.installmentNo,
        dueDate: row.dueDate,
        allocatedPenalty,
        allocatedInterest,
        allocatedPrincipal,
        totalAllocated: totalForInstallment,
        resultingStatus: fullySettled ? 'PAID' : 'PARTIAL',
      });
    }
  }

  const totalPenalty = round2(allocations.reduce((s, a) => s + a.allocatedPenalty, 0));
  const totalInterest = round2(allocations.reduce((s, a) => s + a.allocatedInterest, 0));
  const totalPrincipal = round2(allocations.reduce((s, a) => s + a.allocatedPrincipal, 0));

  return {
    allocations,
    totalPenalty,
    totalInterest,
    totalPrincipal,
    totalApplied: round2(totalPenalty + totalInterest + totalPrincipal),
    unappliedSurplus: remaining,
  };
}


