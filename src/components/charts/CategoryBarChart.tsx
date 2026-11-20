import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { CategoryPerformance } from '../../types'
import { formatCompactCurrency, formatCurrency } from '../../lib/format'
import { ChartTooltip } from './ChartTooltip'
import { useChartTheme } from './chartTheme'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

interface CategoryBarChartProps {
  data: CategoryPerformance[]
  height?: number
}

export function CategoryBarChart({ data, height = 250 }: CategoryBarChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const theme = useChartTheme()

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
          barCategoryGap="28%"
        >
          <XAxis
            type="number"
            tick={{ fill: theme.axis, fontSize: 10.5 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatCompactCurrency(value)}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: theme.text, fontSize: 11, fontWeight: 500 }}
            tickLine={false}
            axisLine={false}
            width={112}
          />
          <Tooltip
            content={<ChartTooltip valueFormatter={(value) => formatCurrency(value, true)} />}
            cursor={{ fill: theme.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(15,34,62,0.03)' }}
          />
          <Bar dataKey="revenue" name="Revenue" radius={[0, 6, 6, 0]} maxBarSize={22}
            isAnimationActive={!reducedMotion}
            animationDuration={750}>
            {data.map((item) => (
              <Cell key={item.name} fill={item.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
