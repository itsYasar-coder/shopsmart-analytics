import { useId } from 'react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { SeriesPoint } from '../../types'
import { formatCompactCurrency, formatCurrency } from '../../lib/format'
import { ChartTooltip } from './ChartTooltip'
import { useChartTheme } from './chartTheme'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

interface SalesOverviewChartProps {
  data: (SeriesPoint & { previousRevenue?: number })[]
  height?: number
  showProfit?: boolean
  showPrevious?: boolean
}

export function SalesOverviewChart({
  data,
  height = 300,
  showProfit = true,
  showPrevious = false,
}: SalesOverviewChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const theme = useChartTheme()
  const rawId = useId()
  const gradientId = `bars-${rawId.replace(/[:]/g, '')}`

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.brand} stopOpacity={0.95} />
              <stop offset="100%" stopColor={theme.brand} stopOpacity={0.55} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={theme.grid} strokeDasharray="3 5" />
          <XAxis
            dataKey="label"
            tick={{ fill: theme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            minTickGap={18}
            interval="preserveStartEnd"
            dy={8}
          />
          <YAxis
            yAxisId="left"
            tick={{ fill: theme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatCompactCurrency(value)}
            width={54}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fill: theme.profit, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatCompactCurrency(value)}
            width={54}
          />
          <Tooltip
            content={<ChartTooltip valueFormatter={(value) => formatCurrency(value, true)} />}
            cursor={{ fill: theme.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(15,34,62,0.035)' }}
          />
          <Legend
            iconType="circle"
            iconSize={7}
            wrapperStyle={{ fontSize: 11, paddingTop: 14 }}
            formatter={(value) => <span style={{ color: theme.muted }}>{value}</span>}
          />
          <Bar
            yAxisId="left"
            dataKey="revenue"
            name="Revenue · left axis"
            fill={`url(#${gradientId})`}
            radius={[5, 5, 0, 0]}
            maxBarSize={30}
            isAnimationActive={!reducedMotion}
            animationDuration={700}
          />
          {showProfit ? (
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="profit"
              name="Profit · right axis"
              stroke={theme.profit}
              strokeWidth={2.2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2 }}
              isAnimationActive={!reducedMotion}
              animationDuration={800}
            />
          ) : null}
          {showPrevious ? (
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="previousRevenue"
              name="Previous period · left axis"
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
