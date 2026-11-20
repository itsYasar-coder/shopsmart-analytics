import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  CalendarDays,
  ChevronRight,
  Download,
  MapPin,
  Phone,
  Repeat2,
  Search,
  ShoppingBag,
  Users,
  UserPlus,
  Wallet,
} from 'lucide-react'
import { useAppData } from '../context/AppDataProvider'
import { useDateRange } from '../context/DateRangeProvider'
import { useKpiFormat } from '../hooks/useKpiFormat'
import { useToast } from '../context/ToastProvider'
import { PageHeader } from '../components/ui/PageHeader'
import { Badge, OrderStatusBadge, SegmentBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Table, TBody, Td, Th, THead, Tr } from '../components/ui/Table'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState } from '../components/ui/EmptyState'
import { Avatar } from '../components/ui/Avatar'
import { StatCard } from '../components/ui/StatCard'
import { StatSkeleton, TableSkeleton, PanelSkeleton } from '../components/ui/Skeleton'
import { ChartCard } from '../components/charts/ChartCard'
import { CustomerMixChart } from '../components/charts/CustomerMixChart'
import { DonutChart } from '../components/charts/DonutChart'
import { Progress } from '../components/ui/Progress'
import {
  computeCustomerMix,
  computeCustomerStats,
  getCustomerOrderHistory,
  getMonthlyCustomerSeries,
} from '../lib/analytics'
import { formatCurrency, formatNumber, formatPercent, downloadFile, toCsv } from '../lib/format'
import { formatDate } from '../lib/date'
import type { CustomerSegment, CustomerStat } from '../types'

const PAGE_SIZE = 9

const segmentOptions: ('all' | CustomerSegment)[] = ['all', 'VIP', 'Returning', 'New']

type SortKey = 'spend' | 'orders' | 'recent' | 'name'

