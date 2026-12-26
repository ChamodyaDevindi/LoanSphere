import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { DEMO_ACCOUNTS } from '../../mocks/authData';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, loginAsDemo } = useAuth();

  const [email, setEmail] = useState('kasun.perera@loansphere.lk');
  const [password, setPassword] = useState('Demo@2026!');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoadingId, setDemoLoadingId] = useState(null);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await login({ email, password, rememberMe });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (account) => {
    setError('');
    setDemoLoadingId(account.id);
    try {
      await loginAsDemo(account);
      navigate('/', { replace: true });
    } finally {
      setDemoLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mobile / Tablet Brand Mark */}
      <div className="flex lg:hidden items-center gap-3 justify-center">
        <div className="w-10 h-10 rounded-lg bg-navy-900 flex items-center justify-center text-white font-bold text-sm">
          LS
        </div>
        <div>
          <div className="text-lg font-semibold text-ink-primary leading-tight tracking-tight">
            LoanSphere
          </div>
          <div className="text-xs text-ink-muted">Banking Administration Console</div>
        </div>
      </div>

      {/* Main Sign-In Card */}
      <Card className="p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-ink-primary">
            Sign in to LoanSphere
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Enter your banking staff credentials to access the console.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 px-3.5 py-3 rounded-lg bg-status-danger-bg border border-red-200 text-xs text-status-danger font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Work Email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="name@loansphere.lk"
            iconLeft={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            iconLeft={Lock}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            iconRight={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="p-0.5 text-ink-muted hover:text-ink-primary cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
          />

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-border-strong accent-navy-900 cursor-pointer"
              />
              <span>Remember this workstation</span>
            </label>

            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="text-xs font-semibold text-navy-700 hover:text-navy-900 hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            className="w-full mt-2"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </Button>
        </form>

        {/* Demo Quick Access (Helpful for Portfolio Reviewers) */}
        <div className="mt-7 pt-6 border-t border-border-default">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-3">
            <UserCheck className="w-3.5 h-3.5 text-navy-700" />
            <span>Quick Demo Role Sign-In (Preview Mode)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((account) => {
              const isBusy = demoLoadingId === account.id;
              return (
                <button
                  key={account.id}
                  type="button"
                  disabled={Boolean(demoLoadingId) || loading}
                  onClick={() => handleDemoLogin(account)}
                  className="text-left px-3 py-2.5 rounded-lg border border-border-default bg-surface-subtle hover:bg-navy-50 hover:border-navy-300 transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  <div className="text-xs font-semibold text-navy-900 truncate">
                    {isBusy ? 'Signing in...' : account.role}
                  </div>
                  <div className="text-[11px] text-ink-muted truncate mt-0.5">
                    {account.name} &bull; {account.branch}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-center gap-1.5 text-xs text-ink-muted text-center">
        <ShieldCheck className="w-4 h-4 text-navy-700 shrink-0" />
        <span>Preview UI &bull; Will connect to Spring Security JWT + HttpOnly refresh cookie</span>
      </div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password Reset Policy"
        subtitle="Banking IT security controls for staff accounts"
        size="sm"
        footer={
          <Button variant="primary" onClick={() => setForgotOpen(false)}>
            Understood
          </Button>
        }
      >
        <p className="text-sm text-ink-secondary leading-relaxed">
          For security compliance, staff password resets require administrator verification via the{' '}
          <strong className="text-ink-primary">User Management</strong> console or your branch IT
          helpdesk. Self-service token reset emails will be wired during the Spring Security backend
          phase.
        </p>
      </Modal>
    </div>
  );
}
