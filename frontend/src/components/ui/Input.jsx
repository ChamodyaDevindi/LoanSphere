import { forwardRef, useId } from 'react';
import { cn } from '../../lib/utils';

export const Input = forwardRef(function Input(
  { label, hint, error, iconLeft: IconLeft, iconRight: IconRight, className = '', id, ...props },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-ink-secondary">
          {label}
        </label>
      )}
      <div className="relative">
        {IconLeft && (
          <IconLeft
            className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'w-full h-9 text-sm bg-white border rounded-lg text-ink-primary placeholder:text-ink-muted transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700',
            'disabled:bg-surface-subtle disabled:text-ink-muted disabled:cursor-not-allowed',
            IconLeft ? 'pl-9' : 'pl-3',
            IconRight ? 'pr-9' : 'pr-3',
            error ? 'border-status-danger focus:border-status-danger focus:ring-red-200' : 'border-border-default',
            className
          )}
          {...props}
        />
        {IconRight && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center text-ink-muted">
            {IconRight}
          </span>
        )}
      </div>
      {error && <p className="text-xs text-status-danger">{error}</p>}
      {!error && hint && <p className="text-xs text-ink-muted">{hint}</p>}
    </div>
  );
});
