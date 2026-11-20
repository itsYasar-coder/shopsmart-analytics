import type { ReactNode } from 'react'
import { formatCurrency } from '../../lib/format'

export interface TooltipEntry {
  name?: string | number
  value?: number | string
  color?: string
  dataKey?: string | number
  payload?: Record<string, unknown>
}

interface ChartTooltipProps {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string | number
  valueFormatter?: (value: number) => string
  labelKey?: string
  hideZero?: boolean
  footer?: ReactNode
}

export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter = formatCurrency,
  labelKey,
  hideZero = true,
  footer,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  const point = payload[0]?.payload
  const heading =
    (labelKey && point && typeof point[labelKey] === 'string' ? (point[labelKey] as string) : undefined) ??
    (point && typeof point.fullLabel === 'string' ? point.fullLabel : undefined) ??
    label

  const entries = payload.filter((entry) => {
    if (!hideZero) return true
    return typeof entry.value === 'number' ? entry.value !== 0 : Boolean(entry.value)
  })

  return (
    <div className="min-w-40 rounded-xl border border-line bg-surface/95 px-3.5 py-3 shadow-pop backdrop-blur">
      <p className="mb-2 text-[11px] font-semibold tracking-wide text-ink">{heading}</p>
      <div className="space-y-1.5">
        {entries.map((entry, index) => (
          <div key={`${entry.dataKey ?? index}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[11px] text-muted">
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: entry.color ?? 'var(--brand)' }}
              />
              {entry.name}
            </span>
            <span className="text-[11px] font-semibold tabular text-ink">
              {typeof entry.value === 'number' ? valueFormatter(entry.value) : entry.value}
            </span>
          </div>
        ))}
      </div>
      {footer ? <div className="mt-2 border-t border-line pt-2">{footer}</div> : null}
    </div>
  )
}
