import { createContext, useContext, useState } from 'react';
import { CUSTOMERS_SEED } from '../../mocks/customersData';

const CustomersContext = createContext(null);

export function CustomersProvider({ children }) {
  const [customers, setCustomers] = useState(CUSTOMERS_SEED);

  const getCustomerById = (id) => customers.find((c) => c.id === id) ?? null;

  const addCustomer = (payload) => {
    const normalizedNic = payload.nationalId.trim().toUpperCase();
    const duplicate = customers.find(
      (c) => c.nationalId.trim().toUpperCase() === normalizedNic
    );
    if (duplicate) {
      throw new Error(`A customer with NIC/BR "${normalizedNic}" already exists (${duplicate.customerNo}).`);
    }

    const nextSeq = 10060 + customers.length;
    const newCustomer = {
      id: `cust-${nextSeq}`,
      customerNo: `CUST-${nextSeq}`,
      fullName: payload.fullName.trim(),
      nationalId: normalizedNic,
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      dateOfBirth: payload.dateOfBirth || '1992-01-01',
      address: payload.address?.trim() || 'Pending address verification',
      branch: payload.branch,
      employmentType: payload.employmentType,
      employer: payload.employer?.trim() || '—',
      monthlyIncome: Number(payload.monthlyIncome) || 0,
      existingMonthlyDebt: Number(payload.existingMonthlyDebt) || 0,
      creditScore: Number(payload.creditScore) || 680,
      kycStatus: 'PENDING',
      kycRemarks: 'Newly onboarded; KYC review pending.',
      joinedDate: new Date().toISOString().slice(0, 10),
      applications: [],
      loans: [],
      repayments: [],
      documents: [
        {
          id: `doc-${Date.now()}`,
          name: 'National Identity Card',
          type: 'Identity',
          uploadedAt: new Date().toISOString().slice(0, 10),
          status: 'PENDING',
        },
      ],
    };

    setCustomers((prev) => [newCustomer, ...prev]);
    return newCustomer;
  };

  const updateCustomer = (id, updates) => {
    setCustomers((prev) =>
      prev.map((customer) => (customer.id === id ? { ...customer, ...updates } : customer))
    );
  };

  const updateKycStatus = (id, kycStatus, kycRemarks) => {
    setCustomers((prev) =>
      prev.map((customer) =>
        customer.id === id
          ? {
              ...customer,
              kycStatus,
              kycRemarks: kycRemarks?.trim() || customer.kycRemarks,
            }
          : customer
      )
    );
  };

  return (
    <CustomersContext.Provider
      value={{
        customers,
        getCustomerById,
        addCustomer,
        updateCustomer,
        updateKycStatus,
      }}
    >
      {children}
    </CustomersContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCustomers() {
  const ctx = useContext(CustomersContext);
  if (!ctx) {
    throw new Error('useCustomers must be used inside a CustomersProvider');
  }
  return ctx;
}
