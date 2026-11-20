import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompactCurrency, formatCurrency } from '../../lib/format'
import type { ComparisonPoint } from '../../lib/analytics'
import { ChartTooltip } from './ChartTooltip'
import { useChartTheme } from './chartTheme'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

interface ComparisonChartProps {
  data: ComparisonPoint[]
  height?: number
  previousKey?: 'previousRevenue' | 'previousProfit' | 'previousOrders'
  currentKey?: 'revenue' | 'profit' | 'orders'
  currentLabel?: string
  previousLabel?: string
  currency?: boolean
}

export function ComparisonChart({
  data,
  height = 280,
  previousKey = 'previousRevenue',
  currentKey = 'revenue',
  currentLabel = 'Current period',
  previousLabel = 'Previous period',
  currency = true,
}: ComparisonChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const theme = useChartTheme()

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 10, left: -8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={theme.grid} strokeDasharray="3 5" />
          <XAxis
            dataKey="label"
            tick={{ fill: theme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            minTickGap={20}
            interval="preserveStartEnd"
            dy={8}
          />
          <YAxis
            tick={{ fill: theme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) =>
              currency ? formatCompactCurrency(value) : String(Math.round(value))
            }
            width={54}
          />
          <Tooltip
            content={
              <ChartTooltip
                valueFormatter={
                  currency ? (value) => formatCurrency(value) : (value) => String(Math.round(value))
                }
              />
            }
            cursor={{ stroke: theme.grid, strokeWidth: 1 }}
          />
          <Legend
            iconType="circle"
            iconSize={7}
            wrapperStyle={{ fontSize: 11, paddingTop: 14 }}
            formatter={(value) => <span style={{ color: theme.muted }}>{value}</span>}
          />
          <Line
            type="monotone"
            dataKey={currentKey}
            name={currentLabel}
            stroke={theme.brand}
            strokeWidth={2.3}
            dot={false}
            activeDot={{ r: 4 }}
            isAnimationActive={!reducedMotion}
            animationDuration={800}
          />
          <Line
            type="monotone"
            dataKey={previousKey}
            name={previousLabel}
            stroke={theme.previous}
            strokeWidth={1.7}
            strokeDasharray="5 5"
            dot={false}
            activeDot={{ r: 3 }}
            isAnimationActive={!reducedMotion}
            animationDuration={900}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
