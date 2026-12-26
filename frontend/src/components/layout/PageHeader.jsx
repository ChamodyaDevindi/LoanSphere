import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PageHeader({ breadcrumbs = [], title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="min-w-0">
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1 text-xs font-medium text-ink-muted mb-1">
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <span key={crumb.label} className="inline-flex items-center gap-1">
                  {crumb.to && !isLast ? (
                    <Link to={crumb.to} className="hover:text-navy-700 transition-colors">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={isLast ? 'text-ink-secondary' : ''}>{crumb.label}</span>
                  )}
                  {!isLast && <ChevronRight className="w-3 h-3 text-slate-400" aria-hidden="true" />}
                </span>
              );
            })}
          </nav>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-ink-primary leading-tight">
          {title}
        </h1>
        {subtitle && <p className="text-sm text-ink-secondary mt-1">{subtitle}</p>}
      </div>

      {actions && <div className="flex items-center flex-wrap gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
