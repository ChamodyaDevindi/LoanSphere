import { cn } from '../../lib/utils';

export function Switch({ checked, onChange, label, description, disabled = false }) {
  return (
    <label
      className={cn(
        'flex items-start justify-between gap-4 py-3.5',
        disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
      )}
    >
      <div className="min-w-0">
        {label && <div className="text-sm font-medium text-ink-primary">{label}</div>}
        {description && <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">{description}</p>}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-700 focus-visible:ring-offset-2',
          checked ? 'bg-navy-900' : 'bg-slate-300'
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform transition duration-200',
            checked ? 'translate-x-5' : 'translate-x-0'
          )}
        />
      </button>
    </label>
  );
}
