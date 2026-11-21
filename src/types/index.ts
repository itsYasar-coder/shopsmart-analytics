// CategoryName mirrors the shopsmart_analytics.categories table
// (verified via SHOW CREATE TABLE / SELECT 2026-11-21).
export type CategoryName =
  | 'Electronics'
  | 'Fashion'
  | 'Home Appliances'
  | 'Home & Kitchen'
  | 'Books'
  | 'Sports & Fitness'
  | 'Beauty & Personal Care'

export type ProductStatus = 'Active' | 'Low Stock' | 'Out of Stock' | 'Draft'

// PaymentStatus mirrors the payments.payment_status CHECK constraint
// ('Successful' is the database term for a completed payment).
export type PaymentStatus = 'Paid' | 'Successful' | 'Pending' | 'Refunded' | 'Failed'

// OrderStatus mirrors the orders.order_status CHECK constraint
// ('Pending' is a database status that live orders can carry).
export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Returned'

export type SalesChannel = 'Website' | 'Mobile App' | 'Marketplace'

export type CustomerSegment = 'New' | 'Returning' | 'VIP'

export interface Category {
  id: string
  name: CategoryName
  slug: string
  description: string
  color: string
  softColor: string
  icon: 'electronics' | 'fashion' | 'home' | 'books'
}

export interface Product {
  id: string
  name: string
  sku: string
  category: CategoryName
  price: number
  cost: number
  stock: number
  status: ProductStatus
  createdAt: string
}

export interface OrderItem {
  productId: string
  name: string
  category: CategoryName
  quantity: number
  unitPrice: number
  unitCost: number
}

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  city: string
  joinedAt: string
}

export interface Order {
  id: string
  customerId: string
  date: string
  items: OrderItem[]
  paymentStatus: PaymentStatus
  orderStatus: OrderStatus
  channel: SalesChannel
  shippingFee: number
  discount: number
  total: number
}

export type RangePreset = '7d' | '30d' | '90d' | '12m' | 'ytd' | 'all'

export interface DateRange {
  preset: RangePreset
  start: string
  end: string
  label: string
}

export type Granularity = 'day' | 'week' | 'month' | 'year'

export interface SeriesPoint {
  label: string
  fullLabel: string
  revenue: number
  profit: number
  orders: number
  units: number
  aov: number
}

export interface KpiSet {
  revenue: number
  orders: number
  units: number
  profit: number
  aov: number
  customers: number
}

export interface KpiGrowth {
  revenue: number
  orders: number
  units: number
  profit: number
  aov: number
  customers: number
}

export interface KpiSummary {
  current: KpiSet
  previous: KpiSet
  growth: KpiGrowth
}

export interface CategoryPerformance {
  id: string
  name: CategoryName
  color: string
  softColor: string
  revenue: number
  profit: number
  units: number
  orders: number
  products: number
  share: number
}

export interface ProductPerformance {
  productId: string
  name: string
  category: CategoryName
  revenue: number
  profit: number
  units: number
  orders: number
}

export interface CustomerStat extends Customer {
  ordersCount: number
  totalSpent: number
  avgOrder: number
  lastOrder: string | null
  firstOrder: string | null
  segment: CustomerSegment
  ordersInRange: number
  spentInRange: number
}

export interface ReportColumn {
  key: string
  label: string
  align?: 'left' | 'right'
}

export interface ReportRow {
  [key: string]: string | number
}

export type ReportKind = 'sales' | 'monthly' | 'products' | 'categories' | 'customers'

export interface ReportConfig {
  kind: ReportKind
  title: string
  description: string
  columns: ReportColumn[]
  rows: ReportRow[]
  summary: { label: string; value: string }[]
}

export interface NotificationItem {
  id: string
  title: string
  description: string
  time: string
  icon: 'order' | 'stock' | 'customer' | 'report'
  unread: boolean
}

export interface DashboardPreferences {
  defaultRange: RangePreset
  compactNumbers: boolean
  showComparison: boolean
  emailReports: boolean
  lowStockAlerts: boolean
  newOrderAlerts: boolean
}
