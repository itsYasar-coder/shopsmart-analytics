import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart3,
  CalendarRange,
  Download,
  Percent,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useAppData } from '../context/AppDataProvider'
import { useDateRange } from '../context/DateRangeProvider'
import { usePreferences } from '../context/PreferencesProvider'
import { useKpiFormat } from '../hooks/useKpiFormat'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { StatCard } from '../components/ui/StatCard'
import { PanelSkeleton, StatSkeleton, TableSkeleton } from '../components/ui/Skeleton'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { ChartCard } from '../components/charts/ChartCard'
import { RevenueTrendChart } from '../components/charts/RevenueTrendChart'
import { ComparisonChart } from '../components/charts/ComparisonChart'
import { CategoryBarChart } from '../components/charts/CategoryBarChart'
import { ProfitMarginChart } from '../components/charts/ProfitMarginChart'
import { DonutChart } from '../components/charts/DonutChart'
import { EmptyState } from '../components/ui/EmptyState'
import { Table, TBody, Td, Th, THead, Tr } from '../components/ui/Table'
import {
  buildComparisonSeries,
  computeCategoryPerformance,
  computeChannelPerformance,
  computeKpiSummary,
  filterOrdersByRange,
} from '../lib/analytics'
import { formatCompactCurrency, formatCurrency, formatNumber, formatPercent } from '../lib/format'
import type { ComparisonPoint } from '../lib/analytics'
import type { Granularity, RangePreset } from '../types'
import { cn } from '../lib/cn'

const viewOptions: { value: Granularity; label: string }[] = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Yearly' },
]

const viewPresets: Record<Granularity, RangePreset> = {
  day: '30d',
  week: '90d',
  month: '12m',
  year: 'all',
}

const viewDescriptions: Record<Granularity, string> = {
  day: 'Day-by-day performance for the selected 30-day window',
  week: 'Week-over-week performance for the selected quarter',
  month: 'Month-by-month performance across the last 12 months',
  year: 'Annual performance across your full store history',
}

const sparkFrom = (series: ComparisonPoint[], key: 'revenue' | 'profit' | 'orders' | 'aov'): number[] => {
  const values = series.map((point) => point[key])
  if (values.length <= 30) return values
  const step = Math.ceil(values.length / 30)
  return values.filter((_, index) => index % step === 0)
}

