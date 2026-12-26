import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Search, Settings, User } from 'lucide-react';
import { useAuth } from '../app/AuthProvider';
import { RECENT_NOTIFICATIONS } from '../mocks/dashboardData';
import { Avatar } from '../components/ui/Avatar';
import { cn } from '../lib/utils';

const TONE_DOT = {
  warning: 'bg-status-warning',
  success: 'bg-status-success',
  danger: 'bg-status-danger',
};

export function Topbar({ onOpenMobileMenu }) {
  const navigate = useNavigate();
  const { user, preferences, logout } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const notifRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-border-default px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Hamburger + Global Search */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg border border-border-default text-ink-secondary hover:bg-surface-page cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="relative hidden sm:block w-full max-w-sm">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search loan no, customer, NIC..."
            className="w-full h-9 pl-9 pr-3 text-sm bg-surface-subtle border border-border-default rounded-lg text-ink-primary placeholder:text-ink-muted focus:outline-none focus:bg-white focus:border-navy-700 focus:ring-2 focus:ring-navy-700/15 transition-colors"
            aria-label="Global search"
          />
        </div>
      </div>

      {/* Right: Branch Chip, Notifications, Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-navy-100 text-navy-800 text-xs font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-navy-700" aria-hidden="true" />
          {user.branch} &bull; {preferences.currency}
        </span>

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setMenuOpen(false);
            }}
            className="relative p-2 rounded-lg text-ink-secondary hover:bg-surface-page hover:text-ink-primary transition-colors cursor-pointer"
            aria-label="Notifications"
            aria-expanded={notifOpen}
          >
            <Bell className="w-[18px] h-[18px]" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-status-danger ring-2 ring-white" />
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl border border-border-default shadow-lg overflow-hidden z-30">
              <div className="px-4 py-3 border-b border-border-default flex items-center justify-between">
                <span className="text-sm font-semibold text-ink-primary">Notifications</span>
                <span className="text-xs font-medium text-navy-700">3 unread</span>
              </div>
              <ul className="divide-y divide-border-default max-h-72 overflow-y-auto scrollbar-thin">
                {RECENT_NOTIFICATIONS.map((item) => (
                  <li key={item.id} className="px-4 py-3 hover:bg-surface-subtle transition-colors">
                    <div className="flex items-start gap-2.5">
                      <span
                        className={cn(
                          'w-2 h-2 rounded-full mt-1.5 shrink-0',
                          TONE_DOT[item.tone] ?? 'bg-navy-700'
                        )}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-ink-primary">{item.title}</div>
                        <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">
                          {item.description}
                        </p>
                        <div className="text-[11px] text-ink-muted mt-1">{item.time}</div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="h-6 w-px bg-border-default hidden sm:block" aria-hidden="true" />

        {/* Profile Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              setMenuOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 p-1 pr-2 rounded-lg hover:bg-surface-page transition-colors cursor-pointer"
            aria-expanded={menuOpen}
            aria-label="User account menu"
          >
            <Avatar name={user.name} size="sm" />
            <div className="hidden sm:block text-left leading-tight">
              <div className="text-xs font-semibold text-ink-primary">{user.name}</div>
              <div className="text-[11px] text-ink-muted">{user.role}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-ink-muted hidden sm:block" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-border-default shadow-lg py-1.5 z-30">
              <div className="px-4 py-2 border-b border-border-default mb-1">
                <div className="text-xs font-semibold text-ink-primary truncate">
                  {user.name}
                </div>
                <div className="text-[11px] text-ink-muted truncate">{user.email}</div>
              </div>
              <Link
                to="/settings/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
              >
                <User className="w-3.5 h-3.5" /> Profile Overview
              </Link>
              <Link
                to="/settings/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
              >
                <Settings className="w-3.5 h-3.5" /> Preferences
              </Link>
              <div className="my-1 border-t border-border-default" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                  navigate('/login');
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-status-danger hover:bg-status-danger-bg cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
