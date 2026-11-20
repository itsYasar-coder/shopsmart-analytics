import type {
  Category,
  Customer,
  Order,
  Product,
  ReportConfig,
  ReportKind,
} from '../types'
import {
  buildSeries,
  computeCategoryPerformance,
  computeCustomerStats,
  computeKpis,
  computeProductPerformance,
  isRevenueOrder,
} from './analytics'
import { formatCurrency, formatNumber, formatPercent, formatShare } from './format'
import { formatDate } from './date'

export const reportOptions: {
  kind: ReportKind
  title: string
  description: string
  icon: 'sales' | 'monthly' | 'products' | 'categories' | 'customers'
}[] = [
  {
    kind: 'sales',
    title: 'Sales summary',
    description: 'Revenue, profit and orders by period',
    icon: 'sales',
  },
  {
    kind: 'monthly',
    title: 'Monthly performance',
    description: 'Month-over-month growth and margins',
    icon: 'monthly',
  },
  {
    kind: 'products',
    title: 'Product performance',
    description: 'Best sellers ranked by revenue',
    icon: 'products',
  },
  {
    kind: 'categories',
    title: 'Category report',
    description: 'Revenue contribution by category',
    icon: 'categories',
  },
  {
    kind: 'customers',
    title: 'Customer report',
    description: 'Spend and loyalty by customer',
    icon: 'customers',
  },
]

const reportTitles: Record<ReportKind, { title: string; description: string }> = {
  sales: {
    title: 'Sales Summary Report',
    description: 'Consolidated sales performance for the selected period',
  },
  monthly: {
    title: 'Monthly Performance Report',
    description: 'Month-over-month revenue, margin and order growth',
  },
  products: {
    title: 'Product Performance Report',
    description: 'Product-level units, revenue and profitability',
  },
  categories: {
    title: 'Category Performance Report',
    description: 'Category revenue contribution and product mix',
  },
  customers: {
    title: 'Customer Insights Report',
    description: 'Customer lifetime spend and loyalty segmentation',
  },
}

export const generateReport = (
  kind: ReportKind,
  start: string,
  end: string,
  orders: Order[],
  products: Product[],
  customers: Customer[],
  categories: Category[],
): ReportConfig => {
  const filtered = orders.filter((order) => {
    const key = order.date.slice(0, 10)
    return isRevenueOrder(order) && key >= start && key <= end
  })
  const kpis = computeKpis(filtered)
  const base = reportTitles[kind]
  const summary = [
    { label: 'Total revenue', value: formatCurrency(kpis.revenue) },
    { label: 'Net profit', value: formatCurrency(kpis.profit) },
    { label: 'Orders', value: formatNumber(kpis.orders) },
    { label: 'Avg. order value', value: formatCurrency(kpis.aov, true) },
  ]

  if (kind === 'sales' || kind === 'monthly') {
    const series = buildSeries(filtered, start, end, 'month')
    if (kind === 'sales') {
      return {
        kind,
        ...base,
        description: `${base.description} · ${formatDate(start)} – ${formatDate(end)}`,
        columns: [
          { key: 'period', label: 'Period' },
          { key: 'orders', label: 'Orders', align: 'right' },
          { key: 'units', label: 'Units', align: 'right' },
          { key: 'revenue', label: 'Revenue', align: 'right' },
          { key: 'profit', label: 'Profit', align: 'right' },
          { key: 'aov', label: 'Avg. order', align: 'right' },
        ],
        rows: series.map((point) => ({
          period: point.fullLabel,
          orders: formatNumber(point.orders),
          units: formatNumber(point.units),
          revenue: formatCurrency(point.revenue),
          profit: formatCurrency(point.profit),
          aov: formatCurrency(point.aov, true),
        })),
        summary,
      }
    }

    return {
      kind,
      ...base,
      description: `${base.description} · ${formatDate(start)} – ${formatDate(end)}`,
      columns: [
        { key: 'period', label: 'Month' },
        { key: 'orders', label: 'Orders', align: 'right' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
        { key: 'profit', label: 'Profit', align: 'right' },
        { key: 'margin', label: 'Margin', align: 'right' },
        { key: 'growth', label: 'Growth', align: 'right' },
      ],
      rows: series.map((point, index) => {
        const previous = series[index - 1]?.revenue ?? 0
        const growth = previous > 0 ? ((point.revenue - previous) / previous) * 100 : 0
        return {
          period: point.fullLabel,
          orders: formatNumber(point.orders),
          revenue: formatCurrency(point.revenue),
          profit: formatCurrency(point.profit),
          margin: formatShare(point.revenue > 0 ? (point.profit / point.revenue) * 100 : 0),
          growth: index === 0 ? '—' : formatPercent(growth),
        }
      }),
      summary,
    }
  }

  if (kind === 'products') {
    const performance = computeProductPerformance(filtered).slice(0, 30)
    const totalRevenue = performance.reduce((sum, product) => sum + product.revenue, 0)
    return {
      kind,
      ...base,
      description: `${base.description} · ${formatDate(start)} – ${formatDate(end)}`,
      columns: [
        { key: 'product', label: 'Product' },
        { key: 'category', label: 'Category' },
        { key: 'units', label: 'Units', align: 'right' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
        { key: 'profit', label: 'Profit', align: 'right' },
        { key: 'share', label: 'Share', align: 'right' },
      ],
      rows: performance.map((product) => ({
        product: product.name,
        category: product.category,
        units: formatNumber(product.units),
        revenue: formatCurrency(product.revenue),
        profit: formatCurrency(product.profit),
        share: formatShare(totalRevenue > 0 ? (product.revenue / totalRevenue) * 100 : 0),
      })),
      summary,
    }
  }

  if (kind === 'categories') {
    const performance = computeCategoryPerformance(filtered, products, categories)
    return {
      kind,
      ...base,
      description: `${base.description} · ${formatDate(start)} – ${formatDate(end)}`,
      columns: [
        { key: 'category', label: 'Category' },
        { key: 'products', label: 'Products', align: 'right' },
        { key: 'units', label: 'Units', align: 'right' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
        { key: 'profit', label: 'Profit', align: 'right' },
        { key: 'share', label: 'Share', align: 'right' },
      ],
      rows: performance.map((category) => ({
        category: category.name,
        products: formatNumber(category.products),
        units: formatNumber(category.units),
        revenue: formatCurrency(category.revenue),
        profit: formatCurrency(category.profit),
        share: formatShare(category.share),
      })),
      summary,
    }
  }

  const stats = computeCustomerStats(orders, customers, {
    preset: 'all',
    start,
    end,
    label: '',
  })
    .filter((customer) => customer.ordersInRange > 0)
    .slice(0, 30)

  return {
    kind,
    ...base,
    description: `${base.description} · ${formatDate(start)} – ${formatDate(end)}`,
    columns: [
      { key: 'customer', label: 'Customer' },
      { key: 'city', label: 'City' },
      { key: 'orders', label: 'Orders', align: 'right' },
      { key: 'spend', label: 'Spend', align: 'right' },
      { key: 'avg', label: 'Avg. order', align: 'right' },
      { key: 'segment', label: 'Segment' },
    ],
    rows: stats.map((customer) => ({
      customer: customer.name,
      city: customer.city,
      orders: formatNumber(customer.ordersInRange),
      spend: formatCurrency(customer.spentInRange),
      avg: formatCurrency(customer.ordersInRange > 0 ? customer.spentInRange / customer.ordersInRange : 0, true),
      segment: customer.segment,
    })),
    summary,
  }
}