export function SalesAnalyticsPage() {
  const { orders, products, categories, isLoading } = useAppData()
  const { range, setPreset } = useDateRange()
  const { preferences } = usePreferences()
  const kpi = useKpiFormat()
  const navigate = useNavigate()
  const [view, setView] = useState<Granularity>('month')
  const [showPrevious, setShowPrevious] = useState(preferences.showComparison)

  useEffect(() => {
    const span = (new Date(range.end).getTime() - new Date(range.start).getTime()) / 86_400_000
    setView(span <= 45 ? 'day' : span <= 180 ? 'week' : span <= 500 ? 'month' : 'year')
  }, [range])

  const rangeOrders = useMemo(() => filterOrdersByRange(orders, range), [orders, range])
  const summary = useMemo(() => computeKpiSummary(orders, range), [orders, range])
  const series = useMemo(() => buildComparisonSeries(orders, range, view), [orders, range, view])
  const categoryPerformance = useMemo(
    () => computeCategoryPerformance(rangeOrders, products, categories),
    [rangeOrders, products, categories],
  )
  const channelPerformance = useMemo(() => computeChannelPerformance(rangeOrders), [rangeOrders])
  const hasPrevious = summary.previous.orders > 0
  const marginData = useMemo(
    () =>
      series.map((point) => ({
        label: point.label,
        fullLabel: point.fullLabel,
        margin: point.revenue > 0 ? (point.profit / point.revenue) * 100 : 0,
      })),
    [series],
  )

  const handleViewChange = (nextView: Granularity) => {
    setView(nextView)
    setPreset(viewPresets[nextView])
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-7 w-56 animate-pulse rounded-lg bg-muted-surface" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <StatSkeleton key={index} />
          ))}
        </div>
        <PanelSkeleton height={320} />
        <TableSkeleton rows={5} />
      </div>
    )
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand" dot>
              Revenue intelligence
            </Badge>
            <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-muted">
              <CalendarRange className="size-3" />
              {range.label.split('·')[1]?.trim()}
            </span>
          </div>
        }
        title="Sales performance"
        description="Understand how revenue, profit and order volume move across daily, weekly, monthly and yearly views."
        actions={
          <Button variant="secondary" onClick={() => navigate('/reports')}>
            <Download className="size-3.5" />
            Export analysis
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl
          options={viewOptions}
          value={view}
          onChange={handleViewChange}
          ariaLabel="Sales aggregation period"
        />
        <p className="text-[11px] text-muted">
          Showing <span className="font-semibold text-ink-soft">{range.label.split('·')[1]?.trim()}</span> · {series.length} data points
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Sales metrics">
        <StatCard
          label="Gross Revenue"
          value={kpi.money(summary.current.revenue)}
          icon={Wallet}
          iconClassName="bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-500/15"
          change={hasPrevious ? summary.growth.revenue : null}
          comparisonLabel={hasPrevious ? 'vs prev. period' : 'No prior period'}
          sparkData={sparkFrom(series, 'revenue')}
          sparkColor="#2563eb"
        />
        <StatCard
          label="Net Profit"
          value={kpi.money(summary.current.profit)}
          icon={TrendingUp}
          iconClassName="bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/15"
          change={hasPrevious ? summary.growth.profit : null}
          comparisonLabel={hasPrevious ? 'vs prev. period' : 'No prior period'}
          sparkData={sparkFrom(series, 'profit')}
          sparkColor="#10b981"
        />
        <StatCard
          label="Orders Placed"
          value={kpi.count(summary.current.orders)}
          icon={ShoppingBag}
          iconClassName="bg-violet-50 text-violet-600 ring-violet-100 dark:bg-violet-500/10 dark:text-violet-400 dark:ring-violet-500/15"
          change={hasPrevious ? summary.growth.orders : null}
          comparisonLabel={hasPrevious ? 'vs prev. period' : 'No prior period'}
          sparkData={sparkFrom(series, 'orders')}
          sparkColor="#8b5cf6"
        />
        <StatCard
          label="Avg. Order Value"
          value={kpi.money(summary.current.aov, true)}
          icon={Receipt}
          iconClassName="bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/15"
          change={hasPrevious ? summary.growth.aov : null}
          comparisonLabel={hasPrevious ? 'vs prev. period' : 'No prior period'}
          sparkData={sparkFrom(series, 'aov')}
          sparkColor="#f59e0b"
        />
      </section>

      <ChartCard
        title="Revenue & profit trend"
        description={viewDescriptions[view]}
        action={
          <button
            type="button"
            onClick={() => setShowPrevious((current) => !current)}
            className={cn(
              'inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[10.5px] font-semibold transition-colors',
              showPrevious
                ? 'border-brand/20 bg-brand-soft text-brand'
                : 'border-line bg-surface text-muted hover:bg-soft hover:text-ink-soft',
            )}
          >
            <TrendingUp className="size-3" />
            Compare previous
          </button>
        }
        footer={
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-muted">
            <span>
              <span className="font-semibold text-ink-soft">Top category:</span>{' '}
              {categoryPerformance[0]?.name ?? '—'}
            </span>
            <span>
              <span className="font-semibold text-ink-soft">Profit margin:</span>{' '}
              {summary.current.revenue > 0
                ? `${((summary.current.profit / summary.current.revenue) * 100).toFixed(1)}%`
                : '—'}
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Includes net revenue after discounts & refunds
            </span>
          </div>
        }
      >
        {series.length > 0 ? (
          <RevenueTrendChart data={series} height={340} showPrevious={showPrevious} />
        ) : (
          <EmptyState compact title="No sales in this period" description="Try a wider date range from the top bar." />
        )}
      </ChartCard>

      <section className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Sales growth comparison"
          description="Current period revenue compared with the previous equivalent period"
          action={
            <Badge tone={hasPrevious ? 'neutral' : 'warning'}>
              {hasPrevious ? 'Comparison available' : 'No prior data'}
            </Badge>
          }
        >
          {hasPrevious ? (
            <ComparisonChart data={series} height={286} currentLabel="Current period" previousLabel="Previous period" />
          ) : (
            <EmptyState
              compact
              title="No previous period to compare"
              description="Your store history does not extend before this range."
            />
          )}
        </ChartCard>

        <ChartCard
          title="Sales by channel"
          description="Where customers are buying from"
          action={<BarChart3 className="size-4 text-muted" />}
        >
          {channelPerformance.some((channel) => channel.revenue > 0) ? (
            <div className="pt-1">
              <DonutChart
                data={channelPerformance.map((channel) => ({
                  name: channel.name,
                  value: channel.revenue,
                  color: channel.color,
                }))}
                height={196}
                centerLabel="Channel revenue"
                centerValue={formatCompactCurrency(summary.current.revenue)}
                legendColumns={1}
              />
            </div>
          ) : (
            <EmptyState compact title="No channel data" description="Channel performance will appear once orders are placed." />
          )}
        </ChartCard>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Revenue by category"
          description="Category contribution in the selected period"
          action={<Percent className="size-4 text-muted" />}
        >
          <CategoryBarChart data={categoryPerformance} height={276} />
        </ChartCard>

        <ChartCard
          title="Profit margin trend"
          description="Monthly margin efficiency across the selected range"
          action={<Badge tone="teal">Margin %</Badge>}
        >
          <ProfitMarginChart data={marginData} height={276} />
        </ChartCard>
      </section>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4">
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-ink">Period breakdown</h3>
            <p className="mt-0.5 text-xs text-muted">Detailed performance for every {view} bucket</p>
          </div>
          <Badge tone="neutral">{series.length} rows</Badge>
        </div>
        {series.length === 0 ? (
          <EmptyState compact title="No performance data" description="No orders were recorded in this period." />
        ) : (
          <Table minWidth={720}>
            <THead>
              <tr>
                <Th>Period</Th>
                <Th align="right">Orders</Th>
                <Th align="right">Units</Th>
                <Th align="right">Revenue</Th>
                <Th align="right">Profit</Th>
                <Th align="right">Margin</Th>
                <Th align="right">Growth</Th>
              </tr>
            </THead>
            <TBody>
              {[...series].reverse().map((point) => {
                const growth =
                  point.previousRevenue > 0
                    ? ((point.revenue - point.previousRevenue) / point.previousRevenue) * 100
                    : null
                const margin = point.revenue > 0 ? (point.profit / point.revenue) * 100 : 0
                return (
                  <Tr key={`${point.fullLabel}-${point.label}`} className="hover:bg-soft/60">
                    <Td className="font-medium text-ink">{point.fullLabel}</Td>
                    <Td align="right" className="tabular">{formatNumber(point.orders)}</Td>
                    <Td align="right" className="tabular">{formatNumber(point.units)}</Td>
                    <Td align="right" className="font-semibold text-ink tabular">{formatCurrency(point.revenue)}</Td>
                    <Td align="right" className="tabular">{formatCurrency(point.profit)}</Td>
                    <Td align="right" className="tabular">{margin.toFixed(1)}%</Td>
                    <Td align="right">
                      {growth === null ? (
                        <span className="text-[11px] text-muted">—</span>
                      ) : (
                        <span
                          className={cn(
                            'text-[11px] font-semibold tabular',
                            growth >= 0 ? 'text-success' : 'text-danger',
                          )}
                        >
                          {formatPercent(growth)}
                        </span>
                      )}
                    </Td>
                  </Tr>
                )
              })}
            </TBody>
          </Table>
        )}
      </div>
    </div>
  )
}
