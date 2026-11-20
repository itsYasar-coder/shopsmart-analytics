import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Layers, Sparkles, TrendingUp } from 'lucide-react'
import { useAppData } from '../context/AppDataProvider'
import { useDateRange } from '../context/DateRangeProvider'
import { PageHeader } from '../components/ui/PageHeader'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ChartCard } from '../components/charts/ChartCard'
import { DonutChart } from '../components/charts/DonutChart'
import { CategoryBarChart } from '../components/charts/CategoryBarChart'
import { ProductThumb } from '../components/ui/ProductThumb'
import { Progress } from '../components/ui/Progress'
import { Table, TBody, Td, Th, THead, Tr } from '../components/ui/Table'
import { EmptyState } from '../components/ui/EmptyState'
import { Skeleton } from '../components/ui/Skeleton'
import {
  computeCategoryPerformance,
  filterOrdersByRange,
} from '../lib/analytics'
import { getPreviousRange } from '../lib/date'
import { formatCompactCurrency, formatCurrency, formatNumber, formatPercent, formatShare } from '../lib/format'
import { cn } from '../lib/cn'
import type { CategoryPerformance } from '../types'

export function CategoriesPage() {
  const { orders, products, categories, isLoading } = useAppData()
  const { range } = useDateRange()
  const navigate = useNavigate()

  const rangeOrders = useMemo(() => filterOrdersByRange(orders, range), [orders, range])
  const performance = useMemo(
    () => computeCategoryPerformance(rangeOrders, products, categories),
    [rangeOrders, products, categories],
  )
  const previousRange = useMemo(() => getPreviousRange(range), [range])
  const previousPerformance = useMemo(
    () =>
      computeCategoryPerformance(
        filterOrdersByRange(orders, { ...range, ...previousRange }),
        products,
        categories,
      ),
    [orders, range, previousRange, products, categories],
  )
  const previousMap = useMemo(
    () => new Map(previousPerformance.map((category) => [category.name, category])),
    [previousPerformance],
  )

  const totalRevenue = performance.reduce((sum, category) => sum + category.revenue, 0)
  const totalProfit = performance.reduce((sum, category) => sum + category.profit, 0)
  const totalUnits = performance.reduce((sum, category) => sum + category.units, 0)
  const totalProducts = products.length
  const bestCategory = performance[0]
  const bestMargin = [...performance].sort((a, b) => {
    const marginA = a.revenue > 0 ? a.profit / a.revenue : 0
    const marginB = b.revenue > 0 ? b.profit / b.revenue : 0
    return marginB - marginA
  })[0]

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-7 w-56 animate-pulse rounded-lg bg-muted-surface" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-52 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          <Skeleton className="h-80 rounded-2xl xl:col-span-2" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand" dot>
              Category intelligence
            </Badge>
            <span className="text-[11.5px] font-medium text-muted">
              {range.label.split('·')[1]?.trim()}
            </span>
          </div>
        }
        title="Category performance"
        description="See which product categories drive revenue, volume and profit — and where your next opportunity lies."
        actions={
          <Button variant="secondary" onClick={() => navigate('/products')}>
            <Layers className="size-3.5" />
            Manage products
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Categories">
        {performance.map((category) => {
          const growthCategory = previousMap.get(category.name)
          const previousRevenue = growthCategory?.revenue ?? 0
          const growth = previousRevenue > 0 ? ((category.revenue - previousRevenue) / previousRevenue) * 100 : null
          const stockUnits = products
            .filter((product) => product.category === category.name)
            .reduce((sum, product) => sum + product.stock, 0)

          return (
            <Link
              key={category.id}
              to={`/products?category=${encodeURIComponent(category.name)}`}
              className="group block focus-visible:rounded-2xl"
            >
              <Card
                hover
                className="flex h-full flex-col overflow-hidden p-5"
                style={{ boxShadow: 'var(--shadow-card)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <ProductThumb category={category.name} size="lg" />
                  <span className="flex items-center gap-1 rounded-full bg-soft px-2 py-1 text-[11px] font-semibold text-muted ring-1 ring-line">
                    {formatShare(category.share)}
                    <ArrowUpRight className="size-2.5 opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                </div>
                <h3 className="mt-3 text-[13.5px] font-semibold text-ink">{category.name}</h3>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  {category.products} products · {formatNumber(stockUnits)} in stock
                </p>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <p className="text-xl font-bold tracking-tight text-ink tabular">
                    {formatCurrency(category.revenue)}
                  </p>
                  {growth === null ? (
                    <span className="text-[11px] text-muted">new</span>
                  ) : (
                    <span
                      className={cn(
                        'text-[11.5px] font-semibold tabular',
                        growth >= 0 ? 'text-success' : 'text-danger',
                      )}
                    >
                      {formatPercent(growth)}
                    </span>
                  )}
                </div>
                <Progress value={category.share} color={category.color} height="sm" className="mt-3" />
                <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                  <span>{formatNumber(category.units)} units sold</span>
                  <span>{formatPercent(category.share, 1)} of revenue</span>
                </div>
              </Card>
            </Link>
          )
        })}
      </section>

      <div className="grid gap-2.5 rounded-xl border border-line bg-surface/60 px-4 py-3 text-[11px] text-muted sm:grid-cols-2 lg:grid-cols-4">
        <span className="flex items-center gap-1.5">
          <TrendingUp className="size-3.5 text-brand" />
          Category revenue <b className="font-semibold text-ink">{formatCurrency(totalRevenue)}</b>
        </span>
        <span className="flex items-center gap-1.5">
          <Sparkles className="size-3.5 text-emerald-500" />
          Net profit <b className="font-semibold text-ink">{formatCurrency(totalProfit)}</b>
        </span>
        <span>
          Units sold <b className="font-semibold text-ink">{formatNumber(totalUnits)}</b> across{' '}
          <b className="font-semibold text-ink">{totalProducts}</b> products
        </span>
        <span>
          Best margin{' '}
          <b className="font-semibold text-ink">
            {bestMargin && bestMargin.revenue > 0
              ? `${bestMargin.name} · ${((bestMargin.profit / bestMargin.revenue) * 100).toFixed(1)}%`
              : '—'}
          </b>
        </span>
      </div>

      <section className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Revenue distribution"
          description="Category share of net merchandise revenue"
          action={<Badge tone="neutral">Donut</Badge>}
        >
          {totalRevenue > 0 ? (
            <div className="pt-2">
              <DonutChart
                data={performance.map((category) => ({
                  name: category.name,
                  value: category.revenue,
                  color: category.color,
                }))}
                height={238}
                centerLabel="Category revenue"
                centerValue={formatCompactCurrency(totalRevenue)}
                legendColumns={2}
              />
            </div>
          ) : (
            <EmptyState compact title="No category revenue" description="No orders were recorded in this date range." />
          )}
        </ChartCard>

        <ChartCard
          className="xl:col-span-2"
          title="Revenue by category"
          description="Compare contribution across your four core categories"
          action={<Badge tone="brand">{bestCategory?.name ?? 'No data'} leads</Badge>}
        >
          <CategoryBarChart data={performance} height={312} />
        </ChartCard>
      </section>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-4">
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-ink">Category breakdown</h3>
            <p className="mt-0.5 text-xs text-muted">Full performance detail for the selected date range</p>
          </div>
          <Badge tone="neutral">4 categories</Badge>
        </div>

        {totalRevenue === 0 ? (
          <EmptyState
            icon={Layers}
            title="No category data for this period"
            description="Try selecting a wider date range from the top bar."
          />
        ) : (
          <Table minWidth={980}>
            <THead>
              <tr>
                <Th>Category</Th>
                <Th align="right">Products</Th>
                <Th align="right">Orders</Th>
                <Th align="right">Units sold</Th>
                <Th align="right">Revenue</Th>
                <Th align="right">Profit</Th>
                <Th align="right">Margin</Th>
                <Th>Share</Th>
                <Th align="right">Growth</Th>
              </tr>
            </THead>
            <TBody>
              {performance.map((category) => (
                <Tr key={category.id} className="hover:bg-soft/60">
                  <Td>
                    <Link to={`/products?category=${encodeURIComponent(category.name)}`} className="flex items-center gap-3">
                      <ProductThumb category={category.name} size="sm" />
                      <div>
                        <p className="font-semibold text-ink">{category.name}</p>
                        <p className="mt-0.5 text-[11.5px] text-muted">{formatNumber(category.products)} products</p>
                      </div>
                    </Link>
                  </Td>
                  <Td align="right" className="tabular">{formatNumber(category.products)}</Td>
                  <Td align="right" className="tabular">{formatNumber(category.orders)}</Td>
                  <Td align="right" className="tabular">{formatNumber(category.units)}</Td>
                  <Td align="right" className="font-semibold text-ink tabular">{formatCurrency(category.revenue)}</Td>
                  <Td align="right" className="tabular">{formatCurrency(category.profit)}</Td>
                  <Td align="right" className="tabular">
                    {category.revenue > 0 ? `${((category.profit / category.revenue) * 100).toFixed(1)}%` : '—'}
                  </Td>
                  <Td>
                    <div className="flex min-w-28 items-center gap-2">
                      <Progress value={category.share} color={category.color} height="xs" className="flex-1" />
                      <span className="w-9 text-right text-[11.5px] text-muted tabular">{category.share.toFixed(0)}%</span>
                    </div>
                  </Td>
                  <Td align="right">
                    <CategoryGrowth category={category} previous={previousMap.get(category.name)} />
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </div>
    </div>
  )
}

function CategoryGrowth({
  category,
  previous,
}: {
  category: CategoryPerformance
  previous?: CategoryPerformance
}) {
  if (!previous || previous.revenue === 0) {
    return <span className="text-[11px] text-muted">—</span>
  }
  const growth = ((category.revenue - previous.revenue) / previous.revenue) * 100
  return (
    <span className={cn('text-[11px] font-semibold tabular', growth >= 0 ? 'text-success' : 'text-danger')}>
      {formatPercent(growth)}
    </span>
  )
}
