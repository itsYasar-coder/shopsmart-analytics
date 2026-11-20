import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  CornerDownLeft,
  Layers,
  LayoutDashboard,
  Package,
  Search,
  ShoppingCart,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import { useAppData } from '../../context/AppDataProvider'
import { formatCurrency } from '../../lib/format'
import { Avatar } from '../ui/Avatar'
import { getPageMeta } from '../../config/navigation'

interface GlobalSearchProps {
  open: boolean
  onClose: () => void
}

export function GlobalSearch({ open, onClose }: GlobalSearchProps) {
  const { products, orders, customers } = useAppData()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = previous
      document.removeEventListener('keydown', handleKey)
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  const term = query.trim().toLowerCase()

  const results = useMemo(() => {
    if (!term) return { products: [], orders: [], customers: [] }
    const customerMap = new Map(customers.map((customer) => [customer.id, customer]))
    return {
      products: products
        .filter(
          (product) =>
            product.name.toLowerCase().includes(term) ||
            product.sku.toLowerCase().includes(term) ||
            product.category.toLowerCase().includes(term),
        )
        .slice(0, 3),
      orders: orders
        .filter(
          (order) =>
            order.id.toLowerCase().includes(term) ||
            (customerMap.get(order.customerId)?.name.toLowerCase().includes(term) ?? false),
        )
        .slice(0, 3),
      customers: customers
        .filter(
          (customer) =>
            customer.name.toLowerCase().includes(term) ||
            customer.email.toLowerCase().includes(term) ||
            customer.city.toLowerCase().includes(term),
        )
        .slice(0, 3),
    }
  }, [term, products, orders, customers])

  const totalResults = results.products.length + results.orders.length + results.customers.length
  const customerMap = useMemo(() => new Map(customers.map((customer) => [customer.id, customer])), [customers])

  const goTo = (path: string) => {
    onClose()
    navigate(path)
  }

  if (!open) return null

  const quickLinks = [
    { to: '/sales', label: 'Sales Analytics', icon: TrendingUp },
    { to: '/orders', label: 'Orders', icon: ShoppingCart },
    { to: '/customers', label: 'Customers', icon: Users },
    { to: '/categories', label: 'Categories', icon: Layers },
  ]

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-start justify-center px-4 pt-[10vh] sm:pt-[12vh]">
      <div className="absolute inset-0 bg-[#04101f]/60 backdrop-blur-[3px] animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-pop animate-scale-in"
        role="dialog"
        aria-modal="true"
        aria-label="Global search"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4.5 shrink-0 text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && term) {
                if (results.products[0]) goTo(`/products?q=${encodeURIComponent(results.products[0].name)}`)
                else if (results.orders[0]) goTo(`/orders?q=${encodeURIComponent(results.orders[0].id)}`)
                else if (results.customers[0]) goTo(`/customers?q=${encodeURIComponent(results.customers[0].name)}`)
              }
            }}
            placeholder="Search products, orders, customers..."
            className="h-14 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/80"
            aria-label="Search the workspace"
          />
          <kbd className="hidden rounded-md border border-line bg-soft px-1.5 py-0.5 text-[10px] font-semibold text-muted sm:block">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted hover:bg-soft hover:text-ink sm:hidden"
            aria-label="Close search"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {!term ? (
            <div className="p-2">
              <p className="px-2 pb-2 text-[10px] font-semibold tracking-[0.1em] text-muted uppercase">
                Quick navigation
              </p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {quickLinks.map((link) => {
                  const Icon = link.icon
                  return (
                    <button
                      key={link.to}
                      type="button"
                      onClick={() => goTo(link.to)}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-[13px] font-medium text-ink-soft transition-colors hover:bg-soft hover:text-ink"
                    >
                      <span className="grid size-7 place-items-center rounded-lg bg-soft text-muted ring-1 ring-line">
                        <Icon className="size-3.5" />
                      </span>
                      {link.label}
                    </button>
                  )
                })}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-2 pt-3 text-[10.5px] text-muted">
                <span className="flex items-center gap-1">
                  <CornerDownLeft className="size-3" /> Open first result
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-line bg-soft px-1 text-[9px]">⌘</kbd>
                  <kbd className="rounded border border-line bg-soft px-1 text-[9px]">K</kbd>
                  anywhere
                </span>
              </div>
            </div>
          ) : totalResults === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <div className="grid size-11 place-items-center rounded-xl bg-soft text-muted ring-1 ring-line">
                <Search className="size-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-ink">No results for “{query}”</p>
              <p className="mt-1 text-xs text-muted">Try a product name, order ID, or customer name.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {results.products.length > 0 ? (
                <section>
                  <p className="px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.1em] text-muted uppercase">
                    Products
                  </p>
                  {results.products.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => goTo(`/products?q=${encodeURIComponent(product.name)}`)}
                      className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-soft"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                        <Package className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-semibold text-ink">{product.name}</span>
                        <span className="block text-[10.5px] text-muted">
                          {product.category} · {formatCurrency(product.price)}
                        </span>
                      </span>
                      <ArrowUpRight className="size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                  ))}
                </section>
              ) : null}

              {results.orders.length > 0 ? (
                <section>
                  <p className="px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.1em] text-muted uppercase">
                    Orders
                  </p>
                  {results.orders.map((order) => (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => goTo(`/orders?q=${encodeURIComponent(order.id)}`)}
                      className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-soft"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-violet-soft text-violet">
                        <ShoppingCart className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-semibold text-ink">{order.id}</span>
                        <span className="block text-[10.5px] text-muted">
                          {customerMap.get(order.customerId)?.name ?? 'Customer'} · {formatCurrency(order.total)}
                        </span>
                      </span>
                      <ArrowUpRight className="size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                  ))}
                </section>
              ) : null}

              {results.customers.length > 0 ? (
                <section>
                  <p className="px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.1em] text-muted uppercase">
                    Customers
                  </p>
                  {results.customers.map((customer) => (
                    <button
                      key={customer.id}
                      type="button"
                      onClick={() => goTo(`/customers?q=${encodeURIComponent(customer.name)}`)}
                      className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-soft"
                    >
                      <Avatar name={customer.name} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-semibold text-ink">{customer.name}</span>
                        <span className="block text-[10.5px] text-muted">
                          {customer.city} · {customer.email}
                        </span>
                      </span>
                      <ArrowUpRight className="size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                  ))}
                </section>
              ) : null}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line bg-soft px-4 py-2.5">
          <span className="text-[10.5px] text-muted">
            {term ? `${totalResults} result${totalResults === 1 ? '' : 's'} found` : 'Search across your entire store'}
          </span>
          <span className="flex items-center gap-1.5 text-[10px] text-muted">
            <LayoutDashboard className="size-3" />
            {getPageMeta(window.location.pathname).title}
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
