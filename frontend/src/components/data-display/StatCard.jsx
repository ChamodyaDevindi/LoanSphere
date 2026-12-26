import { ArrowDownRight, ArrowUpRight, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

const ICON_TONES = {
  navy: 'bg-navy-100 text-navy-700',
  warning: 'bg-status-warning-bg text-status-warning',
  success: 'bg-status-success-bg text-status-success',
  danger: 'bg-status-danger-bg text-status-danger',
  info: 'bg-status-info-bg text-status-info',
};

const TREND_TONES = {
  up: { className: 'bg-status-success-bg text-status-success', Icon: ArrowUpRight },
  down: { className: 'bg-status-danger-bg text-status-danger', Icon: ArrowDownRight },
  neutral: { className: 'bg-status-neutral-bg text-status-neutral', Icon: ArrowRight },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  iconTone = 'navy',
  trend,
  trendDirection = 'up',
  caption,
  badge,
  actionLabel,
  actionTo,
  className = '',
}) {
  const trendConfig = TREND_TONES[trendDirection] ?? TREND_TONES.neutral;
  const TrendIcon = trendConfig.Icon;

  return (
    <div
      className={cn(
        'bg-surface-card rounded-xl border border-border-default p-5 flex flex-col justify-between transition-shadow hover:shadow-sm',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted leading-snug">
          {label}
        </span>
        {Icon && (
          <div
            className={cn(
              'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
              ICON_TONES[iconTone] ?? ICON_TONES.navy
            )}
          >
            <Icon className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-3 text-[26px] leading-8 font-bold tracking-tight tabular-nums text-ink-primary">
        {value}
      </div>

      {(trend || caption || badge || (actionLabel && actionTo)) && (
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            {trend && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-semibold tabular-nums',
                  trendConfig.className
                )}
              >
                <TrendIcon className="w-3 h-3" aria-hidden="true" />
                {trend}
              </span>
            )}
            {badge}
            {caption && <span className="text-ink-muted truncate">{caption}</span>}
          </div>
          {actionLabel && actionTo && (
            <Link
              to={actionTo}
              className="text-navy-700 font-semibold hover:text-navy-900 hover:underline shrink-0"
            >
              {actionLabel} →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
