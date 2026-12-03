import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type {
  Category,
  Customer,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductStatus,
} from '../types'
import {
  categories as mockCategories,
  mockCustomers,
  mockOrders,
  mockProducts,
} from '../data/mockData'
import { fetchEntitySnapshot } from '../services/api'

export interface ProductInput {
  name: string
  sku: string
  category: Product['category']
  price: number
  cost: number
  stock: number
  status: ProductStatus
}

type DataSource = 'live' | 'demo'

interface AppDataContextValue {
  products: Product[]
  orders: Order[]
  customers: Customer[]
  categories: Category[]
  isLoading: boolean
  /** Set when the API cannot be reached (backend down or database down). */
  loadError: string | null
  /** 'live' = rows fetched from the MySQL-backed API; 'demo' = bundled mock data. */
  dataSource: DataSource | null
  addProduct: (input: ProductInput) => void
  updateProduct: (id: string, input: ProductInput) => void
  deleteProduct: (id: string) => void
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
  updatePaymentStatus: (orderId: string, status: PaymentStatus) => void
  resetData: () => void
  retryLoad: () => void
  switchToDemo: () => void
}

const AppDataContext = createContext<AppDataContextValue | null>(null)

/**
 * Application data layer.
 *
 * Live mode loads entities from the Express/MySQL API. The database user is
 * SELECT-only, so create/update/delete mutations stay in session memory —
 * they are labelled as session changes and "Reset data" re-fetches the
 * live snapshot.
 *
 * When the API is unreachable (e.g. a frontend-only deployment on Vercel
 * without a hosted database), the provider automatically loads the demo
 * dataset — the header badge, sidebar and footer always show which source
 * is active, so demo data is clearly labelled and never presented as live.
 * A page refresh re-attempts the live connection.
 */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const [dataSource, setDataSource] = useState<DataSource | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const applySnapshot = useCallback(
    (snapshot: {
      categories: Category[]
      products: Product[]
      customers: Customer[]
      orders: Order[]
    }, source: DataSource) => {
      setCategories(snapshot.categories)
      setProducts(snapshot.products)
      setCustomers(snapshot.customers)
      setOrders(snapshot.orders)
      setDataSource(source)
      setLoadError(null)
    },
    [],
  )

  const loadLive = useCallback(async (): Promise<boolean> => {
    setIsLoading(true)
    try {
      const snapshot = await fetchEntitySnapshot()
      applySnapshot(snapshot, 'live')
      return true
    } catch (error) {
      setLoadError(
        error instanceof Error && error.message
          ? error.message
          : 'The API did not respond. Check that the backend is running.',
      )
      return false
    } finally {
      setIsLoading(false)
    }
  }, [applySnapshot])

  const loadDemo = useCallback(() => {
    setIsLoading(true)
    setCategories(mockCategories)
    setProducts(mockProducts)
    setCustomers(mockCustomers)
    setOrders(mockOrders)
    setDataSource('demo')
    setIsLoading(false)
  }, [])

  // Load live data from the API first. When the backend is unreachable
  // (e.g. a frontend-only deployment without a hosted database), fall back
  // automatically to the clearly-labelled demo dataset — the header badge,
  // sidebar and footer always show which source is active, so demo data is
  // never presented as live. A refresh re-attempts the live connection.
  useEffect(() => {
    void (async () => {
      const connected = await loadLive()
      if (!connected) loadDemo()
    })()
  }, [loadLive, loadDemo])

  const retryLoad = useCallback(() => {
    void (async () => {
      const connected = await loadLive()
      if (!connected) loadDemo()
    })()
  }, [loadLive, loadDemo])

  const switchToDemo = useCallback(() => {
    // The user explicitly chose the demo dataset, so dismiss the API banner.
    setLoadError(null)
    loadDemo()
  }, [loadDemo])

  const resetData = useCallback(() => {
    if (dataSource === 'demo') loadDemo()
    else void loadLive()
  }, [dataSource, loadDemo, loadLive])

  // Session-only mutations: the database user is SELECT-only, so these
  // changes live in memory for this session and reset on re-fetch.
  const addProduct = useCallback((input: ProductInput) => {
    setProducts((current) => {
      const nextNumber =
        current.reduce((max, product) => {
          const numeric = Number(product.id.replace('PRD-', ''))
          return Number.isFinite(numeric) ? Math.max(max, numeric) : max
        }, 0) + 1
      const product: Product = {
        ...input,
        id: `PRD-${String(nextNumber).padStart(3, '0')}`,
        createdAt: new Date().toISOString().slice(0, 10),
      }
      return [product, ...current]
    })
  }, [])

  const updateProduct = useCallback((id: string, input: ProductInput) => {
    setProducts((current) =>
      current.map((product) => (product.id === id ? { ...product, ...input } : product)),
    )
  }, [])

  const deleteProduct = useCallback((id: string) => {
    setProducts((current) => current.filter((product) => product.id !== id))
  }, [])

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setOrders((current) =>
      current.map((order) => (order.id === orderId ? { ...order, orderStatus: status } : order)),
    )
  }, [])

  const updatePaymentStatus = useCallback((orderId: string, status: PaymentStatus) => {
    setOrders((current) =>
      current.map((order) => (order.id === orderId ? { ...order, paymentStatus: status } : order)),
    )
  }, [])

  const value = useMemo<AppDataContextValue>(
    () => ({
      products,
      orders,
      customers,
      categories,
      isLoading,
      loadError,
      dataSource,
      addProduct,
      updateProduct,
      deleteProduct,
      updateOrderStatus,
      updatePaymentStatus,
      resetData,
      retryLoad,
      switchToDemo,
    }),
    [
      products,
      orders,
      customers,
      categories,
      isLoading,
      loadError,
      dataSource,
      addProduct,
      updateProduct,
      deleteProduct,
      updateOrderStatus,
      updatePaymentStatus,
      resetData,
      retryLoad,
      switchToDemo,
    ],
  )

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext)
  if (!context) throw new Error('useAppData must be used inside AppDataProvider')
  return context
}
