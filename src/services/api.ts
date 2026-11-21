import type { Category, Customer, Order, OrderItem, Product } from '../types'

/**
 * Typed API client for the ShopSmart Express backend.
 *
 * The base URL is public configuration (VITE_API_BASE_URL) — database
 * credentials live only on the server. Requests time out after 8 s and
 * unwrap the backend's { success, data, error } envelope.
 *
 * Mappers target the verified schema (SHOW CREATE TABLE, 2026-11-21):
 *   categories(category_id, category_name, description, created_at)
 *   products(product_id, product_name, sku, category_id, price, cost_price,
 *            stock_quantity, created_at, updated_at)
 *   customers(customer_id, first_name, last_name, email, phone, city,
 *             state, created_at)
 *   orders(order_id, customer_id, order_date, order_status, created_at)
 *   order_items(item_id, order_id, product_id, quantity, unit_price,
 *               unit_cost, created_at)
 *   payments(payment_id, order_id, payment_method, payment_status, amount,
 *            transaction_reference, payment_date, created_at)
 */

const API_BASE: string = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api'

type Row = Record<string, unknown>

async function request<T>(path: string): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    const body: unknown = await response.json().catch(() => null)
    const envelope = (body ?? {}) as {
      success?: boolean
      data?: T
      error?: { code?: string; message?: string }
    }
    if (!response.ok || !envelope.success) {
      throw Object.assign(
        new Error(envelope.error?.message ?? `Request failed with status ${response.status}`),
        { status: response.status, code: envelope.error?.code },
      )
    }
    return envelope.data as T
  } finally {
    window.clearTimeout(timer)
  }
}

const pick = (row: Row, ...keys: string[]): unknown => {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) return row[key]
  }
  return undefined
}

const asString = (value: unknown): string => (value == null ? '' : String(value))

const asNumber = (value: unknown): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * Enum-typed fields pass through exactly as stored in the database so the
 * UI always shows the true value (Badge components render neutral styling
 * for values outside their tone maps). The fallback only applies when the
 * column itself is missing.
 */
const asEnum = <T extends string>(value: unknown, fallback: T): T =>
  value == null ? fallback : (String(value) as T)

/** Presentation-only palette for live categories (the database does not
 *  store colors). Same family as the app's chart colors. */
const CATEGORY_COLORS = ['#2563eb', '#0ea5e9', '#6366f1', '#8b5cf6', '#14b8a6', '#f59e0b']

function iconForCategory(name: string): Category['icon'] {
  if (name.includes('Books')) return 'books'
  if (name.includes('Fashion') || name.includes('Beauty')) return 'fashion'
  if (name.includes('Home') || name.includes('Kitchen')) return 'home'
  return 'electronics'
}

function toCategory(row: Row, index: number): Category {
  const name = asString(pick(row, 'category_name', 'name')) || 'Uncategorised'
  const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length]
  return {
    id: asString(pick(row, 'category_id', 'id')),
    name: name as Category['name'],
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: asString(pick(row, 'description')),
    color,
    softColor: `${color}1F`,
    icon: iconForCategory(name),
  }
}

/**
 * Product status is derived from real stock levels (the database has no
 * product status column): 0 → Out of Stock, ≤ 10 → Low Stock, else Active.
 */
function statusFromStock(stock: number): Product['status'] {
  if (stock === 0) return 'Out of Stock'
  if (stock <= 10) return 'Low Stock'
  return 'Active'
}

function toProduct(row: Row): Product {
  const stock = asNumber(pick(row, 'stock_quantity', 'stock'))
  return {
    id: asString(pick(row, 'product_id', 'id')),
    name: asString(pick(row, 'product_name', 'name')) || 'Unnamed product',
    sku: asString(pick(row, 'sku')),
    category: asString(pick(row, 'category_name', 'category', 'categoryName')) as Category['name'],
    price: asNumber(pick(row, 'price')),
    cost: asNumber(pick(row, 'cost_price', 'cost', 'unit_cost')),
    stock,
    status: statusFromStock(stock),
    createdAt: asString(pick(row, 'created_at', 'createdAt')),
  }
}

function toCustomer(row: Row): Customer {
  const first = asString(pick(row, 'first_name', 'firstName'))
  const last = asString(pick(row, 'last_name', 'lastName'))
  return {
    id: asString(pick(row, 'customer_id', 'id')),
    name: `${first} ${last}`.trim() || 'Unnamed customer',
    email: asString(pick(row, 'email')),
    phone: asString(pick(row, 'phone')),
    city: asString(pick(row, 'city')),
    joinedAt: asString(pick(row, 'created_at', 'joinedAt', 'joined_at')),
  }
}

function toOrderItem(row: Row): OrderItem {
  return {
    productId: asString(pick(row, 'product_id', 'productId')),
    name: asString(pick(row, 'product_name', 'name')) || 'Unknown product',
    category: asString(
      pick(row, 'product_category', 'category_name', 'category', 'categoryName'),
    ) as Category['name'],
    quantity: asNumber(pick(row, 'quantity')),
    unitPrice: asNumber(pick(row, 'unit_price', 'unitPrice', 'price')),
    unitCost: asNumber(pick(row, 'unit_cost', 'unitCost', 'cost')),
  }
}

function toOrder(row: Row, items: OrderItem[]): Order {
  return {
    id: asString(pick(row, 'order_id', 'id')),
    customerId: asString(pick(row, 'customer_id', 'customerId')),
    date: asString(pick(row, 'order_date', 'date', 'created_at')),
    items,
    paymentStatus: asEnum(pick(row, 'payment_status', 'paymentStatus'), 'Pending'),
    orderStatus: asEnum(pick(row, 'order_status', 'orderStatus'), 'Processing'),
    channel: asEnum(pick(row, 'channel'), 'Website'),
    shippingFee: 0,
    discount: 0,
    total: items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
  }
}

export interface EntitySnapshot {
  categories: Category[]
  products: Product[]
  customers: Customer[]
  orders: Order[]
}

/** Fetch the four entity feeds and map raw database rows to app types. */
export async function fetchEntitySnapshot(): Promise<EntitySnapshot> {
  const [categories, products, customers, orders] = await Promise.all([
    request<Row[]>('/entities/categories'),
    request<Row[]>('/entities/products'),
    request<Row[]>('/entities/customers'),
    request<Row[]>('/entities/orders'),
  ])

  return {
    categories: categories.map(toCategory),
    products: products.map(toProduct),
    customers: customers.map(toCustomer),
    orders: orders.map((row) => {
      const itemRows = Array.isArray(row.items) ? (row.items as Row[]) : []
      return toOrder(row, itemRows.map(toOrderItem))
    }),
  }
}
