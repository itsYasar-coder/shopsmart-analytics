import type {
  Category,
  CategoryPerformance,
  Customer,
  CustomerStat,
  DateRange,
  Granularity,
  KpiGrowth,
  KpiSet,
  KpiSummary,
  Order,
  Product,
  ProductPerformance,
  SeriesPoint,
} from '../types'
import {
  addDays,
  addMonths,
  diffDays,
  formatDate,
  formatMonth,
  getPreviousRange,
  isWithinRange,
  monthKey,
  parseDate,
  toDateKey,
} from './date'
import { growthFrom } from './format'

export interface ComparisonPoint extends SeriesPoint {
  previousRevenue: number
  previousProfit: number
  previousOrders: number
  previousUnits: number
}

export const isRevenueOrder = (order: Order): boolean =>
  order.orderStatus !== 'Cancelled' &&
  order.orderStatus !== 'Returned' &&
  order.paymentStatus !== 'Failed' &&
  order.paymentStatus !== 'Refunded'

export const getOrderCost = (order: Order): number =>
  order.items.reduce((sum, item) => sum + item.unitCost * item.quantity, 0)

export const getOrderProfit = (order: Order): number => order.total - getOrderCost(order)

const getMerchandiseNet = (order: Order): number => Math.max(0, order.total - order.shippingFee)

export const filterOrdersByRange = (orders: Order[], range: DateRange): Order[] =>
  orders.filter(
    (order) =>
      isWithinRange(order.date, range.start, range.end),
  )

export const computeKpis = (orders: Order[]): KpiSet => {
  const valid = orders.filter(isRevenueOrder)
  const revenue = valid.reduce((sum, order) => sum + order.total, 0)
  const profit = valid.reduce((sum, order) => sum + getOrderProfit(order), 0)
  const units = valid.reduce(
    (sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0,
  )
  const customers = new Set(valid.map((order) => order.customerId)).size
  const orderCount = valid.length

  return {
    revenue,
    orders: orderCount,
    units,
    profit,
    aov: orderCount > 0 ? revenue / orderCount : 0,
    customers,
  }
}

const computeGrowth = (previous: KpiSet, current: KpiSet): KpiGrowth => ({
  revenue: growthFrom(previous.revenue, current.revenue),
  orders: growthFrom(previous.orders, current.orders),
  units: growthFrom(previous.units, current.units),
  profit: growthFrom(previous.profit, current.profit),
  aov: growthFrom(previous.aov, current.aov),
  customers: growthFrom(previous.customers, current.customers),
})

export const computeKpiSummary = (orders: Order[], range: DateRange): KpiSummary => {
  const currentOrders = filterOrdersByRange(orders, range)
  const previousRange = getPreviousRange(range)
  const previousOrders = orders.filter((order) =>
    isWithinRange(order.date, previousRange.start, previousRange.end),
  )
  const current = computeKpis(currentOrders)
  const previous = computeKpis(previousOrders)

  return { current, previous, growth: computeGrowth(previous, current) }
}

interface EmptySeriesPoint {
  key: string
  label: string
  fullLabel: string
}

const createBuckets = (
  startValue: string,
  endValue: string,
  granularity: Granularity,
): EmptySeriesPoint[] => {
  const start = parseDate(startValue)
  const end = parseDate(endValue)
  const buckets: EmptySeriesPoint[] = []

  if (granularity === 'day') {
    for (let date = start; date <= end; date = addDays(date, 1)) {
      buckets.push({
        key: toDateKey(date),
        label: formatDate(date, false),
        fullLabel: formatDate(date),
      })
    }
    return buckets
  }

  if (granularity === 'week') {
    let cursor = start
    while (cursor <= end) {
      const finish = addDays(cursor, 6)
      buckets.push({
        key: `week-${buckets.length}`,
        label: formatDate(cursor, false),
        fullLabel: `${formatDate(cursor, false)} – ${formatDate(finish > end ? end : finish, false)}`,
      })
      cursor = addDays(cursor, 7)
    }
    return buckets
  }

  if (granularity === 'month') {
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1)
    const last = new Date(end.getFullYear(), end.getMonth(), 1)
    while (cursor <= last) {
      buckets.push({
        key: monthKey(cursor),
        label: formatMonth(cursor, buckets.length > 12),
        fullLabel: new Intl.DateTimeFormat('en-US', {
          month: 'long',
          year: 'numeric',
        }).format(cursor),
      })
      cursor.setMonth(cursor.getMonth() + 1)
    }
    return buckets
  }

  for (let year = start.getFullYear(); year <= end.getFullYear(); year += 1) {
    buckets.push({
      key: String(year),
      label: String(year),
      fullLabel: `Year ${year}`,
    })
  }
  return buckets
}

