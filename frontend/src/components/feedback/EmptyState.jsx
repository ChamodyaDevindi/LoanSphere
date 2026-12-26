import { Inbox } from 'lucide-react';
import { cn } from '../../lib/utils';

export function EmptyState({ icon = Inbox, title, description, action, className = '' }) {
  const Icon = icon;
  return (
    <div className={cn('flex flex-col items-center justify-center text-center py-6 px-4', className)}>
      <div className="w-11 h-11 rounded-full bg-navy-50 text-navy-700 flex items-center justify-center mb-3">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-ink-primary">{title}</h3>
      {description && <p className="text-xs text-ink-muted mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
