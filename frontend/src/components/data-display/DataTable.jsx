import { ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
import { cn } from '../../lib/utils';
import { EmptyState } from '../feedback/EmptyState';
import { Skeleton } from '../feedback/Skeleton';

export function DataTable({
  columns,
  data = [],
  rowKey = 'id',
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  onRowClick,
  sortBy,
  sortDir,
  onSort,
  pagination,
  className = '',
}) {
  const getKey = (row, index) => (typeof rowKey === 'function' ? rowKey(row) : (row[rowKey] ?? index));

  return (
    <div className={cn('w-full overflow-hidden', className)}>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full text-left text-sm border-collapse">
          <thead className="bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-ink-muted border-b border-border-default">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'px-4 py-3 whitespace-nowrap first:pl-5 last:pr-5',
                    col.align === 'right' && 'text-right',
                    col.align === 'center' && 'text-center',
                    col.headerClassName
                  )}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className={cn(
                        'inline-flex items-center gap-1 hover:text-ink-primary cursor-pointer uppercase tracking-wider',
                        col.align === 'right' && 'flex-row-reverse'
                      )}
                    >
                      <span>{col.label}</span>
                      <ArrowUpDown
                        className={cn(
                          'w-3 h-3',
                          sortBy === col.key ? 'text-navy-700' : 'text-slate-400'
                        )}
                        data-dir={sortBy === col.key ? sortDir : undefined}
                      />
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-default bg-white">
            {loading ? (
              Array.from({ length: 4 }).map((_, rowIndex) => (
                <tr key={rowIndex}>
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3.5 first:pl-5 last:pr-5">
                      <Skeleton className="h-4 w-full max-w-[140px]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-8">
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            ) : (
              data.map((row, index) => (
                <tr
                  key={getKey(row, index)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'transition-colors hover:bg-surface-subtle',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-4 py-3.5 first:pl-5 last:pr-5 text-ink-primary',
                        col.align === 'right' && 'text-right',
                        col.align === 'center' && 'text-center',
                        col.className
                      )}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="px-5 py-3 border-t border-border-default bg-surface-subtle flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="tabular-nums">
            Showing <strong className="text-ink-primary">{pagination.from}</strong>–
            <strong className="text-ink-primary">{pagination.to}</strong> of{' '}
            <strong className="text-ink-primary">{pagination.total}</strong> records
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange?.(pagination.page - 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border-default bg-white text-ink-secondary hover:bg-surface-page disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <span className="px-2 tabular-nums font-medium text-ink-primary">
              {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => pagination.onPageChange?.(pagination.page + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border-default bg-white text-ink-secondary hover:bg-surface-page disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