export function CustomersPage() {
  const { customers, orders, isLoading } = useAppData()
  const { range } = useDateRange()
  const kpi = useKpiFormat()
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const [segmentFilter, setSegmentFilter] = useState<'all' | CustomerSegment>('all')
  const [sortKey, setSortKey] = useState<SortKey>('spend')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const stats = useMemo(() => computeCustomerStats(orders, customers, range), [orders, customers, range])
  const mix = useMemo(() => computeCustomerMix(stats, range), [stats, range])
  const acquisitionSeries = useMemo(() => getMonthlyCustomerSeries(orders, range), [orders, range])
  const selectedCustomer = useMemo(
    () => stats.find((customer) => customer.id === selectedId) ?? null,
    [stats, selectedId],
  )
  const selectedOrders = useMemo(
    () => (selectedCustomer ? getCustomerOrderHistory(orders, selectedCustomer.id) : []),
    [orders, selectedCustomer],
  )

  useEffect(() => {
    const urlQuery = searchParams.get('q')
    if (urlQuery === null) return
    setQuery(urlQuery)
    const match = stats.find(
      (customer) =>
        customer.name.toLowerCase() === urlQuery.toLowerCase() ||
        customer.email.toLowerCase() === urlQuery.toLowerCase(),
    )
    if (match) setSelectedId(match.id)
  }, [searchParams, stats])

  const filteredCustomers = useMemo(() => {
    const term = query.trim().toLowerCase()
    return stats
      .filter((customer) => {
        if (
          term &&
          !`${customer.name} ${customer.email} ${customer.city}`.toLowerCase().includes(term)
        ) {
          return false
        }
        if (segmentFilter !== 'all' && customer.segment !== segmentFilter) return false
        return true
      })
      .sort((a, b) => {
        switch (sortKey) {
          case 'orders':
            return b.ordersCount - a.ordersCount
          case 'recent':
            return new Date(b.lastOrder ?? 0).getTime() - new Date(a.lastOrder ?? 0).getTime()
          case 'name':
            return a.name.localeCompare(b.name)
          default:
            return b.totalSpent - a.totalSpent
        }
      })
  }, [stats, query, segmentFilter, sortKey])

  const pageCount = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE))
  const pagedCustomers = filteredCustomers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    setPage(1)
  }, [query, segmentFilter, sortKey, range])

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  const segmentData = useMemo(
    () => [
      { name: 'New', value: stats.filter((customer) => customer.segment === 'New').length, color: '#14b8a6' },
      {
        name: 'Returning',
        value: stats.filter((customer) => customer.segment === 'Returning').length,
        color: '#2563eb',
      },
      { name: 'VIP', value: stats.filter((customer) => customer.segment === 'VIP').length, color: '#8b5cf6' },
    ],
    [stats],
  )

  const retentionRate = mix.active > 0 ? (mix.returningCustomers / mix.active) * 100 : 0

  const closeCustomer = () => {
    setSelectedId(null)
    if (searchParams.get('q')) {
      const next = new URLSearchParams(searchParams)
      next.delete('q')
      setSearchParams(next, { replace: true })
    }
  }

  const exportCustomers = () => {
    const rows = filteredCustomers.map((customer) => [
      customer.name,
      customer.email,
      customer.city,
      customer.segment,
      customer.ordersCount,
      customer.totalSpent.toFixed(2),
      customer.avgOrder.toFixed(2),
      customer.lastOrder ? formatDate(customer.lastOrder) : '—',
    ])
    const csv = toCsv(
      ['Customer', 'Email', 'City', 'Segment', 'Lifetime orders', 'Lifetime spend (USD)', 'Avg order (USD)', 'Last order'],
      rows,
    )
    downloadFile(csv, `shopsmart-customers-${range.start}-to-${range.end}.csv`, 'text/csv;charset=utf-8;')
    pushToast('Customers exported', {
      description: `${filteredCustomers.length} customer records downloaded.`,
      variant: 'success',
    })
  }

  const clearFilters = () => {
    setQuery('')
    setSegmentFilter('all')
    setSortKey('spend')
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
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <PanelSkeleton height={260} />
          </div>
          <PanelSkeleton height={260} />
        </div>
        <TableSkeleton rows={7} />
      </div>
    )
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand" dot>
              Customer intelligence
            </Badge>
            <span className="text-[10.5px] font-medium text-muted">{range.label.split('·')[1]?.trim()}</span>
          </div>
        }
        title="Customers"
        description="Build a complete picture of who buys from you — new versus returning behaviour, loyalty and lifetime value."
        actions={
          <Button variant="secondary" onClick={exportCustomers}>
            <Download className="size-3.5" />
            Export customers
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Customers"
          value={kpi.count(customers.length)}
          icon={Users}
          iconClassName="bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-500/15"
          hint={`${formatNumber(mix.active)} active in selected period`}
        />
        <StatCard
          label="New Customers"
          value={kpi.count(mix.newCustomers)}
          icon={UserPlus}
          iconClassName="bg-teal-50 text-teal-600 ring-teal-100 dark:bg-teal-500/10 dark:text-teal-400 dark:ring-teal-500/15"
          hint={`${formatCurrency(mix.newRevenue)} first-time revenue`}
        />
        <StatCard
          label="Returning Customers"
          value={kpi.count(mix.returningCustomers)}
          icon={Repeat2}
          iconClassName="bg-violet-50 text-violet-600 ring-violet-100 dark:bg-violet-500/10 dark:text-violet-400 dark:ring-violet-500/15"
          hint={`${formatCurrency(mix.returningRevenue)} repeat revenue`}
        />
        <StatCard
          label="Repeat Rate"
          value={`${retentionRate.toFixed(1)}%`}
          icon={ShoppingBag}
          iconClassName="bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/15"
          hint="Returning share of active buyers"
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Customer acquisition"
          description="New versus returning customers by month"
          action={<Badge tone="neutral">{formatNumber(mix.active)} active</Badge>}
          footer={
            <p className="text-[11px] text-muted">
              <span className="font-semibold text-ink-soft">Insight:</span> {mix.returningCustomers} returning
              customers generated {formatCurrency(mix.returningRevenue)} this period,{' '}
              {mix.newRevenue + mix.returningRevenue > 0
                ? `${formatPercent((mix.returningRevenue / (mix.newRevenue + mix.returningRevenue)) * 100, 0).replace('+', '')} of active revenue`
                : 'no revenue yet'}
              .
            </p>
          }
        >
          <CustomerMixChart data={acquisitionSeries} height={290} />
        </ChartCard>

        <ChartCard
          title="Customer segments"
          description="Lifetime loyalty distribution"
          action={<Badge tone="violet">VIP tier</Badge>}
        >
          <div className="pt-1">
            <DonutChart
              data={segmentData}
              height={232}
              centerLabel="Customers"
              centerValue={formatNumber(customers.length)}
              valueFormatter={(value) => formatNumber(value)}
              legendColumns={1}
            />
          </div>
        </ChartCard>
      </section>

      <Card>
        <CardHeader
          title="Customer directory"
          description="Lifetime orders and spend, with activity in the selected period"
          action={<Badge tone="neutral">{filteredCustomers.length} customers</Badge>}
        />

        <div className="flex flex-col gap-2.5 border-y border-line bg-soft/60 px-5 py-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, email or city..."
              className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-[12.5px] text-ink shadow-sm transition-all placeholder:text-muted/70 hover:border-line-strong focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
              aria-label="Search customers"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={segmentFilter}
              onChange={(event) => setSegmentFilter(event.target.value as 'all' | CustomerSegment)}
              className="h-9 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink-soft shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
              aria-label="Filter by segment"
            >
              {segmentOptions.map((segment) => (
                <option key={segment} value={segment}>
                  {segment === 'all' ? 'All segments' : segment}
                </option>
              ))}
            </select>
            <select
              value={sortKey}
              onChange={(event) => setSortKey(event.target.value as SortKey)}
              className="h-9 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink-soft shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
              aria-label="Sort customers"
            >
              <option value="spend">Sort: Lifetime spend</option>
              <option value="orders">Sort: Total orders</option>
              <option value="recent">Sort: Recent activity</option>
              <option value="name">Sort: Name</option>
            </select>
            {(query || segmentFilter !== 'all') && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-9 rounded-lg px-2 text-[11.5px] font-semibold text-brand hover:bg-brand-soft"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {pagedCustomers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers match"
            description="Try a different name, email, city or loyalty segment."
            action={
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            <Table minWidth={1040}>
              <THead>
                <tr>
                  <Th>Customer</Th>
                  <Th>Location</Th>
                  <Th>Joined</Th>
                  <Th align="right">Orders</Th>
                  <Th align="right">Total spent</Th>
                  <Th align="right">Avg. order</Th>
                  <Th>Segment</Th>
                  <Th align="right">Last order</Th>
                  <Th align="center">View</Th>
                </tr>
              </THead>
              <TBody>
                {pagedCustomers.map((customer) => (
                  <Tr key={customer.id} interactive onClick={() => setSelectedId(customer.id)}>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={customer.name} size="sm" />
                        <div className="min-w-0">
                          <p className="max-w-40 truncate font-semibold text-ink">{customer.name}</p>
                          <p className="max-w-40 truncate text-[10px] text-muted">{customer.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="text-[11.5px] text-muted">{customer.city}</Td>
                    <Td className="whitespace-nowrap text-[11.5px] text-muted">{formatDate(customer.joinedAt)}</Td>
                    <Td align="right" className="font-medium tabular">{formatNumber(customer.ordersCount)}</Td>
                    <Td align="right" className="font-semibold text-ink tabular">
                      {formatCurrency(customer.totalSpent)}
                    </Td>
                    <Td align="right" className="text-[11.5px] text-muted tabular">
                      {formatCurrency(customer.avgOrder, true)}
                    </Td>
                    <Td>
                      <SegmentBadge segment={customer.segment} />
                    </Td>
                    <Td align="right" className="whitespace-nowrap text-[11.5px] text-muted">
                      {customer.lastOrder ? formatDate(customer.lastOrder) : '—'}
                    </Td>
                    <Td align="center">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          setSelectedId(customer.id)
                        }}
                        className="grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-brand-soft hover:text-brand"
                        aria-label={`View ${customer.name}`}
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              totalItems={filteredCustomers.length}
              onPageChange={setPage}
              itemLabel="customers"
            />
          </>
        )}
      </Card>

      <Modal
        open={Boolean(selectedCustomer)}
        onClose={closeCustomer}
        title="Customer profile"
        description={selectedCustomer ? `Customer ID ${selectedCustomer.id}` : undefined}
        variant="drawer"
        footer={
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (!selectedCustomer) return
                closeCustomer()
                navigate(`/orders?q=${encodeURIComponent(selectedCustomer.name)}`)
              }}
            >
              View all orders
            </Button>
            <Button variant="secondary" size="sm" onClick={closeCustomer}>
              Close profile
            </Button>
          </div>
        }
      >
        {selectedCustomer ? (
          <CustomerProfile
            customer={selectedCustomer}
            orders={selectedOrders}
            onOpenOrder={(orderId) => {
              closeCustomer()
              navigate(`/orders?q=${encodeURIComponent(orderId)}`)
            }}
          />
        ) : null}
      </Modal>
    </div>
  )
}