const bucketIndexForOrder = (
  order: Order,
  granularity: Granularity,
  buckets: EmptySeriesPoint[],
  start: Date,
): number => {
  if (granularity === 'day') {
    return buckets.findIndex((bucket) => bucket.key === order.date.slice(0, 10))
  }
  if (granularity === 'week') {
    const offset = diffDays(start, parseDate(order.date)) - 1
    return Math.min(buckets.length - 1, Math.floor(offset / 7))
  }
  if (granularity === 'month') {
    return buckets.findIndex((bucket) => bucket.key === monthKey(order.date))
  }
  return buckets.findIndex((bucket) => bucket.key === String(new Date(order.date).getFullYear()))
}

export const buildSeries = (
  orders: Order[],
  startValue: string,
  endValue: string,
  granularity: Granularity,
): SeriesPoint[] => {
  const start = parseDate(startValue)
  const buckets = createBuckets(startValue, endValue, granularity)
  const points: SeriesPoint[] = buckets.map((bucket) => ({
    label: bucket.label,
    fullLabel: bucket.fullLabel,
    revenue: 0,
    profit: 0,
    orders: 0,
    units: 0,
    aov: 0,
  }))

  for (const order of orders) {
    if (!isWithinRange(order.date, startValue, endValue) || !isRevenueOrder(order)) continue
    const index = bucketIndexForOrder(order, granularity, buckets, start)
    if (index < 0) continue
    const point = points[index]
    point.revenue += order.total
    point.profit += getOrderProfit(order)
    point.orders += 1
    point.units += order.items.reduce((sum, item) => sum + item.quantity, 0)
  }

  for (const point of points) {
    point.aov = point.orders > 0 ? point.revenue / point.orders : 0
  }

  return points
}

export const buildComparisonSeries = (
  orders: Order[],
  range: DateRange,
  granularity: Granularity,
): ComparisonPoint[] => {
  const current = buildSeries(orders, range.start, range.end, granularity)
  const previousRange = getPreviousRange(range)
  const previous = buildSeries(orders, previousRange.start, previousRange.end, granularity)
  const offset = Math.max(0, previous.length - current.length)

  return current.map((point, index) => {
    const previousPoint = previous[offset + index]
    return {
      ...point,
      previousRevenue: previousPoint?.revenue ?? 0,
      previousProfit: previousPoint?.profit ?? 0,
      previousOrders: previousPoint?.orders ?? 0,
      previousUnits: previousPoint?.units ?? 0,
    }
  })
}

