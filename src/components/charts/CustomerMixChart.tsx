import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatNumber } from '../../lib/format'
import { ChartTooltip } from './ChartTooltip'
import { useChartTheme } from './chartTheme'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

interface CustomerMixChartProps {
  data: { label: string; newCustomers: number; returningCustomers: number }[]
  height?: number
}

export function CustomerMixChart({ data, height = 260 }: CustomerMixChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const theme = useChartTheme()

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid vertical={false} stroke={theme.grid} strokeDasharray="3 5" />
          <XAxis
            dataKey="label"
            tick={{ fill: theme.axis, fontSize: 10.5 }}
            tickLine={false}
            axisLine={false}
            minTickGap={12}
            interval="preserveStartEnd"
            dy={8}
          />
          <YAxis
            tick={{ fill: theme.axis, fontSize: 10.5 }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={38}
          />
          <Tooltip
            content={<ChartTooltip valueFormatter={(value) => formatNumber(value)} hideZero={false} />}
            cursor={{ fill: theme.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(15,34,62,0.03)' }}
          />
          <Legend
            iconType="circle"
            iconSize={7}
            wrapperStyle={{ fontSize: 11, paddingTop: 12 }}
            formatter={(value) => <span style={{ color: theme.muted }}>{value}</span>}
          />
          <Bar
            dataKey="newCustomers"
            name="New customers"
            stackId="customers"
            fill={theme.brand}
            radius={[0, 0, 0, 0]}
            maxBarSize={26}
            isAnimationActive={!reducedMotion}
            animationDuration={700}
          />
          <Bar
            dataKey="returningCustomers"
            name="Returning customers"
            stackId="customers"
            fill={theme.violet}
            radius={[4, 4, 0, 0]}
            maxBarSize={26}
            isAnimationActive={!reducedMotion}
            animationDuration={800}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
