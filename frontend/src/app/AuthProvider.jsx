import { createContext, useContext, useState } from 'react';
import { DEMO_ACCOUNTS } from '../mocks/authData';

const AuthContext = createContext(null);

const DEFAULT_PREFERENCES = {
  currency: 'LKR',
  dateFormat: 'DD MMM YYYY',
  compactNumbers: true,
  notifications: {
    highValueApprovals: true,
    eodBatchSummary: true,
    delinquencyAlerts: true,
    repaymentReversals: true,
    securitySignIn: true,
  },
};

export function AuthProvider({ children }) {
  // Default signed-in admin for instant dashboard preview until backend JWT auth is wired
  const [user, setUser] = useState(DEMO_ACCOUNTS[0]);
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);

  const login = async ({ email, password, rememberMe = false }) => {
    await new Promise((resolve) => setTimeout(resolve, 450));

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      throw new Error('Please enter both your email address and password.');
    }

    const matched =
      DEMO_ACCOUNTS.find((acct) => acct.email.toLowerCase() === trimmedEmail) ??
      DEMO_ACCOUNTS[0];

    const sessionUser = { ...matched, rememberMe };
    setUser(sessionUser);
    return sessionUser;
  };

  const loginAsDemo = async (account) => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    setUser({ ...account, rememberMe: false });
    return account;
  };

  const logout = () => {
    setUser(null);
  };

  const updateProfile = (updates) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...updates };
      if (updates.firstName !== undefined || updates.lastName !== undefined) {
        next.name = `${next.firstName ?? ''} ${next.lastName ?? ''}`.trim();
      }
      return next;
    });
  };

  const updatePreferences = (updates) => {
    setPreferences((prev) => ({
      ...prev,
      ...updates,
      notifications: updates.notifications
        ? { ...prev.notifications, ...updates.notifications }
        : prev.notifications,
    }));
  };

  const activeUser = user ?? DEMO_ACCOUNTS[0];

  return (
    <AuthContext.Provider
      value={{
        user: activeUser,
        isAuthenticated: Boolean(user),
        preferences,
        login,
        loginAsDemo,
        logout,
        updateProfile,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
