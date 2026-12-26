import { cn, getInitials } from '../../lib/utils';

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
};

const TONE_CLASSES = {
  navy: 'bg-navy-900 text-white',
  soft: 'bg-navy-100 text-navy-900',
  slate: 'bg-slate-200 text-ink-primary',
};

export function Avatar({ name, size = 'md', tone = 'navy', className = '' }) {
  return (
    <div
      className={cn(
        'rounded-full font-semibold flex items-center justify-center shrink-0 select-none',
        SIZE_CLASSES[size] ?? SIZE_CLASSES.md,
        TONE_CLASSES[tone] ?? TONE_CLASSES.navy,
        className
      )}
      aria-label={name}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}
