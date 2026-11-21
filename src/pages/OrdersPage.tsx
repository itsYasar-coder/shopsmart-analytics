import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Circle,
  Copy,
  Download,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  Search,
  ShoppingCart,
  Truck,
  Wallet,
} from 'lucide-react'
import { useAppData } from '../context/AppDataProvider'
import { useDateRange } from '../context/DateRangeProvider'
import { useKpiFormat } from '../hooks/useKpiFormat'
import { useToast } from '../context/ToastProvider'
import { PageHeader } from '../components/ui/PageHeader'
import { Badge, OrderStatusBadge, PaymentStatusBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Table, TBody, Td, Th, THead, Tr } from '../components/ui/Table'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState } from '../components/ui/EmptyState'
import { Avatar } from '../components/ui/Avatar'
import { ProductThumb } from '../components/ui/ProductThumb'
import { StatCard } from '../components/ui/StatCard'
import { StatSkeleton, TableSkeleton } from '../components/ui/Skeleton'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import {
  computeKpis,
  filterOrdersByRange,
  filterOrdersBySearch,
} from '../lib/analytics'
import { formatCurrency, formatNumber, formatPrice, downloadFile, toCsv } from '../lib/format'
import { formatDate, formatDateTime } from '../lib/date'
import type { Customer, Order, OrderStatus, PaymentStatus } from '../types'
import { cn } from '../lib/cn'

const PAGE_SIZE = 9

const statusFilters: { value: 'all' | OrderStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'Processing', label: 'Processing' },
  { value: 'Shipped', label: 'Shipped' },
  { value: 'Delivered', label: 'Delivered' },
  { value: 'Cancelled', label: 'Cancelled' },
  { value: 'Returned', label: 'Returned' },
]

const statusOptions: OrderStatus[] = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned']
const paymentOptions: PaymentStatus[] = ['Successful', 'Paid', 'Pending', 'Refunded', 'Failed']

type SortKey = 'newest' | 'amount-desc' | 'amount-asc'

