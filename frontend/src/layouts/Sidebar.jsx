import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { NAVIGATION_GROUPS } from '../lib/navigation';
import { useAuth } from '../app/AuthProvider';
import { useApplications } from '../features/applications/ApplicationsContext';
import { Avatar } from '../components/ui/Avatar';
import { cn } from '../lib/utils';

export function Sidebar({
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}) {
  const { user } = useAuth();
  const { pendingCount } = useApplications();
  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/55 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-40 h-screen shrink-0 bg-navy-950 text-slate-300 flex flex-col border-r border-white/10',
          'transition-all duration-200 ease-out',
          collapsed ? 'lg:w-[76px]' : 'lg:w-[258px]',
          'w-[258px]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            'h-16 border-b border-white/10 flex items-center shrink-0',
            collapsed ? 'lg:justify-center lg:px-2 px-5 justify-between' : 'px-5 justify-between'
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-navy-700 border border-white/15 flex items-center justify-center text-white font-bold text-sm tracking-tight shrink-0">
              LS
            </div>
            <div className={cn('min-w-0', collapsed && 'lg:hidden')}>
              <div className="text-white font-semibold text-[15px] leading-tight tracking-tight truncate">
                LoanSphere
              </div>
              <div className="text-[11px] text-slate-400 leading-tight truncate">
                Banking Console
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-4 space-y-5" aria-label="Main navigation">
          {NAVIGATION_GROUPS.map((group) => (
            <div key={group.id}>
              <div
                className={cn(
                  'px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400',
                  collapsed && 'lg:hidden'
                )}
              >
                {group.label}
              </div>

              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={onCloseMobile}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'group flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                            collapsed && 'lg:justify-center lg:px-2',
                            isActive
                              ? 'bg-navy-800 text-white border border-white/10 shadow-sm'
                              : 'text-slate-300 border border-transparent hover:bg-white/5 hover:text-white'
                          )
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                        <span className={cn('truncate flex-1', collapsed && 'lg:hidden')}>
                          {item.label}
                        </span>
                        {(item.to === '/approvals' ? pendingCount > 0 : item.badge) && (
                          <span
                            className={cn(
                              'text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums shrink-0',
                              item.badgeTone === 'warning'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-white/10 text-slate-200',
                              collapsed && 'lg:hidden'
                            )}
                          >
                            {item.to === '/approvals' ? pendingCount : item.badge}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom User Profile & Collapse Button */}
        <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
          <div
            className={cn(
              'flex items-center gap-3 px-2 py-1.5 rounded-lg',
              collapsed && 'lg:justify-center lg:px-0'
            )}
          >
            <Avatar name={user.name} size="md" className="bg-navy-700 border border-white/15" />
            <div className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
              <div className="text-sm font-medium text-white truncate">{user.name}</div>
              <div className="text-xs text-slate-400 truncate">{user.role}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              'hidden lg:flex w-full items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer',
              collapsed && 'justify-center px-2'
            )}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
