import { useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Laptop,
  Lock,
  Monitor,
  Palette,
  Save,
  Shield,
  Smartphone,
  User,
} from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { INITIAL_ACTIVE_SESSIONS } from '../../mocks/authData';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody, CardFooter, CardHeader } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { Switch } from '../../components/ui/Switch';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { cn } from '../../lib/utils';

const TABS = [
  { id: 'profile', label: 'Personal Info', icon: User },
  { id: 'security', label: 'Security & Password', icon: Lock },
  { id: 'sessions', label: 'Active Sessions', icon: Monitor },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'preferences', label: 'Display Preferences', icon: Palette },
];

const CURRENCY_OPTIONS = [
  { value: 'LKR', label: 'LKR — Sri Lankan Rupee' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
];

const DATE_FORMAT_OPTIONS = [
  { value: 'DD MMM YYYY', label: '24 Dec 2026 (DD MMM YYYY)' },
  { value: 'YYYY-MM-DD', label: '2026-12-24 (ISO YYYY-MM-DD)' },
  { value: 'DD/MM/YYYY', label: '24/12/2026 (DD/MM/YYYY)' },
];

function getPasswordStrength(value) {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value)) score += 1;
  if (/[0-9]/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  if (!value) return { score: 0, label: 'Enter a password', barClass: 'bg-slate-200', textClass: 'text-ink-muted' };
  if (score <= 1) return { score, label: 'Weak', barClass: 'bg-status-danger', textClass: 'text-status-danger' };
  if (score === 2) return { score, label: 'Fair', barClass: 'bg-status-warning', textClass: 'text-status-warning' };
  if (score === 3) return { score, label: 'Good', barClass: 'bg-navy-600', textClass: 'text-navy-700' };
  return { score, label: 'Strong', barClass: 'bg-status-success', textClass: 'text-status-success' };
}

function SessionIcon({ device }) {
  if (device.toLowerCase().includes('ipad') || device.toLowerCase().includes('phone')) {
    return <Smartphone className="w-4 h-4 text-navy-700" />;
  }
  return <Laptop className="w-4 h-4 text-navy-700" />;
}

