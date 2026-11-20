import { useId } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartTooltip } from './ChartTooltip'
import { useChartTheme } from './chartTheme'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

interface MarginPoint {
  label: string
  fullLabel: string
  margin: number
}

interface ProfitMarginChartProps {
  data: MarginPoint[]
  height?: number
}

export function ProfitMarginChart({ data, height = 250 }: ProfitMarginChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const theme = useChartTheme()
  const rawId = useId()
  const gradientId = `margin-${rawId.replace(/[:]/g, '')}`

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.profit} stopOpacity={0.24} />
              <stop offset="100%" stopColor={theme.profit} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={theme.grid} strokeDasharray="3 5" />
          <XAxis
            dataKey="label"
            tick={{ fill: theme.axis, fontSize: 10.5 }}
            tickLine={false}
            axisLine={false}
            minTickGap={18}
            interval="preserveStartEnd"
            dy={8}
          />
          <YAxis
            tick={{ fill: theme.axis, fontSize: 10.5 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => `${Math.round(value)}%`}
            width={44}
            domain={[0, 'auto']}
          />
          <Tooltip
            content={<ChartTooltip valueFormatter={(value) => `${value.toFixed(1)}%`} />}
            cursor={{ stroke: theme.grid, strokeWidth: 1 }}
          />
          <Area
            type="monotone"
            dataKey="margin"
            name="Profit margin"
            stroke={theme.profit}
            strokeWidth={2.2}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 4 }}
            isAnimationActive={!reducedMotion}
            animationDuration={750}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
