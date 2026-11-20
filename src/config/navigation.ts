import {
  FileText,
  LayoutDashboard,
  Layers,
  Package,
  Settings,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  shortcut?: string
}

export const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/sales', label: 'Sales Analytics', icon: TrendingUp },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/categories', label: 'Categories', icon: Layers },
  { to: '/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export const pageMeta: Record<string, { title: string; description: string }> = {
  '/': { title: 'Dashboard', description: 'Business overview' },
  '/sales': { title: 'Sales Analytics', description: 'Revenue intelligence' },
  '/products': { title: 'Products', description: 'Catalog management' },
  '/categories': { title: 'Categories', description: 'Category performance' },
  '/orders': { title: 'Orders', description: 'Order operations' },
  '/customers': { title: 'Customers', description: 'Customer intelligence' },
  '/reports': { title: 'Reports', description: 'Export center' },
  '/settings': { title: 'Settings', description: 'Workspace preferences' },
}

export const getPageMeta = (pathname: string) =>
  pageMeta[pathname] ?? (pathname.startsWith('/') ? { title: 'ShopSmart', description: 'Analytics workspace' } : pageMeta['/'])
