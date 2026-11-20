import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/cn'

interface PaginationProps {
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  itemLabel?: string
}

export function Pagination({ page, pageSize, totalItems, onPageChange, itemLabel = 'items' }: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize))
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)

  const pages = new Set<number>()
  pages.add(1)
  pages.add(pageCount)
  for (let index = Math.max(1, page - 1); index <= Math.min(pageCount, page + 1); index += 1) {
    pages.add(index)
  }
  const sortedPages = [...pages].sort((a, b) => a - b)

  return (
    <div className="flex flex-col gap-3 border-t border-line px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-muted">
        Showing <span className="font-semibold text-ink-soft">{start}–{end}</span> of{' '}
        <span className="font-semibold text-ink-soft">{totalItems}</span> {itemLabel}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="grid size-8 place-items-center rounded-lg border border-line text-muted transition-colors hover:bg-soft hover:text-ink disabled:pointer-events-none disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" />
        </button>
        {sortedPages.map((pageNumber, index) => {
          const previous = sortedPages[index - 1]
          const gap = previous !== undefined && pageNumber - previous > 1
          return (
            <span key={pageNumber} className="flex items-center gap-1">
              {gap ? <span className="px-1 text-xs text-muted">…</span> : null}
              <button
                type="button"
                onClick={() => onPageChange(pageNumber)}
                aria-current={pageNumber === page ? 'page' : undefined}
                className={cn(
                  'size-8 rounded-lg text-xs font-semibold transition-colors',
                  pageNumber === page
                    ? 'bg-navy text-white dark:bg-brand'
                    : 'border border-line text-ink-soft hover:bg-soft',
                )}
              >
                {pageNumber}
              </button>
            </span>
          )
        })}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          className="grid size-8 place-items-center rounded-lg border border-line text-muted transition-colors hover:bg-soft hover:text-ink disabled:pointer-events-none disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  )
}
