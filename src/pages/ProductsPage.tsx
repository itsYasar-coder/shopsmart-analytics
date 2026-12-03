import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Boxes,
  CircleDollarSign,
  Package,
  PackageX,
  Pencil,
  Plus,
  Search,
  Trash2,
  Warehouse,
} from 'lucide-react'
import { useAppData } from '../context/AppDataProvider'
import type { ProductInput } from '../context/AppDataProvider'
import { useDateRange } from '../context/DateRangeProvider'
import { useKpiFormat } from '../hooks/useKpiFormat'
import { useToast } from '../context/ToastProvider'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { SelectInput, TextInput } from '../components/ui/Input'
import { Badge, ProductStatusBadge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import { ProductThumb } from '../components/ui/ProductThumb'
import { EmptyState } from '../components/ui/EmptyState'
import { Pagination } from '../components/ui/Pagination'
import { Table, TBody, Td, Th, THead, Tr } from '../components/ui/Table'
import { StatCard } from '../components/ui/StatCard'
import { StatSkeleton, TableSkeleton } from '../components/ui/Skeleton'
import { formatCurrency, formatNumber, formatPrice } from '../lib/format'
import { computeProductPerformance, filterOrdersByRange } from '../lib/analytics'
import type { CategoryName, Product, ProductStatus } from '../types'

const categoryOptions: CategoryName[] = [
  'Electronics',
  'Fashion',
  'Home Appliances',
  'Home & Kitchen',
  'Books',
  'Sports & Fitness',
  'Beauty & Personal Care',
]
const statusOptions: ProductStatus[] = ['Active', 'Low Stock', 'Out of Stock', 'Draft']

const PAGE_SIZE = 8

type SortKey = 'revenue' | 'units' | 'price' | 'stock' | 'name'

interface ProductRow extends Product {
  displayStatus: ProductStatus
  units: number
  revenue: number
}

interface ProductFormState {
  name: string
  sku: string
  category: CategoryName
  price: string
  cost: string
  stock: string
  status: ProductStatus
}

const emptyForm: ProductFormState = {
  name: '',
  sku: '',
  category: 'Electronics',
  price: '',
  cost: '',
  stock: '',
  status: 'Active',
}

const deriveStatus = (product: Product): ProductStatus => {
  if (product.status === 'Draft') return 'Draft'
  if (product.stock <= 0) return 'Out of Stock'
  if (product.stock <= 20) return 'Low Stock'
  return 'Active'
}

export function ProductsPage() {
  const { products, orders, categories, isLoading, addProduct, updateProduct, deleteProduct } = useAppData()
  const { range } = useDateRange()
  const kpi = useKpiFormat()
  const { pushToast } = useToast()
  const [searchParams] = useSearchParams()

  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryName>(() => {
    const category = searchParams.get('category')
    return categoryOptions.includes(category as CategoryName) ? (category as CategoryName) : 'all'
  })
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all')
  const [sortKey, setSortKey] = useState<SortKey>('revenue')
  const [page, setPage] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductFormState>(emptyForm)
  const [errors, setErrors] = useState<Partial<Record<keyof ProductFormState, string>>>({})
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null)

  useEffect(() => {
    const nextQuery = searchParams.get('q')
    const nextCategory = searchParams.get('category')
    if (nextQuery !== null) setQuery(nextQuery)
    if (nextCategory && categoryOptions.includes(nextCategory as CategoryName)) {
      setCategoryFilter(nextCategory as CategoryName)
    }
  }, [searchParams])

  const rangeOrders = useMemo(() => filterOrdersByRange(orders, range), [orders, range])
  const performance = useMemo(() => computeProductPerformance(rangeOrders), [rangeOrders])
  const performanceMap = useMemo(
    () => new Map(performance.map((item) => [item.productId, item])),
    [performance],
  )

  const rows = useMemo<ProductRow[]>(() => {
    const term = query.trim().toLowerCase()
    return products
      .map((product) => ({
        ...product,
        displayStatus: deriveStatus(product),
        units: performanceMap.get(product.id)?.units ?? 0,
        revenue: performanceMap.get(product.id)?.revenue ?? 0,
      }))
      .filter((product) => {
        if (term && !`${product.name} ${product.sku} ${product.category}`.toLowerCase().includes(term)) return false
        if (categoryFilter !== 'all' && product.category !== categoryFilter) return false
        if (statusFilter !== 'all' && product.displayStatus !== statusFilter) return false
        return true
      })
      .sort((a, b) => {
        switch (sortKey) {
          case 'revenue':
            return b.revenue - a.revenue
          case 'units':
            return b.units - a.units
          case 'price':
            return b.price - a.price
          case 'stock':
            return b.stock - a.stock
          default:
            return a.name.localeCompare(b.name)
        }
      })
  }, [products, performanceMap, query, categoryFilter, statusFilter, sortKey])

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const pagedRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    setPage(1)
  }, [query, categoryFilter, statusFilter, sortKey])

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  const inventoryValue = products.reduce((sum, product) => sum + product.price * product.stock, 0)
  const lowStock = products.filter((product) => deriveStatus(product) === 'Low Stock').length
  const outOfStock = products.filter((product) => deriveStatus(product) === 'Out of Stock').length

  const openAddModal = () => {
    setEditingProduct(null)
    setForm(emptyForm)
    setErrors({})
    setFormOpen(true)
  }

  const openEditModal = (product: Product) => {
    setEditingProduct(product)
    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      price: String(product.price),
      cost: String(product.cost),
      stock: String(product.stock),
      status: product.status,
    })
    setErrors({})
    setFormOpen(true)
  }

  const handleSave = () => {
    const nextErrors: Partial<Record<keyof ProductFormState, string>> = {}
    const price = Number(form.price)
    const cost = Number(form.cost)
    const stock = Number(form.stock)

    if (form.name.trim().length < 2) nextErrors.name = 'Enter a product name (at least 2 characters).'
    if (!form.sku.trim()) nextErrors.sku = 'SKU is required.'
    else if (
      products.some(
        (product) =>
          product.sku.toLowerCase() === form.sku.trim().toLowerCase() && product.id !== editingProduct?.id,
      )
    ) {
      nextErrors.sku = 'This SKU is already used by another product.'
    }
    if (!Number.isFinite(price) || price <= 0) nextErrors.price = 'Price must be greater than zero.'
    if (!Number.isFinite(cost) || cost < 0) nextErrors.cost = 'Cost cannot be negative.'
    else if (Number.isFinite(price) && cost >= price) nextErrors.cost = 'Cost must be lower than the selling price.'
    if (!Number.isInteger(stock) || stock < 0) nextErrors.stock = 'Stock must be a whole number of 0 or more.'

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const input: ProductInput = {
      name: form.name.trim(),
      sku: form.sku.trim().toUpperCase(),
      category: form.category,
      price,
      cost,
      stock,
      status: form.status,
    }

    if (editingProduct) {
      updateProduct(editingProduct.id, input)
      pushToast('Product updated', {
        description: `${input.name} was saved successfully.`,
        variant: 'success',
      })
    } else {
      addProduct(input)
      pushToast('Product added', {
        description: `${input.name} is now part of your catalog.`,
        variant: 'success',
      })
    }

    setFormOpen(false)
  }

  const handleDelete = () => {
    if (!deletingProduct) return
    deleteProduct(deletingProduct.id)
    pushToast('Product deleted', {
      description: `${deletingProduct.name} was removed. Historical orders are unchanged.`,
      variant: 'info',
    })
    setDeletingProduct(null)
  }

  const clearFilters = () => {
    setQuery('')
    setCategoryFilter('all')
    setStatusFilter('all')
    setSortKey('revenue')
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
              Catalog management
            </Badge>
            <span className="text-[11.5px] font-medium text-muted">
              {products.length} products · {categories.length} categories
            </span>
          </div>
        }
        title="Product catalog"
        description={`Manage pricing, stock and catalog health. Sales figures reflect ${range.label.split('·')[1]?.trim()}.`}
        actions={
          <Button variant="primary" onClick={openAddModal}>
            <Plus className="size-3.5" />
            Add product
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Products"
          value={kpi.count(products.length)}
          icon={Package}
          iconClassName="bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-500/15"
          hint={`${categories.length} active categories`}
        />
        <StatCard
          label="Inventory Value"
          value={kpi.money(inventoryValue)}
          icon={Warehouse}
          iconClassName="bg-violet-50 text-violet-600 ring-violet-100 dark:bg-violet-500/10 dark:text-violet-400 dark:ring-violet-500/15"
          hint="At current selling price"
        />
        <StatCard
          label="Low Stock"
          value={kpi.count(lowStock)}
          icon={AlertTriangle}
          iconClassName="bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/15"
          hint="20 units or fewer remaining"
        />
        <StatCard
          label="Out of Stock"
          value={kpi.count(outOfStock)}
          icon={PackageX}
          iconClassName="bg-rose-50 text-rose-600 ring-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/15"
          hint="Needs immediate restocking"
        />
      </section>

      <Card>
        <CardHeader
          title="All products"
          description="Search, filter and manage your complete catalog"
          action={
            <Badge tone="neutral">
              {rows.length} of {products.length}
            </Badge>
          }
        />

        <div className="flex flex-col gap-2.5 border-y border-line bg-soft/60 px-5 py-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1 lg:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by product name, SKU..."
              className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-[12.5px] text-ink shadow-sm transition-all placeholder:text-muted/70 hover:border-line-strong focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
              aria-label="Search products"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as 'all' | CategoryName)}
              className="h-9 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink-soft shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as 'all' | ProductStatus)}
              className="h-9 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink-soft shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <select
              value={sortKey}
              onChange={(event) => setSortKey(event.target.value as SortKey)}
              className="h-9 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink-soft shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
              aria-label="Sort products"
            >
              <option value="revenue">Sort: Revenue</option>
              <option value="units">Sort: Units sold</option>
              <option value="price">Sort: Price</option>
              <option value="stock">Sort: Stock</option>
              <option value="name">Sort: Name</option>
            </select>
            {(query || categoryFilter !== 'all' || statusFilter !== 'all') && (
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

        {pagedRows.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="No products found"
            description="Nothing matches your search and filter combination. Try adjusting the filters or clearing them."
            action={
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear all filters
              </Button>
            }
          />
        ) : (
          <>
            <Table minWidth={980}>
              <THead>
                <tr>
                  <Th>Product</Th>
                  <Th>Category</Th>
                  <Th align="right">Price / Cost</Th>
                  <Th align="right">Stock</Th>
                  <Th align="right">Units sold</Th>
                  <Th align="right">Revenue</Th>
                  <Th>Status</Th>
                  <Th align="center">Actions</Th>
                </tr>
              </THead>
              <TBody>
                {pagedRows.map((product) => (
                  <Tr key={product.id} className="hover:bg-soft/60">
                    <Td>
                      <div className="flex items-center gap-3">
                        <ProductThumb category={product.category} size="md" />
                        <div className="min-w-0">
                          <p className="max-w-52 truncate font-semibold text-ink">{product.name}</p>
                          <p className="mt-0.5 text-[11.5px] text-muted">{product.sku}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <Badge tone="neutral">{product.category}</Badge>
                    </Td>
                    <Td align="right">
                      <p className="font-semibold text-ink tabular">{formatPrice(product.price)}</p>
                      <p className="mt-0.5 text-[11.5px] text-muted tabular">cost {formatPrice(product.cost)}</p>
                    </Td>
                    <Td align="right">
                      <p className="font-semibold text-ink tabular">{formatNumber(product.stock)}</p>
                      <p className="mt-0.5 text-[11px] text-muted">units</p>
                    </Td>
                    <Td align="right" className="font-medium tabular">{formatNumber(product.units)}</Td>
                    <Td align="right" className="font-semibold text-ink tabular">{formatCurrency(product.revenue)}</Td>
                    <Td>
                      <ProductStatusBadge status={product.displayStatus} />
                    </Td>
                    <Td align="center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-brand-soft hover:text-brand"
                          aria-label={`Edit ${product.name}`}
                          title="Edit product"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingProduct(product)}
                          className="grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                          aria-label={`Delete ${product.name}`}
                          title="Delete product"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              totalItems={rows.length}
              onPageChange={setPage}
              itemLabel="products"
            />
          </>
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-line bg-surface/60 px-4 py-3 text-[11.5px] text-muted">
        <span className="flex items-center gap-1.5">
          <CircleDollarSign className="size-3.5 text-brand" />
          Revenue uses net merchandise value after discounts.
        </span>
        <span className="flex items-center gap-1.5">
          <PackageX className="size-3.5 text-rose-500" />
          Out-of-stock products remain visible for historic reporting.
        </span>
        <span className="flex items-center gap-1.5">
          <AlertTriangle className="size-3.5 text-amber-500" />
          Low-stock threshold is set at 20 units.
        </span>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProduct ? 'Edit product' : 'Add new product'}
        description={
          editingProduct
            ? 'Update catalog details. Historical order snapshots stay unchanged.'
            : 'Add a product to your catalog. You can edit it any time.'
        }
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave}>
              {editingProduct ? 'Save changes' : 'Create product'}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <TextInput
              label="Product name"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="e.g. Aurora Wireless Headphones"
              error={errors.name}
            />
          </div>
          <TextInput
            label="SKU"
            value={form.sku}
            onChange={(event) => setForm((current) => ({ ...current, sku: event.target.value }))}
            placeholder="ELC-AWH-025"
            error={errors.sku}
          />
          <SelectInput
            label="Category"
            value={form.category}
            onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as CategoryName }))}
            error={errors.category}
          >
            {categoryOptions.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </SelectInput>
          <TextInput
            label="Selling price (USD)"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
            placeholder="129.99"
            error={errors.price}
          />
          <TextInput
            label="Unit cost (USD)"
            type="number"
            min="0"
            step="0.01"
            value={form.cost}
            onChange={(event) => setForm((current) => ({ ...current, cost: event.target.value }))}
            placeholder="68.00"
            error={errors.cost}
          />
          <TextInput
            label="Stock quantity"
            type="number"
            min="0"
            step="1"
            value={form.stock}
            onChange={(event) => setForm((current) => ({ ...current, stock: event.target.value }))}
            placeholder="120"
            error={errors.stock}
          />
          <SelectInput
            label="Status"
            value={form.status}
            onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as ProductStatus }))}
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </SelectInput>
        </div>
        <div className="mt-4 rounded-lg border border-line bg-soft px-3.5 py-3 text-[11px] text-muted">
          Stock status is derived automatically from quantity: 0 = out of stock, 1–20 = low stock.
          Choose “Draft” to hide a product from active catalog reporting.
        </div>
      </Modal>

      <Modal
        open={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        title="Delete product?"
        description="This removes the product from your catalog. Existing orders keep their item snapshots."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeletingProduct(null)}>
              Keep product
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              <Trash2 className="size-3.5" />
              Delete product
            </Button>
          </>
        }
      >
        {deletingProduct ? (
          <div className="flex items-center gap-3 rounded-xl border border-line bg-soft p-3.5">
            <ProductThumb category={deletingProduct.category} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-ink">{deletingProduct.name}</p>
              <p className="mt-0.5 text-[11px] text-muted">
                {deletingProduct.sku} · {deletingProduct.stock} units in stock
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