export function ProfileSettingsPage() {
  const { user, preferences, updateProfile, updatePreferences } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [toast, setToast] = useState('');

  // Personal Info form state
  const [firstName, setFirstName] = useState(user.firstName ?? '');
  const [lastName, setLastName] = useState(user.lastName ?? '');
  const [email, setEmail] = useState(user.email ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');

  // Security password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Active sessions state
  const [sessions, setSessions] = useState(INITIAL_ACTIVE_SESSIONS);

  const strength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);

  const showSavedMessage = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const handleSaveProfile = (event) => {
    event.preventDefault();
    updateProfile({ firstName, lastName, email, phone });
    showSavedMessage('Profile details updated successfully.');
  };

  const handlePasswordChange = (event) => {
    event.preventDefault();
    setPasswordError('');

    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (strength.score < 3) {
      setPasswordError('Choose a stronger password (8+ chars, uppercase, number, and symbol).');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showSavedMessage('Password updated. All other sessions should re-authenticate.');
  };

  const handleRevokeSession = (sessionId) => {
    setSessions((prev) => prev.filter((item) => item.id !== sessionId));
    showSavedMessage('Session revoked successfully.');
  };

  const handleRevokeAllOthers = () => {
    setSessions((prev) => prev.filter((item) => item.current));
    showSavedMessage('All other active sessions have been signed out.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Admin', to: '/' },
          { label: 'Profile Settings' },
        ]}
        title="Profile Settings"
        subtitle="Manage your personal details, password security, sessions, and console preferences."
      />

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-status-success-bg border border-emerald-200 text-sm font-medium text-status-success"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Account Summary Banner */}
      <Card padding className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Avatar name={user.name} size="lg" className="w-14 h-14 text-base bg-navy-900" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-ink-primary truncate">{user.name}</h2>
              <StatusBadge status="VERIFIED" label={user.role} />
            </div>
            <p className="text-sm text-ink-secondary truncate mt-0.5">{user.email}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted mt-1.5 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" /> {user.branch}
              </span>
              <span>ID: {user.employeeId}</span>
              <span>Last login: {user.lastLogin}</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Responsive Tab Strip */}
      <div className="border-b border-border-default overflow-x-auto scrollbar-thin">
        <nav className="flex gap-1 min-w-max" aria-label="Settings sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer',
                  isActive
                    ? 'border-navy-900 text-navy-900'
                    : 'border-transparent text-ink-muted hover:text-ink-primary hover:border-border-strong'
                )}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile}>
          <Card>
            <CardHeader
              title="Personal Information"
              subtitle="Keep your staff contact details accurate for approval notifications and audit trails."
            />
            <CardBody className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
              <Input
                label="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
              <Input
                label="Work Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                label="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <Input
                label="Assigned Branch"
                value={user.branch}
                disabled
                hint="Managed by System Administrator"
              />
              <Input
                label="Department / Employee ID"
                value={`${user.department} (${user.employeeId})`}
                disabled
              />
            </CardBody>
            <CardFooter className="flex justify-end gap-2">
              <Button type="submit" variant="primary" iconLeft={Save}>
                Save Changes
              </Button>
            </CardFooter>
          </Card>
        </form>
      )}

      {activeTab === 'security' && (
        <form onSubmit={handlePasswordChange}>
          <Card>
            <CardHeader
              title="Security & Password"
              subtitle="Passwords are hashed with BCrypt (cost 12) and rotated in line with banking policy."
              action={
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-700 hover:underline cursor-pointer"
                >
                  {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showPasswords ? 'Hide passwords' : 'Show passwords'}
                </button>
              }
            />
            <CardBody className="space-y-4 max-w-xl">
              {passwordError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-lg bg-status-danger-bg border border-red-200 text-xs font-medium text-status-danger"
                >
                  {passwordError}
                </div>
              )}

              <Input
                label="Current Password"
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />

              <div className="space-y-2">
                <Input
                  label="New Password"
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <div className="space-y-1">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((segment) => (
                      <div
                        key={segment}
                        className={cn(
                          'h-1.5 rounded-full transition-colors',
                          segment <= strength.score ? strength.barClass : 'bg-slate-200'
                        )}
                      />
                    ))}
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-ink-muted">Use 8+ chars, uppercase, number &amp; symbol</span>
                    <span className={cn('font-semibold', strength.textClass)}>{strength.label}</span>
                  </div>
                </div>
              </div>

              <Input
                label="Confirm New Password"
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                error={
                  confirmPassword && confirmPassword !== newPassword
                    ? 'Passwords do not match'
                    : undefined
                }
              />

              <div className="pt-2 flex items-start gap-2.5 text-xs text-ink-secondary bg-surface-subtle border border-border-default rounded-lg p-3">
                <Shield className="w-4 h-4 text-navy-700 shrink-0 mt-0.5" />
                <span>
                  Two-factor authentication (TOTP) can be enabled once the Spring Security identity
                  module is connected in backend Phase 1.
                </span>
              </div>
            </CardBody>
            <CardFooter className="flex justify-end">
              <Button type="submit" variant="primary" iconLeft={Lock}>
                Update Password
              </Button>
            </CardFooter>
          </Card>
        </form>
      )}

      {activeTab === 'sessions' && (
        <Card>
          <CardHeader
            title="Active Sessions"
            subtitle="Devices currently holding a valid refresh token for your account."
            action={
              sessions.length > 1 && (
                <Button variant="outline" size="sm" onClick={handleRevokeAllOthers}>
                  Revoke All Others
                </Button>
              )
            }
          />
          <ul className="divide-y divide-border-default">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-navy-50 flex items-center justify-center shrink-0">
                    <SessionIcon device={session.device} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ink-primary">{session.device}</span>
                      {session.current && <StatusBadge status="ACTIVE" label="This Device" />}
                    </div>
                    <div className="text-xs text-ink-muted tabular-nums mt-0.5">
                      {session.location} &bull; IP {session.ipAddress} &bull; {session.lastActive}
                    </div>
                  </div>
                </div>

                {!session.current && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRevokeSession(session.id)}
                  >
                    Revoke
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {activeTab === 'notifications' && (
        <Card>
          <CardHeader
            title="Notification Preferences"
            subtitle="Choose which operational and risk events trigger console alerts."
          />
          <CardBody className="divide-y divide-border-default py-1">
            <Switch
              label="High-value loan approvals"
              description="Notify when an application above LKR 5M enters the Maker-Checker queue."
              checked={preferences.notifications.highValueApprovals}
              onChange={(val) => {
                updatePreferences({ notifications: { highValueApprovals: val } });
                showSavedMessage('Notification preference saved.');
              }}
            />
            <Switch
              label="Daily EOD batch summary"
              description="Receive confirmation when DPD aging and late penalty accrual completes."
              checked={preferences.notifications.eodBatchSummary}
              onChange={(val) => {
                updatePreferences({ notifications: { eodBatchSummary: val } });
                showSavedMessage('Notification preference saved.');
              }}
            />
            <Switch
              label="Delinquency & PAR 30+ alerts"
              description="Alert when any active loan crosses 30 days past due."
              checked={preferences.notifications.delinquencyAlerts}
              onChange={(val) => {
                updatePreferences({ notifications: { delinquencyAlerts: val } });
                showSavedMessage('Notification preference saved.');
              }}
            />
            <Switch
              label="Repayment reversals"
              description="Mandatory compliance notification whenever a posted receipt is reversed."
              checked={preferences.notifications.repaymentReversals}
              onChange={(val) => {
                updatePreferences({ notifications: { repaymentReversals: val } });
                showSavedMessage('Notification preference saved.');
              }}
            />
            <Switch
              label="New sign-in alerts"
              description="Notify when your account authenticates from an unrecognized workstation."
              checked={preferences.notifications.securitySignIn}
              onChange={(val) => {
                updatePreferences({ notifications: { securitySignIn: val } });
                showSavedMessage('Notification preference saved.');
              }}
            />
          </CardBody>
        </Card>
      )}

      {activeTab === 'preferences' && (
        <Card>
          <CardHeader
            title="Display Preferences"
            subtitle="Configure regional formatting used across tables, statements, and KPI cards."
          />
          <CardBody className="space-y-5 max-w-xl">
            <Select
              label="Display Currency"
              value={preferences.currency}
              options={CURRENCY_OPTIONS}
              onChange={(e) => {
                updatePreferences({ currency: e.target.value });
                updateProfile({ currency: e.target.value });
                showSavedMessage(`Display currency updated to ${e.target.value}.`);
              }}
            />

            <Select
              label="Date Format"
              value={preferences.dateFormat}
              options={DATE_FORMAT_OPTIONS}
              onChange={(e) => {
                updatePreferences({ dateFormat: e.target.value });
                showSavedMessage('Date format preference saved.');
              }}
            />

            <div className="border-t border-border-default pt-1">
              <Switch
                label="Compact KPI formatting"
                description="Display large dashboard totals as abbreviated values (e.g., LKR 486.50M instead of LKR 486,500,000)."
                checked={preferences.compactNumbers}
                onChange={(val) => {
                  updatePreferences({ compactNumbers: val });
                  showSavedMessage('Number formatting preference saved.');
                }}
              />
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