export const computeCategoryPerformance = (
  orders: Order[],
  products: Product[],
  categoryList: Category[],
): CategoryPerformance[] => {
  const totals = new Map<string, CategoryPerformance>()

  for (const category of categoryList) {
    totals.set(category.name, {
      id: category.id,
      name: category.name,
      color: category.color,
      softColor: category.softColor,
      revenue: 0,
      profit: 0,
      units: 0,
      orders: 0,
      products: products.filter((product) => product.category === category.name).length,
      share: 0,
    })
  }

  for (const order of orders) {
    if (!isRevenueOrder(order)) continue
    const merchandiseNet = getMerchandiseNet(order)
    const gross = order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const factor = gross > 0 ? merchandiseNet / gross : 0
    const seen = new Set<string>()

    for (const item of order.items) {
      const entry = totals.get(item.category)
      if (!entry) continue
      const net = item.unitPrice * item.quantity * factor
      entry.revenue += net
      entry.profit += net - item.unitCost * item.quantity
      entry.units += item.quantity
      if (!seen.has(item.category)) {
        entry.orders += 1
        seen.add(item.category)
      }
    }
  }

  const totalRevenue = [...totals.values()].reduce((sum, item) => sum + item.revenue, 0)
  return [...totals.values()]
    .map((item) => ({
      ...item,
      share: totalRevenue > 0 ? (item.revenue / totalRevenue) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue)
}

export const computeProductPerformance = (orders: Order[]): ProductPerformance[] => {
  const totals = new Map<string, ProductPerformance>()

  for (const order of orders) {
    if (!isRevenueOrder(order)) continue
    const merchandiseNet = getMerchandiseNet(order)
    const gross = order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const factor = gross > 0 ? merchandiseNet / gross : 0

    for (const item of order.items) {
      const current = totals.get(item.productId) ?? {
        productId: item.productId,
        name: item.name,
        category: item.category,
        revenue: 0,
        profit: 0,
        units: 0,
        orders: 0,
      }
      const net = item.unitPrice * item.quantity * factor
      current.revenue += net
      current.profit += net - item.unitCost * item.quantity
      current.units += item.quantity
      current.orders += 1
      totals.set(item.productId, current)
    }
  }

  return [...totals.values()].sort((a, b) => b.revenue - a.revenue)
}

export const computeCustomerStats = (
  orders: Order[],
  customers: Customer[],
  range?: DateRange,
): CustomerStat[] => {
  const stats = customers
    .map((customer) => {
      const customerOrders = orders.filter((order) => order.customerId === customer.id && isRevenueOrder(order))
      const rangeOrders = range
        ? customerOrders.filter((order) => isWithinRange(order.date, range.start, range.end))
        : customerOrders
      const totalSpent = customerOrders.reduce((sum, order) => sum + order.total, 0)
      const spentInRange = rangeOrders.reduce((sum, order) => sum + order.total, 0)
      const sorted = [...customerOrders].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      )

      return {
        ...customer,
        ordersCount: customerOrders.length,
        totalSpent,
        avgOrder: customerOrders.length > 0 ? totalSpent / customerOrders.length : 0,
        lastOrder: sorted[0]?.date ?? null,
        firstOrder: sorted[sorted.length - 1]?.date ?? null,
        ordersInRange: rangeOrders.length,
        spentInRange,
      }
    })
    .sort((a, b) => b.totalSpent - a.totalSpent)

  // Segments are relative to the store's own customer base rather than fixed
  // thresholds, which keeps them meaningful no matter how the mock data scales.
  const vipCount = Math.max(3, Math.ceil(stats.length * 0.15))

  return stats.map((customer, index) => {
    const isNew =
      customer.firstOrder !== null &&
      range !== undefined &&
      isWithinRange(customer.firstOrder, range.start, range.end)

    const segment: CustomerStat['segment'] =
      index < vipCount && customer.totalSpent > 0
        ? 'VIP'
        : isNew || customer.ordersCount <= 1
          ? 'New'
          : 'Returning'

    return { ...customer, segment }
  })
}

export const computeCustomerMix = (
  customerStats: CustomerStat[],
  range: DateRange,
): { newCustomers: number; returningCustomers: number; active: number; newRevenue: number; returningRevenue: number } => {
  const active = customerStats.filter((customer) => customer.ordersInRange > 0)
  const newCustomers = active.filter(
    (customer) => customer.firstOrder !== null && isWithinRange(customer.firstOrder, range.start, range.end),
  )
  const returning = active.filter(
    (customer) => customer.firstOrder !== null && customer.firstOrder.slice(0, 10) < range.start.slice(0, 10),
  )

  return {
    newCustomers: newCustomers.length,
    returningCustomers: returning.length,
    active: active.length,
    newRevenue: newCustomers.reduce((sum, customer) => sum + customer.spentInRange, 0),
    returningRevenue: returning.reduce((sum, customer) => sum + customer.spentInRange, 0),
  }
}

export const computeChannelPerformance = (orders: Order[]) => {
  const valid = orders.filter(isRevenueOrder)
  const total = valid.reduce((sum, order) => sum + order.total, 0)
  const channels = ['Website', 'Mobile App', 'Marketplace'] as const

  return channels
    .map((channel, index) => {
      const channelOrders = valid.filter((order) => order.channel === channel)
      const revenue = channelOrders.reduce((sum, order) => sum + order.total, 0)
      return {
        name: channel,
        revenue,
        orders: channelOrders.length,
        share: total > 0 ? (revenue / total) * 100 : 0,
        color: ['#2563eb', '#8b5cf6', '#14b8a6'][index],
      }
    })
    .sort((a, b) => b.revenue - a.revenue)
}

export const getMonthlyCustomerSeries = (
  orders: Order[],
  range: DateRange,
): { label: string; newCustomers: number; returningCustomers: number }[] => {
  const months: { label: string; key: string }[] = []
  const start = parseDate(range.start)
  const end = parseDate(range.end)
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1)
  const last = new Date(end.getFullYear(), end.getMonth(), 1)

  while (cursor <= last) {
    months.push({ key: monthKey(cursor), label: formatMonth(cursor, months.length > 11) })
    cursor.setMonth(cursor.getMonth() + 1)
  }

  const firstOrderByCustomer = new Map<string, string>()
  for (const order of orders) {
    if (!isRevenueOrder(order)) continue
    const current = firstOrderByCustomer.get(order.customerId)
    if (!current || order.date < current) firstOrderByCustomer.set(order.customerId, order.date)
  }

  return months.map((month) => {
    const monthStart = `${month.key}-01`
    const monthEnd = toDateKey(
      addDays(addMonths(parseDate(monthStart), 1), -1),
    )
    const activeCustomers = new Set<string>()
    const newCustomers = new Set<string>()

    for (const order of orders) {
      if (!isRevenueOrder(order) || !isWithinRange(order.date, monthStart, monthEnd)) continue
      activeCustomers.add(order.customerId)
      const first = firstOrderByCustomer.get(order.customerId)
      if (first && isWithinRange(first, monthStart, monthEnd)) newCustomers.add(order.customerId)
    }

    return {
      label: month.label,
      newCustomers: newCustomers.size,
      returningCustomers: Math.max(0, activeCustomers.size - newCustomers.size),
    }
  })
}

