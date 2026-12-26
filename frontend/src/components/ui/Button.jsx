import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

const VARIANT_CLASSES = {
  primary: 'bg-navy-900 text-white hover:bg-navy-800 border border-navy-900 focus-visible:ring-navy-700',
  secondary: 'bg-navy-100 text-navy-900 hover:bg-navy-100/80 border border-transparent focus-visible:ring-navy-600',
  outline: 'bg-white text-ink-primary hover:bg-surface-subtle border border-border-default focus-visible:ring-navy-700',
  ghost: 'bg-transparent text-ink-secondary hover:bg-surface-page hover:text-ink-primary border border-transparent focus-visible:ring-navy-700',
  danger: 'bg-status-danger text-white hover:bg-red-800 border border-status-danger focus-visible:ring-red-600',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  iconLeft: IconLeft,
  iconRight: IconRight,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium rounded-lg transition-colors cursor-pointer',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1',
        'disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap shrink-0',
        VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] ?? SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
      ) : (
        IconLeft && <IconLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      {children}
      {!loading && IconRight && <IconRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
    </button>
  );
}
