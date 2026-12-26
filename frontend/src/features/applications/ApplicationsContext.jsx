import { createContext, useContext, useMemo, useState } from 'react';
import { APPLICATIONS_SEED } from '../../mocks/loansData';

const ApplicationsContext = createContext(null);

export function ApplicationsProvider({ children }) {
  const [applications, setApplications] = useState(APPLICATIONS_SEED);

  const pendingQueue = useMemo(
    () => applications.filter((a) => a.status === 'PENDING' || a.status === 'UNDER_REVIEW'),
    [applications]
  );

  const createApplication = (payload, maker) => {
    const nextNum = 413 + applications.length;
    const id = `APP-2026-0${nextNum}`;
    const today = new Date().toISOString().slice(0, 10);
    const status = payload.saveAsDraft ? 'DRAFT' : 'PENDING';

    const newApp = {
      id,
      customerId: payload.customerId,
      customerName: payload.customerName,
      customerNo: payload.customerNo,
      productCode: payload.productCode,
      productName: payload.productName,
      interestMethod: payload.interestMethod,
      annualRate: Number(payload.annualRate),
      requestedAmount: Number(payload.requestedAmount),
      tenureMonths: Number(payload.tenureMonths),
      calculatedEmi: Math.round(payload.calculatedEmi),
      dtiRatio: Number(payload.dtiRatio.toFixed(1)),
      monthlyIncome: Number(payload.monthlyIncome),
      existingMonthlyDebt: Number(payload.existingMonthlyDebt),
      creditScore: Number(payload.creditScore),
      riskBand: payload.riskBand,
      purpose: payload.purpose.trim(),
      branch: payload.branch,
      status,
      submittedDate: today,
      createdBy: {
        name: maker.name,
        email: maker.email,
        role: maker.role,
      },
      decisions: status === 'PENDING'
        ? [
            {
              id: `dec-${Date.now()}`,
              decision: 'SUBMITTED',
              by: maker.name,
              role: maker.role,
              date: new Date().toLocaleString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }),
              remarks: 'Application submitted for Maker-Checker underwriting review.',
            },
          ]
        : [],
    };

    setApplications((prev) => [newApp, ...prev]);
    return newApp;
  };

  const submitDraft = (applicationId, maker) => {
    setApplications((prev) =>
      prev.map((app) =>
        app.id === applicationId && app.status === 'DRAFT'
          ? {
              ...app,
              status: 'PENDING',
              decisions: [
                ...app.decisions,
                {
                  id: `dec-${Date.now()}`,
                  decision: 'SUBMITTED',
                  by: maker.name,
                  role: maker.role,
                  date: new Date().toLocaleString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                  remarks: 'Draft finalized and routed to Credit Approval queue.',
                },
              ],
            }
          : app
      )
    );
  };

  const decideApplication = (applicationId, { decision, approvedAmount, approvedRate, remarks, decidedBy }) => {
    const target = applications.find((a) => a.id === applicationId);
    if (!target) {
      throw new Error('Application not found.');
    }

    // Maker-Checker Segregation of Duties (server-side mirror)
    if (target.createdBy.email.toLowerCase() === decidedBy.email.toLowerCase()) {
      throw new Error(
        'Segregation of Duties violation: You cannot approve or reject an application you originated.'
      );
    }

    if (!remarks?.trim()) {
      throw new Error('Underwriting remarks are mandatory for every credit decision.');
    }

    const decisionRecord = {
      id: `dec-${Date.now()}`,
      decision,
      by: decidedBy.name,
      role: decidedBy.role,
      date: new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      remarks: remarks.trim(),
    };

    setApplications((prev) =>
      prev.map((app) =>
        app.id === applicationId
          ? {
              ...app,
              status: decision,
              requestedAmount: decision === 'APPROVED' && approvedAmount ? Number(approvedAmount) : app.requestedAmount,
              annualRate: decision === 'APPROVED' && approvedRate ? Number(approvedRate) : app.annualRate,
              decisions: [decisionRecord, ...app.decisions],
            }
          : app
      )
    );
  };

  return (
    <ApplicationsContext.Provider
      value={{
        applications,
        pendingQueue,
        pendingCount: pendingQueue.length,
        createApplication,
        submitDraft,
        decideApplication,
      }}
    >
      {children}
    </ApplicationsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApplications() {
  const ctx = useContext(ApplicationsContext);
  if (!ctx) {
    throw new Error('useApplications must be used inside an ApplicationsProvider');
  }
  return ctx;
}

