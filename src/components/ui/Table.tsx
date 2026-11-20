import type { ThHTMLAttributes, TdHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn'

export function Table({
  children,
  minWidth = 760,
  className,
}: {
  children: ReactNode
  minWidth?: number
  className?: string
}) {
  return (
    <div className={cn('w-full overflow-x-auto', className)}>
      <table className="w-full border-collapse text-left" style={{ minWidth }}>
        {children}
      </table>
    </div>
  )
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="border-y border-line bg-soft">{children}</thead>
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-line">{children}</tbody>
}

interface ThProps extends ThHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'right' | 'center'
}

export function Th({ children, className, align = 'left', ...props }: ThProps) {
  return (
    <th
      className={cn(
        'px-5 py-3 text-[10.5px] font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase',
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        className,
      )}
      {...props}
    >
      {children}
    </th>
  )
}

interface TdProps extends TdHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'right' | 'center'
}

export function Td({ children, className, align = 'left', ...props }: TdProps) {
  return (
    <td
      className={cn(
        'px-5 py-3.5 text-[13px] text-ink-soft',
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        className,
      )}
      {...props}
    >
      {children}
    </td>
  )
}

interface TrProps extends HTMLAttributes<HTMLTableRowElement> {
  interactive?: boolean
}

export function Tr({ children, className, interactive = false, ...props }: TrProps) {
  return (
    <tr
      className={cn(
        'transition-colors duration-150',
        interactive && 'cursor-pointer hover:bg-soft',
        className,
      )}
      {...props}
    >
      {children}
    </tr>
  )
}
