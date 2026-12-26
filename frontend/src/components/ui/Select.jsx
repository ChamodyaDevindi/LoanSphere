import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

export const Select = forwardRef(function Select(
  { label, error, options = [], className = '', id, children, ...props },
  ref
) {
  const autoId = useId();
  const selectId = id ?? autoId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-medium text-ink-secondary">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'appearance-none w-full h-9 pl-3 pr-8 text-sm font-medium bg-white border rounded-lg text-ink-primary transition-colors cursor-pointer',
            'focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700',
            error ? 'border-status-danger' : 'border-border-default',
            className
          )}
          {...props}
        >
          {options.length > 0
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          className="w-4 h-4 text-ink-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
      </div>
      {error && <p className="text-xs text-status-danger">{error}</p>}
    </div>
  );
});