function CustomerProfile({
  customer,
  orders,
  onOpenOrder,
}: {
  customer: CustomerStat
  orders: ReturnType<typeof getCustomerOrderHistory>
  onOpenOrder: (orderId: string) => void
}) {
  const vipProgress = Math.min(100, (customer.totalSpent / 5000) * 100)

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3 rounded-xl border border-line bg-soft p-5 text-center">
        <Avatar name={customer.name} size="xl" />
        <div>
          <div className="flex items-center justify-center gap-2">
            <h3 className="text-base font-bold text-ink">{customer.name}</h3>
            <SegmentBadge segment={customer.segment} />
          </div>
          <p className="mt-0.5 text-[11px] text-muted">{customer.email}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[10.5px] text-muted">
          <span className="flex items-center gap-1">
            <Phone className="size-3" />
            {customer.phone}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="size-3" />
            {customer.city}
          </span>
          <span className="flex items-center gap-1">
            <CalendarDays className="size-3" />
            Joined {formatDate(customer.joinedAt)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-line bg-surface p-3 text-center">
          <p className="text-[9.5px] font-medium tracking-wide text-muted uppercase">Lifetime spend</p>
          <p className="mt-1 text-[13px] font-bold text-ink tabular">{formatCurrency(customer.totalSpent)}</p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-3 text-center">
          <p className="text-[9.5px] font-medium tracking-wide text-muted uppercase">Orders</p>
          <p className="mt-1 text-[13px] font-bold text-ink tabular">{formatNumber(customer.ordersCount)}</p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-3 text-center">
          <p className="text-[9.5px] font-medium tracking-wide text-muted uppercase">Avg. order</p>
          <p className="mt-1 text-[13px] font-bold text-ink tabular">{formatCurrency(customer.avgOrder, true)}</p>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-4">
        <div className="flex items-center justify-between">
          <p className="text-[10.5px] font-semibold tracking-[0.06em] text-muted uppercase">
            VIP progress
          </p>
          <span className="text-[10.5px] font-semibold text-violet tabular">
            {formatCurrency(customer.totalSpent)} / $5,000
          </span>
        </div>
        <Progress value={vipProgress} color="#8b5cf6" height="md" className="mt-2.5" />
        <p className="mt-2 text-[10.5px] text-muted">
          {vipProgress >= 100
            ? 'VIP tier achieved — this customer receives priority support and early offers.'
            : `${formatCurrency(5000 - customer.totalSpent)} more lifetime spend to reach VIP tier.`}
        </p>
      </div>

      <div className="rounded-xl border border-line bg-soft px-4 py-3">
        <p className="text-[10.5px] font-semibold tracking-[0.06em] text-muted uppercase">
          Selected period
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted">
          <span>
            <b className="font-semibold text-ink">{formatNumber(customer.ordersInRange)}</b> orders
          </span>
          <span>
            <b className="font-semibold text-ink">{formatCurrency(customer.spentInRange)}</b> spent
          </span>
          <span>
            Last order{' '}
            <b className="font-semibold text-ink">
              {customer.lastOrder ? formatDate(customer.lastOrder) : '—'}
            </b>
          </span>
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">
            Recent orders
          </h4>
          <span className="text-[10px] text-muted">{orders.length} lifetime</span>
        </div>
        {orders.length === 0 ? (
          <EmptyState compact title="No orders yet" description="This customer has not placed an order." />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {orders.slice(0, 6).map((order) => (
              <li key={order.id}>
                <button
                  type="button"
                  onClick={() => onOpenOrder(order.id)}
                  className="flex w-full items-center gap-3 bg-surface px-3.5 py-3 text-left transition-colors hover:bg-soft"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] font-semibold text-brand">{order.id}</p>
                    <p className="mt-0.5 text-[10px] text-muted">{formatDate(order.date)}</p>
                  </div>
                  <OrderStatusBadge status={order.orderStatus} />
                  <p className="text-[11.5px] font-semibold text-ink tabular">
                    {formatCurrency(order.total, true)}
                  </p>
                  <ChevronRight className="size-3.5 text-muted" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-line bg-soft px-3.5 py-3 text-[10.5px] text-muted">
        <Wallet className="size-3.5 shrink-0 text-brand" />
        Lifetime spend counts valid orders only. Cancelled, returned and refunded orders are excluded
        from value calculations.
      </div>
    </div>
  )
}
