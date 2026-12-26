import { cn } from '../../lib/utils';

export function Card({ children, className = '', padding = false, ...props }) {
  return (
    <div
      className={cn(
        'bg-surface-card rounded-xl border border-border-default',
        padding && 'p-5',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div
      className={cn(
        'px-5 py-4 border-b border-border-default flex flex-wrap items-center justify-between gap-3',
        className
      )}
    >
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-ink-primary leading-snug">{title}</h2>
        {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({ children, className = '' }) {
  return <div className={cn('p-5', className)}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return (
    <div className={cn('px-5 py-3.5 border-t border-border-default bg-surface-subtle rounded-b-xl', className)}>
      {children}
    </div>
  );
}
