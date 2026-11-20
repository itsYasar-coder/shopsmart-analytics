import type { Category, Customer, Order, OrderItem, Product } from '../types'

/**
 * Typed API client for the ShopSmart Express backend.
 *
 * The base URL is public configuration (VITE_API_BASE_URL) — database
 * credentials live only on the server. Requests time out after 8 s and
 * unwrap the backend's { success, data, error } envelope.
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
 * column itself is missing from the schema. A schema inspection should
 * widen the union types in src/types if the database uses a wider
 * vocabulary than the app currently declares.
 */
const asEnum = <T extends string>(value: unknown, fallback: T): T =>
  value == null ? fallback : (String(value) as T)

function toCategory(row: Row): Category {
  const name = asString(pick(row, 'name', 'title')) || 'Uncategorised'
  return {
    id: asString(pick(row, 'id')),
    name: name as Category['name'],
    slug: asString(pick(row, 'slug')) || name.toLowerCase().replace(/\s+/g, '-'),
    description: asString(pick(row, 'description')),
    color: asString(pick(row, 'color', 'colour')) || '#2563eb',
    softColor: asString(pick(row, 'soft_color', 'softColor', 'soft_colour')) || '#eaf1ff',
    icon: asEnum(pick(row, 'icon'), 'electronics'),
  }
}

function toProduct(row: Row): Product {
  return {
    id: asString(pick(row, 'id')),
    name: asString(pick(row, 'name')) || 'Unnamed product',
    sku: asString(pick(row, 'sku')),
    category: asString(pick(row, 'category_name', 'category', 'categoryName')) as Category['name'],
    price: asNumber(pick(row, 'price')),
    cost: asNumber(pick(row, 'cost_price', 'cost', 'unit_cost')),
    stock: asNumber(pick(row, 'stock')),
    status: asEnum(pick(row, 'status', 'product_status'), 'Active'),
    createdAt: asString(pick(row, 'created_at', 'createdAt')),
  }
}

function toCustomer(row: Row): Customer {
  return {
    id: asString(pick(row, 'id')),
    name: asString(pick(row, 'name')) || 'Unnamed customer',
    email: asString(pick(row, 'email')),
    phone: asString(pick(row, 'phone')),
    city: asString(pick(row, 'city')),
    joinedAt: asString(pick(row, 'joined_at', 'joinedAt', 'created_at', 'createdAt')),
  }
}

function toOrderItem(row: Row): OrderItem {
  return {
    productId: asString(pick(row, 'product_id', 'productId')),
    name: asString(pick(row, 'product_name', 'name')) || 'Unknown product',
    category: asString(pick(row, 'product_category', 'category', 'categoryName')) as Category['name'],
    quantity: asNumber(pick(row, 'quantity')),
    unitPrice: asNumber(pick(row, 'unit_price', 'unitPrice', 'price')),
    unitCost: asNumber(pick(row, 'unit_cost', 'unitCost', 'cost')),
  }
}

function toOrder(row: Row, items: OrderItem[]): Order {
  return {
    id: asString(pick(row, 'id')),
    customerId: asString(pick(row, 'customer_id', 'customerId')),
    date: asString(pick(row, 'order_date', 'date', 'created_at')),
    items,
    paymentStatus: asEnum(pick(row, 'payment_status', 'paymentStatus'), 'Pending'),
    orderStatus: asEnum(pick(row, 'order_status', 'orderStatus'), 'Processing'),
    channel: asEnum(pick(row, 'channel'), 'Website'),
    shippingFee: asNumber(pick(row, 'shipping_fee', 'shippingFee')),
    discount: asNumber(pick(row, 'discount')),
    total: asNumber(pick(row, 'total', 'amount')),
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