export function OrdersPage() {
  const { orders, customers, isLoading, updateOrderStatus, updatePaymentStatus } = useAppData()
  const { range } = useDateRange()
  const kpi = useKpiFormat()
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all')
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all')
  const [sortKey, setSortKey] = useState<SortKey>('newest')
  const [page, setPage] = useState(1)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draftStatus, setDraftStatus] = useState<OrderStatus>('Processing')
  const [draftPayment, setDraftPayment] = useState<PaymentStatus>('Successful')

  useEffect(() => {
    const urlQuery = searchParams.get('q')
    if (urlQuery === null) return
    setQuery(urlQuery)
    const match = orders.find((order) => order.id.toLowerCase() === urlQuery.toLowerCase())
    if (match) setSelectedId(match.id)
  }, [searchParams, orders])

  const rangeOrders = useMemo(() => filterOrdersByRange(orders, range), [orders, range])
  const customerMap = useMemo(
    () => new Map(customers.map((customer) => [customer.id, customer])),
    [customers],
  )

  const filteredOrders = useMemo(() => {
    let result = filterOrdersBySearch(rangeOrders, customers, query)
    if (statusFilter !== 'all') result = result.filter((order) => order.orderStatus === statusFilter)
    if (paymentFilter !== 'all') result = result.filter((order) => order.paymentStatus === paymentFilter)
    return [...result].sort((a, b) => {
      if (sortKey === 'amount-desc') return b.total - a.total
      if (sortKey === 'amount-asc') return a.total - b.total
      return new Date(b.date).getTime() - new Date(a.date).getTime()
    })
  }, [rangeOrders, customers, query, statusFilter, paymentFilter, sortKey])

  const pageCount = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE))
  const pagedOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    setPage(1)
  }, [query, statusFilter, paymentFilter, sortKey, range])

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedId) ?? null,
    [orders, selectedId],
  )

  useEffect(() => {
    if (!selectedOrder) return
    setDraftStatus(selectedOrder.orderStatus)
    setDraftPayment(selectedOrder.paymentStatus)
  }, [selectedOrder])

  const kpis = useMemo(() => computeKpis(rangeOrders), [rangeOrders])
  const delivered = rangeOrders.filter((order) => order.orderStatus === 'Delivered').length
  const processing = rangeOrders.filter((order) => order.orderStatus === 'Processing').length
  const issues = rangeOrders.filter(
    (order) => order.orderStatus === 'Cancelled' || order.orderStatus === 'Returned',
  ).length
  const fulfillmentRate = rangeOrders.length > 0 ? (delivered / rangeOrders.length) * 100 : 0

  const openOrder = (order: Order) => {
    setSelectedId(order.id)
  }

  const closeOrder = () => {
    setSelectedId(null)
    if (searchParams.get('q')) {
      const next = new URLSearchParams(searchParams)
      next.delete('q')
      setSearchParams(next, { replace: true })
    }
  }

  const saveOrderChanges = () => {
    if (!selectedOrder) return
    const statusChanged = draftStatus !== selectedOrder.orderStatus
    const paymentChanged = draftPayment !== selectedOrder.paymentStatus
    if (!statusChanged && !paymentChanged) return

    if (statusChanged) updateOrderStatus(selectedOrder.id, draftStatus)
    if (paymentChanged) updatePaymentStatus(selectedOrder.id, draftPayment)
    pushToast('Order updated', {
      description: `${selectedOrder.id} was updated successfully.`,
      variant: 'success',
    })
  }

  const copyOrderId = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(orderId)
      pushToast('Order ID copied', { description: orderId, variant: 'info' })
    } catch {
      pushToast('Could not copy order ID', { description: 'Clipboard access is not available.', variant: 'error' })
    }
  }

  const exportOrders = () => {
    const rows = filteredOrders.map((order) => [
      order.id,
      customerMap.get(order.customerId)?.name ?? 'Guest',
      formatDate(order.date),
      order.items.reduce((sum, item) => sum + item.quantity, 0),
      order.total.toFixed(2),
      order.paymentStatus,
      order.orderStatus,
      order.channel,
    ])
    const csv = toCsv(
      ['Order ID', 'Customer', 'Date', 'Units', 'Total (USD)', 'Payment', 'Status', 'Channel'],
      rows,
    )
    downloadFile(csv, `shopsmart-orders-${range.start}-to-${range.end}.csv`, 'text/csv;charset=utf-8;')
    pushToast('Orders exported', {
      description: `${filteredOrders.length} orders downloaded as CSV.`,
      variant: 'success',
    })
  }

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setPaymentFilter('all')
    setSortKey('newest')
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
        <TableSkeleton rows={8} />
      </div>
    )
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand" dot>
              Order operations
            </Badge>
            <span className="text-[11.5px] font-medium text-muted">{range.label.split('·')[1]?.trim()}</span>
          </div>
        }
        title="Orders"
        description="Track every order from payment to fulfilment. Open an order to inspect customer details and update its status."
        actions={
          <Button variant="secondary" onClick={exportOrders}>
            <Download className="size-3.5" />
            Export CSV
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Orders in range"
          value={kpi.count(rangeOrders.length)}
          icon={ShoppingCart}
          iconClassName="bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-500/15"
          hint={`${formatNumber(kpis.orders)} valid orders`}
        />
        <StatCard
          label="Order Revenue"
          value={kpi.money(kpis.revenue)}
          icon={Wallet}
          iconClassName="bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/15"
          hint="After discounts and refunds"
        />
        <StatCard
          label="Delivered"
          value={kpi.count(delivered)}
          icon={PackageCheck}
          iconClassName="bg-teal-50 text-teal-600 ring-teal-100 dark:bg-teal-500/10 dark:text-teal-400 dark:ring-teal-500/15"
          hint={`${fulfillmentRate.toFixed(1)}% fulfilment rate`}
        />
        <StatCard
          label="Needs attention"
          value={kpi.count(processing + issues)}
          icon={AlertTriangle}
          iconClassName="bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/15"
          hint={`${processing} processing · ${issues} issues`}
        />
      </section>

      <Card>
        <CardHeader
          title="Order management"
          description="Search and filter orders, then open one to manage fulfilment"
          action={<Badge tone="neutral">{filteredOrders.length} results</Badge>}
        />

        <div className="border-y border-line bg-soft/60 px-5 py-3">
          <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
            <div className="relative min-w-0 flex-1 xl:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search order ID, customer, status..."
                className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-[12.5px] text-ink shadow-sm transition-all placeholder:text-muted/70 hover:border-line-strong focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
                aria-label="Search orders"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={paymentFilter}
                onChange={(event) => setPaymentFilter(event.target.value as 'all' | PaymentStatus)}
                className="h-9 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink-soft shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
                aria-label="Filter by payment status"
              >
                <option value="all">All payments</option>
                {paymentOptions.map((payment) => (
                  <option key={payment} value={payment}>
                    {payment}
                  </option>
                ))}
              </select>
              <select
                value={sortKey}
                onChange={(event) => setSortKey(event.target.value as SortKey)}
                className="h-9 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink-soft shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
                aria-label="Sort orders"
              >
                <option value="newest">Newest first</option>
                <option value="amount-desc">Amount: high to low</option>
                <option value="amount-asc">Amount: low to high</option>
              </select>
              {(query || statusFilter !== 'all' || paymentFilter !== 'all') && (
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
          <div className="no-scrollbar mt-2.5 overflow-x-auto pb-0.5">
            <SegmentedControl
              options={statusFilters}
              value={statusFilter}
              onChange={(next) => setStatusFilter(next)}
              size="sm"
              ariaLabel="Order status filter"
            />
          </div>
        </div>

        {pagedOrders.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No orders found"
            description="Nobody matches this search and filter combination for the selected period."
            action={
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear all filters
              </Button>
            }
          />
        ) : (
          <>
            <Table minWidth={960}>
              <THead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Placed</Th>
                  <Th align="center">Items</Th>
                  <Th align="right">Amount</Th>
                  <Th>Payment</Th>
                  <Th>Status</Th>
                  <Th align="center">View</Th>
                </tr>
              </THead>
              <TBody>
                {pagedOrders.map((order) => {
                  const customer = customerMap.get(order.customerId)
                  const units = order.items.reduce((sum, item) => sum + item.quantity, 0)
                  return (
                    <Tr key={order.id} interactive onClick={() => openOrder(order)}>
                      <Td>
                        <p className="font-semibold text-brand">{order.id}</p>
                        <p className="mt-0.5 text-[11px] text-muted">{order.channel}</p>
                      </Td>
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={customer?.name ?? 'Guest'} size="sm" />
                          <div className="min-w-0">
                            <p className="max-w-36 truncate font-medium text-ink">
                              {customer?.name ?? 'Guest customer'}
                            </p>
                            <p className="max-w-36 truncate text-[11px] text-muted">{customer?.email}</p>
                          </div>
                        </div>
                      </Td>
                      <Td className="whitespace-nowrap text-[11.5px] text-muted">{formatDate(order.date)}</Td>
                      <Td align="center">
                        <span className="rounded-md bg-soft px-1.5 py-0.5 text-[11.5px] font-semibold text-muted ring-1 ring-line">
                          {units} unit{units === 1 ? '' : 's'}
                        </span>
                      </Td>
                      <Td align="right" className="font-semibold text-ink tabular">
                        {formatCurrency(order.total, true)}
                      </Td>
                      <Td>
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </Td>
                      <Td>
                        <OrderStatusBadge status={order.orderStatus} />
                      </Td>
                      <Td align="center">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            openOrder(order)
                          }}
                          className="grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-brand-soft hover:text-brand"
                          aria-label={`View order ${order.id}`}
                        >
                          <ChevronRight className="size-4" />
                        </button>
                      </Td>
                    </Tr>
                  )
                })}
              </TBody>
            </Table>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              totalItems={filteredOrders.length}
              onPageChange={setPage}
              itemLabel="orders"
            />
          </>
        )}
      </Card>

      <Modal
        open={Boolean(selectedOrder)}
        onClose={closeOrder}
        title={selectedOrder ? `Order ${selectedOrder.id}` : 'Order details'}
        description={
          selectedOrder
            ? `${formatDateTime(selectedOrder.date)} · ${selectedOrder.channel} channel`
            : undefined
        }
        variant="drawer"
        footer={
          selectedOrder ? (
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={() => copyOrderId(selectedOrder.id)}>
                <Copy className="size-3.5" />
                Copy order ID
              </Button>
              <Button variant="secondary" size="sm" onClick={closeOrder}>
                Close details
              </Button>
            </div>
          ) : null
        }
      >
        {selectedOrder ? (
          <OrderDetail
            order={selectedOrder}
            customer={customerMap.get(selectedOrder.customerId)}
            draftStatus={draftStatus}
            draftPayment={draftPayment}
            onStatusChange={setDraftStatus}
            onPaymentChange={setDraftPayment}
            onSave={saveOrderChanges}
            onViewCustomer={() => {
              const customer = customerMap.get(selectedOrder.customerId)
              if (customer) navigate(`/customers?q=${encodeURIComponent(customer.name)}`)
            }}
          />
        ) : null}
      </Modal>
    </div>
  )
}

