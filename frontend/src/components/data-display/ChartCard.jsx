import { cn } from '../../lib/utils';
import { Skeleton } from '../feedback/Skeleton';

export function ChartCard({ title, subtitle, action, loading = false, footer, children, className = '' }) {
  return (
    <div
      className={cn(
        'bg-surface-card rounded-xl border border-border-default p-5 flex flex-col min-w-0',
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink-primary leading-snug">{title}</h2>
          {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="flex items-center gap-3 shrink-0">{action}</div>}
      </div>

      <div className="flex-1 min-w-0">
        {loading ? <Skeleton className="w-full h-64 rounded-lg" /> : children}
      </div>

      {footer && <div className="mt-4 pt-3 border-t border-border-default">{footer}</div>}
    </div>
  );
}
