import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatCurrency, formatShare } from '../../lib/format'
import { ChartTooltip } from './ChartTooltip'
import { cn } from '../../lib/cn'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

export interface DonutDatum {
  name: string
  value: number
  color: string
}

interface DonutChartProps {
  data: DonutDatum[]
  height?: number
  centerLabel?: string
  centerValue?: string
  valueFormatter?: (value: number) => string
  showLegend?: boolean
  legendColumns?: 1 | 2
  className?: string
}

export function DonutChart({
  data,
  height = 210,
  centerLabel = 'Total',
  centerValue,
  valueFormatter = formatCurrency,
  showLegend = true,
  legendColumns = 2,
  className,
}: DonutChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const total = data.reduce((sum, item) => sum + item.value, 0)

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div className="relative w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="88%"
              paddingAngle={2.5}
              cornerRadius={4}
              stroke="none"
              isAnimationActive={!reducedMotion}
              animationDuration={750}
            >
              {data.map((item) => (
                <Cell key={item.name} fill={item.color} />
              ))}
            </Pie>
            <Tooltip
              content={<ChartTooltip valueFormatter={valueFormatter} hideZero={false} />}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10px] font-medium tracking-wide text-muted uppercase">{centerLabel}</span>
          <span className="mt-0.5 text-lg font-bold tracking-tight text-ink tabular">
            {centerValue ?? valueFormatter(total)}
          </span>
        </div>
      </div>

      {showLegend ? (
        <ul
          className={cn(
            'mt-3 grid w-full gap-x-4 gap-y-2',
            legendColumns === 2 ? 'grid-cols-2' : 'grid-cols-1',
          )}
        >
          {data.map((item) => (
            <li key={item.name} className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="truncate text-[11px] font-medium text-ink-soft">{item.name}</span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-2 pl-3">
                <span className="text-[11px] font-semibold text-ink tabular">
                  {valueFormatter(item.value)}
                </span>
                <span className="text-[10px] text-muted tabular">
                  {formatShare(total > 0 ? (item.value / total) * 100 : 0, 0)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