function OrderDetail({
  order,
  customer,
  draftStatus,
  draftPayment,
  onStatusChange,
  onPaymentChange,
  onSave,
  onViewCustomer,
}: {
  order: Order
  customer: Customer | undefined
  draftStatus: OrderStatus
  draftPayment: PaymentStatus
  onStatusChange: (status: OrderStatus) => void
  onPaymentChange: (status: PaymentStatus) => void
  onSave: () => void
  onViewCustomer: () => void
}) {
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  const hasChanges = draftStatus !== order.orderStatus || draftPayment !== order.paymentStatus
  const issue = order.orderStatus === 'Cancelled' || order.orderStatus === 'Returned'

  const steps = [
    {
      label: 'Order placed',
      detail: formatDateTime(order.date),
      done: true,
      danger: false,
    },
    {
      label: order.paymentStatus === 'Refunded' ? 'Payment refunded' : 'Payment confirmed',
      detail: order.paymentStatus,
      done:
        order.paymentStatus === 'Paid' ||
        order.paymentStatus === 'Successful' ||
        order.paymentStatus === 'Refunded',
      danger: order.paymentStatus === 'Failed',
    },
    {
      label: 'Handed to fulfilment',
      detail: order.orderStatus === 'Processing' ? 'Preparing shipment' : 'Shipment created',
      done: ['Shipped', 'Delivered', 'Returned'].includes(order.orderStatus),
      danger: false,
    },
    {
      label: issue ? order.orderStatus : 'Delivered to customer',
      detail: issue ? 'Order closed with an issue' : order.orderStatus === 'Delivered' ? 'Completed' : 'Awaiting delivery',
      done: order.orderStatus === 'Delivered' || issue,
      danger: issue,
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <OrderStatusBadge status={order.orderStatus} />
        <PaymentStatusBadge status={order.paymentStatus} />
        <Badge tone="neutral">{order.channel}</Badge>
        <Badge tone="neutral">{units} units</Badge>
      </div>

      <div className="rounded-xl border border-line bg-soft p-4">
        <div className="flex items-start gap-3">
          <Avatar name={customer?.name ?? 'Guest'} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-ink">{customer?.name ?? 'Guest customer'}</p>
            <p className="text-[11.5px] text-muted">{customer?.email ?? 'No email available'}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted">
              {customer?.phone ? (
                <span className="flex items-center gap-1">
                  <Phone className="size-3" />
                  {customer.phone}
                </span>
              ) : null}
              {customer?.city ? (
                <span className="flex items-center gap-1">
                  <MapPin className="size-3" />
                  {customer.city}
                </span>
              ) : null}
              <span className="flex items-center gap-1">
                <Mail className="size-3" />
                Customer since {customer ? formatDate(customer.joinedAt) : '—'}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onViewCustomer}
          className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:text-brand-strong"
        >
          View full customer profile
          <ArrowUpRight className="size-3" />
        </button>
      </div>

      <div>
        <h4 className="mb-2 text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">
          Order items
        </h4>
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {order.items.map((item) => (
            <li key={item.productId} className="flex items-center gap-3 bg-surface px-3.5 py-3">
              <ProductThumb category={item.category} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-semibold text-ink">{item.name}</p>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  {item.category} · {item.quantity} × {formatPrice(item.unitPrice)}
                </p>
              </div>
              <p className="shrink-0 text-[12px] font-semibold text-ink tabular">
                {formatCurrency(item.unitPrice * item.quantity, true)}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-line bg-surface p-4">
        <h4 className="mb-3 text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">
          Payment summary
        </h4>
        <dl className="space-y-2 text-[12px]">
          <div className="flex items-center justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="font-medium text-ink tabular">{formatCurrency(subtotal, true)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Discount</dt>
            <dd className="font-medium text-success tabular">
              {order.discount > 0 ? `−${formatCurrency(order.discount, true)}` : '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd className="font-medium text-ink tabular">
              {order.shippingFee === 0 ? 'Free' : formatCurrency(order.shippingFee, true)}
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-line pt-2.5">
            <dt className="text-[12.5px] font-semibold text-ink">Total</dt>
            <dd className="text-[15px] font-bold text-ink tabular">{formatCurrency(order.total, true)}</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-xl border border-line bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">
            Update order
          </h4>
          {hasChanges ? <Badge tone="warning" dot>Unsaved changes</Badge> : <Badge tone="success" dot>Up to date</Badge>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="block text-[11.5px] font-semibold text-muted">Order status</span>
            <select
              value={draftStatus}
              onChange={(event) => onStatusChange(event.target.value as OrderStatus)}
              className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="block text-[11.5px] font-semibold text-muted">Payment status</span>
            <select
              value={draftPayment}
              onChange={(event) => onPaymentChange(event.target.value as PaymentStatus)}
              className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
            >
              {paymentOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Button variant="primary" className="mt-3 w-full" onClick={onSave} disabled={!hasChanges}>
          Save changes
        </Button>
      </div>

      <div>
        <h4 className="mb-2 text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">
          Fulfilment timeline
        </h4>
        <div className="rounded-xl border border-line bg-surface p-4">
          <ol className="space-y-0">
            {steps.map((step, index) => (
              <li key={step.label} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={cn(
                      'grid size-5 shrink-0 place-items-center rounded-full',
                      step.danger
                        ? 'bg-danger-soft text-danger'
                        : step.done
                          ? 'bg-success-soft text-success'
                          : 'bg-soft text-muted ring-1 ring-line',
                    )}
                  >
                    {step.done ? <CheckCircle2 className="size-3.5" /> : <Circle className="size-3" />}
                  </span>
                  {index < steps.length - 1 ? <span className="my-0.5 h-7 w-px bg-line" /> : null}
                </div>
                <div className="pb-2">
                  <p className={cn('text-[11.5px] font-semibold', step.danger ? 'text-danger' : 'text-ink')}>
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-line bg-soft px-3.5 py-3 text-[11.5px] text-muted">
        {issue ? (
          <>
            <AlertTriangle className="size-3.5 shrink-0 text-danger" />
            This order is closed with an issue. Refunds are reflected in revenue reporting.
          </>
        ) : (
          <>
            <Truck className="size-3.5 shrink-0 text-brand" />
            Status changes are applied instantly. Revenue and KPI reporting refreshes across the workspace.
          </>
        )}
      </div>
    </div>
  )
}
