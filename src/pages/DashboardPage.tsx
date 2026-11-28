import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarRange,
  ChevronRight,
  FileDown,
  Flame,
  PackageCheck,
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
import { StatCard } from '../components/ui/StatCard'
import { StatSkeleton, PanelSkeleton, TableSkeleton } from '../components/ui/Skeleton'
import { ChartCard } from '../components/charts/ChartCard'
import { SalesOverviewChart } from '../components/charts/SalesOverviewChart'
import { DonutChart } from '../components/charts/DonutChart'
import { Card, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge, OrderStatusBadge, PaymentStatusBadge } from '../components/ui/Badge'
import { ProductThumb } from '../components/ui/ProductThumb'
import { Progress } from '../components/ui/Progress'
import { Avatar } from '../components/ui/Avatar'
import { Table, TBody, Td, Th, THead, Tr } from '../components/ui/Table'
import { EmptyState } from '../components/ui/EmptyState'
import {
  buildComparisonSeries,
  computeCategoryPerformance,
  computeKpiSummary,
  computeProductPerformance,
  filterOrdersByRange,
  getOrderProfit,
  isRevenueOrder,
} from '../lib/analytics'
import { getGranularityForRange, getPreviousRange, getGreeting, formatDate } from '../lib/date'
import {
  formatCompactCurrency,
  formatCompactNumber,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../lib/format'
import { currentUser } from '../data/mockData'
import { cn } from '../lib/cn'
import type { SeriesPoint } from '../types'

const sparkFrom = (series: SeriesPoint[], key: 'revenue' | 'orders' | 'units' | 'profit' | 'aov'): number[] => {
  const values = series.map((point) => point[key])
  if (values.length <= 30) return values
  const step = Math.ceil(values.length / 30)
  return values.filter((_, index) => index % step === 0)
}

export function DashboardPage() {
  const { orders, customers, products, categories, isLoading, dataSource } = useAppData()
  const { range } = useDateRange()
  const { preferences } = usePreferences()
  const kpi = useKpiFormat()
  const navigate = useNavigate()
  const [showComparison, setShowComparison] = useState(preferences.showComparison)

  const rangeOrders = useMemo(() => filterOrdersByRange(orders, range), [orders, range])
  const summary = useMemo(() => computeKpiSummary(orders, range), [orders, range])
  const granularity = getGranularityForRange(range)
  const series = useMemo(
    () => buildComparisonSeries(orders, range, granularity),
    [orders, range, granularity],
  )
  const categoryPerformance = useMemo(
    () => computeCategoryPerformance(rangeOrders, products, categories),
    [rangeOrders, products, categories],
  )
  const productPerformance = useMemo(() => computeProductPerformance(rangeOrders), [rangeOrders])
  const previousRange = useMemo(() => getPreviousRange(range), [range])
  const previousProductPerformance = useMemo(
    () => computeProductPerformance(filterOrdersByRange(orders, { ...range, ...previousRange })),
    [orders, range, previousRange],
  )

  const previousProductMap = useMemo(
    () => new Map(previousProductPerformance.map((product) => [product.productId, product.revenue])),
    [previousProductPerformance],
  )

  const topProducts = productPerformance.slice(0, 5)
  const topProductRevenue = topProducts[0]?.revenue ?? 1
  const customerMap = useMemo(
    () => new Map(customers.map((customer) => [customer.id, customer])),
    [customers],
  )
  const recentOrders = rangeOrders.slice(0, 6)
  const totalCategoryRevenue = categoryPerformance.reduce((sum, category) => sum + category.revenue, 0)
  const hasPrevious = summary.previous.orders > 0
  const margin = summary.current.revenue > 0 ? (summary.current.profit / summary.current.revenue) * 100 : 0
  const topCategory = categoryPerformance[0]

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="h-6 w-64 animate-pulse rounded-lg bg-muted-surface" />
          <div className="h-3.5 w-96 max-w-full animate-pulse rounded bg-muted-surface" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <StatSkeleton key={index} />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <PanelSkeleton height={280} />
          </div>
          <PanelSkeleton height={280} />
        </div>
        <TableSkeleton rows={5} />
      </div>
    )
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={dataSource === 'live' ? 'brand' : 'warning'} dot>
              {dataSource === 'live' ? 'Live workspace' : 'Demo workspace · mock data'}
            </Badge>
            <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
              <CalendarRange className="size-3" />
              {range.label.split('·')[1]?.trim()}
            </span>
          </div>
        }
        title={`${getGreeting()}, ${currentUser.name.split(' ')[0]}`}
        description="Here is the pulse of your store — revenue, orders, product demand and customer behaviour, all in one place."
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/reports')}>
              <FileDown className="size-3.5" />
              Export report
            </Button>
            <Button variant="primary" onClick={() => navigate('/sales')}>
              <TrendingUp className="size-3.5" />
              Sales analytics
            </Button>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" aria-label="Key performance indicators">
        <StatCard
          label="Total Revenue"
          value={kpi.money(summary.current.revenue)}
          icon={Wallet}
          iconClassName="bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-500/15"
          change={hasPrevious ? summary.growth.revenue : null}
          comparisonLabel={hasPrevious ? 'vs prev. period' : 'No prior period'}
          sparkData={sparkFrom(series, 'revenue')}
          sparkColor="#2563eb"
        />
        <StatCard
          label="Total Orders"
          value={kpi.count(summary.current.orders)}
          icon={ShoppingBag}
          iconClassName="bg-violet-50 text-violet-600 ring-violet-100 dark:bg-violet-500/10 dark:text-violet-400 dark:ring-violet-500/15"
          change={hasPrevious ? summary.growth.orders : null}
          comparisonLabel={hasPrevious ? 'vs prev. period' : 'No prior period'}
          sparkData={sparkFrom(series, 'orders')}
          sparkColor="#8b5cf6"
        />
        <StatCard
          label="Products Sold"
          value={kpi.count(summary.current.units)}
          icon={PackageCheck}
          iconClassName="bg-teal-50 text-teal-600 ring-teal-100 dark:bg-teal-500/10 dark:text-teal-400 dark:ring-teal-500/15"
          change={hasPrevious ? summary.growth.units : null}
          comparisonLabel={hasPrevious ? 'vs prev. period' : 'No prior period'}
          sparkData={sparkFrom(series, 'units')}
          sparkColor="#14b8a6"
        />
        <StatCard
          label="Total Profit"
          value={kpi.money(summary.current.profit)}
          icon={TrendingUp}
          iconClassName="bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/15"
          change={hasPrevious ? summary.growth.profit : null}
          comparisonLabel={hasPrevious ? 'vs prev. period' : 'No prior period'}
          sparkData={sparkFrom(series, 'profit')}
          sparkColor="#10b981"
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

      <section className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Sales overview"
          description={`Revenue and profit performance · ${granularity === 'day' ? 'daily' : granularity === 'week' ? 'weekly' : granularity === 'year' ? 'yearly' : 'monthly'} view`}
          action={
            <button
              type="button"
              onClick={() => setShowComparison((current) => !current)}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-semibold transition-colors',
                showComparison
                  ? 'border-brand/20 bg-brand-soft text-brand'
                  : 'border-line bg-surface text-muted hover:bg-soft hover:text-ink-soft',
              )}
            >
              <TrendingUp className="size-3" />
              Compare
            </button>
          }
          footer={
            <div className="flex flex-col gap-2 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between">
              <span>
                <span className="font-semibold text-ink-soft">Insight:</span>{' '}
                {topCategory ? (
                  <>
                    {topCategory.name} contributes {topCategory.share.toFixed(0)}% of category revenue
                    this period.
                  </>
                ) : (
                  'No sales recorded in this period yet.'
                )}
              </span>
              <button
                type="button"
                onClick={() => navigate('/sales')}
                className="inline-flex items-center gap-1 font-semibold text-brand hover:text-brand-strong"
              >
                Explore analytics
                <ArrowUpRight className="size-3" />
              </button>
            </div>
          }
        >
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-3 pt-1 pb-2">
            <span>
              <span className="block text-[11px] font-medium tracking-wide text-muted uppercase">Period revenue</span>
              <span className="text-sm font-bold text-ink tabular">{formatCurrency(summary.current.revenue)}</span>
            </span>
            <span>
              <span className="block text-[11px] font-medium tracking-wide text-muted uppercase">Net profit</span>
              <span className="text-sm font-bold text-ink tabular">{formatCurrency(summary.current.profit)}</span>
            </span>
            <span>
              <span className="block text-[11px] font-medium tracking-wide text-muted uppercase">Profit margin</span>
              <span className="text-sm font-bold text-ink tabular">{margin.toFixed(1)}%</span>
            </span>
            <span className="ml-auto hidden items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success sm:inline-flex">
              <Flame className="size-3" />
              {summary.current.orders > 0 ? `${formatNumber(summary.current.orders)} orders` : 'Awaiting sales'}
            </span>
          </div>
          <SalesOverviewChart data={series} height={285} showPrevious={showComparison} />
        </ChartCard>

        <ChartCard
          title="Revenue by category"
          description="Share of merchandise revenue"
          action={<Badge tone="neutral">{categoryPerformance.length} categories</Badge>}
          footer={
            <button
              type="button"
              onClick={() => navigate('/categories')}
              className="flex w-full items-center justify-between text-[11px] font-semibold text-brand hover:text-brand-strong"
            >
              View category performance
              <ChevronRight className="size-3.5" />
            </button>
          }
        >
          {totalCategoryRevenue > 0 ? (
            <div className="pt-1">
              <DonutChart
                data={categoryPerformance.map((category) => ({
                  name: category.name,
                  value: category.revenue,
                  color: category.color,
                }))}
                height={196}
                centerLabel="Category revenue"
                centerValue={formatCompactCurrencySafe(totalCategoryRevenue)}
                legendColumns={2}
              />
            </div>
          ) : (
            <EmptyState compact title="No category sales" description="Category revenue will appear once orders land in this period." />
          )}
        </ChartCard>
      </section>

      <section className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Top selling products"
            description="Ranked by revenue in the selected period"
            action={
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="text-[11px] font-semibold text-brand hover:text-brand-strong"
              >
                View all
              </button>
            }
          />
          {topProducts.length === 0 ? (
            <EmptyState compact title="No product sales yet" description="Top sellers will appear here as orders come in." />
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {topProducts.map((product, index) => {
                const previousRevenue = previousProductMap.get(product.productId) ?? 0
                const growth =
                  previousRevenue > 0 ? ((product.revenue - previousRevenue) / previousRevenue) * 100 : null
                return (
                  <li key={product.productId} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-soft/60">
                    <span className="w-4 shrink-0 text-center text-[11px] font-bold text-muted/70 tabular">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <ProductThumb category={product.category} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{product.name}</p>
                      <p className="mt-0.5 text-[11.5px] text-muted">
                        {product.category} · {formatNumber(product.units)} units sold
                      </p>
                      <Progress
                        value={(product.revenue / topProductRevenue) * 100}
                        height="xs"
                        className="mt-2 max-w-44"
                        color={index === 0 ? '#2563eb' : '#93b4ef'}
                      />
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[12px] font-bold text-ink tabular">{formatCurrency(product.revenue)}</p>
                      {growth === null ? (
                        <p className="mt-0.5 text-[11px] text-muted">new seller</p>
                      ) : (
                        <p
                          className={cn(
                            'mt-0.5 text-[11px] font-semibold tabular',
                            growth >= 0 ? 'text-success' : 'text-danger',
                          )}
                        >
                          {formatPercent(growth, 0)}
                        </p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card className="min-w-0 xl:col-span-3">
          <CardHeader
            title="Recent orders"
            description={`Latest activity · ${formatNumber(rangeOrders.length)} orders in range`}
            action={
              <button
                type="button"
                onClick={() => navigate('/orders')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:text-brand-strong"
              >
                View all
                <ChevronRight className="size-3.5" />
              </button>
            }
          />
          {recentOrders.length === 0 ? (
            <EmptyState
              compact
              title="No orders in this range"
              description="Try widening the date range from the top bar."
            />
          ) : (
            <Table minWidth={560}>
              <THead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Date</Th>
                  <Th align="right">Amount</Th>
                  <Th>Status</Th>
                </tr>
              </THead>
              <TBody>
                {recentOrders.map((order) => {
                  const customer = customerMap.get(order.customerId)
                  return (
                    <Tr
                      key={order.id}
                      interactive
                      onClick={() => navigate(`/orders?q=${encodeURIComponent(order.id)}`)}
                    >
                      <Td>
                        <span className="font-semibold text-brand">{order.id}</span>
                      </Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <Avatar name={customer?.name ?? 'Guest'} size="xs" />
                          <span className="max-w-32 truncate font-medium text-ink">
                            {customer?.name ?? 'Guest customer'}
                          </span>
                        </div>
                      </Td>
                      <Td className="whitespace-nowrap text-[11.5px] text-muted">{formatDate(order.date)}</Td>
                      <Td align="right">
                        <span className="font-semibold text-ink tabular">
                          {formatCurrency(order.total, true)}
                        </span>
                      </Td>
                      <Td>
                        <div className="flex flex-col items-start gap-1">
                          <OrderStatusBadge status={order.orderStatus} />
                          <PaymentStatusBadge status={order.paymentStatus} />
                        </div>
                      </Td>
                    </Tr>
                  )
                })}
              </TBody>
            </Table>
          )}
          <div className="flex items-center justify-between border-t border-line px-5 py-3">
            <p className="text-[11.5px] text-muted">
              Showing latest {recentOrders.length} of {formatNumber(rangeOrders.length)} orders
            </p>
            <p className="flex items-center gap-1 text-[11.5px] text-muted">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Payment data synced
            </p>
          </div>
        </Card>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InsightMini
          label="Valid revenue"
          value={formatCurrency(
            rangeOrders.filter(isRevenueOrder).reduce((sum, order) => sum + order.total, 0),
          )}
          hint="Excludes cancelled & refunded orders"
        />
        <InsightMini
          label="Net profit"
          value={formatCurrency(
            rangeOrders.filter(isRevenueOrder).reduce((sum, order) => sum + getOrderProfit(order), 0),
          )}
          hint={`${margin.toFixed(1)}% average margin`}
        />
        <InsightMini
          label="Best category"
          value={topCategory?.name ?? '—'}
          hint={topCategory ? `${formatCurrency(topCategory.revenue)} revenue` : 'No category data'}
        />
        <InsightMini
          label="Active customers"
          value={formatNumber(summary.current.customers)}
          hint={`${formatCompactNumber(summary.current.orders)} valid orders`}
        />
      </section>
    </div>
  )
}

function InsightMini({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface/70 px-4 py-3.5 shadow-card">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">{label}</p>
        <p className="mt-1 truncate text-[13.5px] font-bold text-ink">{value}</p>
        <p className="mt-0.5 truncate text-[11px] text-muted">{hint}</p>
      </div>
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-soft text-muted ring-1 ring-line">
        <ArrowUpRight className="size-3.5" />
      </span>
    </div>
  )
}

function formatCompactCurrencySafe(value: number): string {
  return formatCompactCurrency(value)
}
