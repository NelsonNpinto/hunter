import { useState } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { SkeletonTable } from './Skeleton';
import EmptyState from './EmptyState';
import { FileX } from 'lucide-react';

/**
 * Sortable data table with pagination, loading, empty states.
 * columns: [{ key, label, render?, sortable? }]
 */
export default function DataTable({
  columns,
  data,
  loading,
  total,
  page,
  limit = 20,
  onPageChange,
  onSort,
  sortKey,
  sortDir,
  emptyTitle = 'No records found',
  emptyMessage,
  rowKey = 'id',
  onRowClick,
}) {
  const totalPages = Math.ceil((total || data?.length || 0) / limit);

  const handleSort = (key) => {
    if (!onSort) return;
    if (sortKey === key) onSort(key, sortDir === 'asc' ? 'desc' : 'asc');
    else onSort(key, 'asc');
  };

  return (
    <div className="flex flex-col gap-0">
      {/* Table wrapper */}
      <div className="bg-white rounded-xl shadow-card border border-stone-100 overflow-hidden">
        <table className="w-full border-collapse">
          {/* Sticky header */}
          <thead className="sticky top-0 z-10 border-b border-stone-100">
            <tr className="bg-stone-50/50">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-left font-sans text-[11px] font-semibold 
                    text-stone-400 uppercase tracking-[0.08em] whitespace-nowrap ${
                    col.sortable ? 'cursor-pointer hover:text-stone-600 select-none' : ''
                  }`}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <span className="flex items-center gap-1">
                    {col.label}
                    {col.sortable && sortKey === col.key && (
                      sortDir === 'asc'
                        ? <ChevronUp size={12} className="text-gold" />
                        : <ChevronDown size={12} className="text-gold" />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          {loading ? (
            <SkeletonTable rows={5} cols={columns.length} />
          ) : !data?.length ? (
            <tbody>
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState
                    icon={FileX}
                    title={emptyTitle}
                    message={emptyMessage}
                  />
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody>
              {data.map((row, i) => (
                <tr
                  key={row[rowKey] || i}
                  onClick={() => onRowClick?.(row)}
                  className={`border-b border-stone-50 hover:bg-surface-muted/50 transition-colors duration-100 ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 font-sans text-sm text-stone-700">
                      {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-3 px-1">
          <p className="text-[12px] text-stone-400 font-sans">
            Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total || 0)} of {total || 0}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className="px-3 py-1.5 text-xs font-sans rounded border border-default text-stone-600 hover:bg-surface-muted disabled:opacity-40 transition-colors"
            >
              Prev
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const p = i + 1;
              return (
                <button
                  key={p}
                  onClick={() => onPageChange(p)}
                  className={`w-8 h-8 text-xs font-sans rounded border transition-colors ${
                    page === p
                      ? 'bg-gold text-white border-gold'
                      : 'border-default text-stone-600 hover:bg-surface-muted'
                  }`}
                >
                  {p}
                </button>
              );
            })}
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page === totalPages}
              className="px-3 py-1.5 text-xs font-sans rounded border border-default text-stone-600 hover:bg-surface-muted disabled:opacity-40 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
