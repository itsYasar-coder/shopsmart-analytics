import { useId } from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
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

interface RevenueTrendChartProps {
  data: ComparisonPoint[]
  height?: number
  showPrevious?: boolean
  showProfit?: boolean
}

export function RevenueTrendChart({
  data,
  height = 320,
  showPrevious = false,
  showProfit = true,
}: RevenueTrendChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const theme = useChartTheme()
  const rawId = useId()
  const gradientId = `trend-${rawId.replace(/[:]/g, '')}`

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 10, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.brand} stopOpacity={0.24} />
              <stop offset="92%" stopColor={theme.brand} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={theme.grid} strokeDasharray="3 5" />
          <XAxis
            dataKey="label"
            tick={{ fill: theme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            minTickGap={22}
            interval="preserveStartEnd"
            dy={8}
          />
          <YAxis
            tick={{ fill: theme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatCompactCurrency(value)}
            width={54}
          />
          <Tooltip
            content={<ChartTooltip valueFormatter={(value) => formatCurrency(value, true)} />}
            cursor={{ stroke: theme.grid, strokeWidth: 1 }}
          />
          <Legend
            iconType="circle"
            iconSize={7}
            wrapperStyle={{ fontSize: 11, paddingTop: 14 }}
            formatter={(value) => <span style={{ color: theme.muted }}>{value}</span>}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke={theme.brand}
            strokeWidth={2.4}
            fill={`url(#${gradientId})`}
            activeDot={{ r: 4, strokeWidth: 2 }}
            isAnimationActive={!reducedMotion}
            animationDuration={700}
          />
          {showProfit ? (
            <Line
              type="monotone"
              dataKey="profit"
              name="Profit"
              stroke={theme.profit}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2 }}
              isAnimationActive={!reducedMotion}
              animationDuration={800}
            />
          ) : null}
          {showPrevious ? (
            <Line
              type="monotone"
              dataKey="previousRevenue"
              name="Previous period"
              stroke={theme.previous}
              strokeWidth={1.6}
              strokeDasharray="5 5"
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={!reducedMotion}
              animationDuration={900}
            />
          ) : null}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
