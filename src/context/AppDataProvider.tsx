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
import { categories as mockCategories, mockCustomers, mockOrders, mockProducts } from '../data/mockData'

export interface ProductInput {
  name: string
  sku: string
  category: Product['category']
  price: number
  cost: number
  stock: number
  status: ProductStatus
}

interface AppDataContextValue {
  products: Product[]
  orders: Order[]
  customers: Customer[]
  categories: Category[]
  isLoading: boolean
  addProduct: (input: ProductInput) => void
  updateProduct: (id: string, input: ProductInput) => void
  deleteProduct: (id: string) => void
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
  updatePaymentStatus: (orderId: string, status: PaymentStatus) => void
  resetData: () => void
}

const AppDataContext = createContext<AppDataContextValue | null>(null)

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(mockProducts)
  const [orders, setOrders] = useState<Order[]>(mockOrders)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setIsLoading(false), 550)
    return () => window.clearTimeout(timer)
  }, [])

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

  const resetData = useCallback(() => {
    setProducts(mockProducts)
    setOrders(mockOrders)
  }, [])

  const value = useMemo<AppDataContextValue>(
    () => ({
      products,
      orders,
      customers: mockCustomers,
      categories: mockCategories,
      isLoading,
      addProduct,
      updateProduct,
      deleteProduct,
      updateOrderStatus,
      updatePaymentStatus,
      resetData,
    }),
    [
      products,
      orders,
      isLoading,
      addProduct,
      updateProduct,
      deleteProduct,
      updateOrderStatus,
      updatePaymentStatus,
      resetData,
    ],
  )

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext)
  if (!context) throw new Error('useAppData must be used inside AppDataProvider')
  return context
}