export const getStatusBreakdown = (orders: Order[]) => {
  const statuses = ['Delivered', 'Shipped', 'Processing', 'Cancelled', 'Returned'] as const
  const colors: Record<(typeof statuses)[number], string> = {
    Delivered: '#16a34a',
    Shipped: '#2563eb',
    Processing: '#f59e0b',
    Cancelled: '#ef4444',
    Returned: '#8b5cf6',
  }
  return statuses.map((status) => ({
    name: status,
    value: orders.filter((order) => order.orderStatus === status).length,
    color: colors[status],
  }))
}

export const getPaymentBreakdown = (orders: Order[]) => {
  const statuses = ['Paid', 'Pending', 'Refunded', 'Failed'] as const
  const colors: Record<(typeof statuses)[number], string> = {
    Paid: '#16a34a',
    Pending: '#f59e0b',
    Refunded: '#8b5cf6',
    Failed: '#ef4444',
  }
  return statuses.map((status) => ({
    name: status,
    value: orders.filter((order) => order.paymentStatus === status).length,
    color: colors[status],
  }))
}

export const filterOrdersBySearch = (orders: Order[], customers: Customer[], query: string): Order[] => {
  const term = query.trim().toLowerCase()
  if (!term) return orders
  const customerMap = new Map(customers.map((customer) => [customer.id, customer.name.toLowerCase()]))

  return orders.filter((order) => {
    const customerName = customerMap.get(order.customerId) ?? ''
    return (
      order.id.toLowerCase().includes(term) ||
      customerName.includes(term) ||
      order.paymentStatus.toLowerCase().includes(term) ||
      order.orderStatus.toLowerCase().includes(term)
    )
  })
}

export const getCustomerOrderHistory = (orders: Order[], customerId: string): Order[] =>
  orders
    .filter((order) => order.customerId === customerId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
