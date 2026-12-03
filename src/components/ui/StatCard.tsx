import type { LucideIcon } from 'lucide-react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { Card } from './Card'
import { Sparkline } from '../charts/Sparkline'
import { cn } from '../../lib/cn'
import { formatPercent } from '../../lib/format'

interface StatCardProps {
  label: string
  value: string
  icon: LucideIcon
  iconClassName?: string
  change?: number | null
  comparisonLabel?: string
  sparkData?: number[]
  sparkColor?: string
  hint?: string
  className?: string
}

export function StatCard({
  label,
  value,
  icon: Icon,
  iconClassName,
  change,
  comparisonLabel = 'vs prev. period',
  sparkData,
  sparkColor = '#2563eb',
  hint,
  className,
}: StatCardProps) {
  const positive = (change ?? 0) >= 0
  const hasChange = change !== null && change !== undefined

  return (
    <Card
      hover
      className={cn('group relative overflow-hidden p-4.5 sm:p-5', className)}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="pt-0.5 text-[11.5px] font-semibold tracking-[0.01em] text-muted">{label}</p>
        <span
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset transition-transform duration-200 group-hover:scale-105',
            iconClassName ?? 'bg-brand-soft text-brand ring-brand/10',
          )}
        >
          <Icon className="size-4.5" />
        </span>
      </div>

      <p className="mt-3 text-[1.5rem] leading-none font-bold tracking-tight text-ink tabular">{value}</p>

      <div className="mt-3 flex min-h-5 items-center gap-2">
        {hasChange ? (
          <>
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10.5px] font-bold tabular',
                positive
                  ? 'bg-success-soft text-success'
                  : 'bg-danger-soft text-danger',
              )}
            >
              {positive ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
              {formatPercent(change)}
            </span>
            <span className="truncate text-[10.5px] text-muted">{comparisonLabel}</span>
          </>
        ) : (
          <span className="text-[10.5px] text-muted">{hint ?? comparisonLabel}</span>
        )}
      </div>

      {sparkData && sparkData.length > 0 ? (
        <div className="-mx-1 mt-2.5 opacity-90">
          <Sparkline data={sparkData} color={sparkColor} height={32} />
        </div>
      ) : null}
    </Card>
  )
}
