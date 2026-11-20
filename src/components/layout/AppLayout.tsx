import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { getPageMeta } from '../../config/navigation'
import { cn } from '../../lib/cn'

const STORAGE_KEY = 'shopsmart-sidebar-collapsed'

const readCollapsed = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(collapsed))
    } catch {
      /* ignore */
    }
  }, [collapsed])

  useEffect(() => {
    const meta = getPageMeta(location.pathname)
    document.title = `${meta.title} · ShopSmart Analytics`
    window.scrollTo({ top: 0, behavior: 'instant' })
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [mobileOpen])

  return (
    <div className="min-h-svh bg-app">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((current) => !current)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          'flex min-h-svh min-w-0 flex-col transition-[padding] duration-300 ease-out lg:pl-[268px]',
          collapsed && 'lg:pl-[84px]',
        )}
      >
        <Topbar onOpenMobile={() => setMobileOpen(true)} />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-7 focus:outline-none"
        >
          <div key={location.pathname} className="animate-fade-up">
            <Outlet />
          </div>
        </main>

        <footer className="mx-auto flex w-full max-w-[1600px] flex-col items-center justify-between gap-1.5 border-t border-line px-4 py-4 text-[11.5px] text-muted sm:flex-row sm:px-6 lg:px-7">
          <p>© 2026 ShopSmart Analytics · E-Commerce Business Intelligence</p>
          <p className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Frontend demo · mock data only
          </p>
        </footer>
      </div>
    </div>
  )
}
