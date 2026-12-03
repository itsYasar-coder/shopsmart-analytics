import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { Button } from '../ui/Button'
import { getPageMeta } from '../../config/navigation'
import { useAppData } from '../../context/AppDataProvider'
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
  const { dataSource, loadError, retryLoad, switchToDemo } = useAppData()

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

        {loadError !== null && (
          <div className="mx-auto w-full max-w-[1600px] px-4 pt-4 sm:px-6 lg:px-7">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-warning/15 text-warning">
                  <WifiOff className="size-3.5" />
                </span>
                <p className="text-[13px] leading-relaxed text-ink-soft">
                  <span className="font-semibold text-ink">Live API unavailable.</span>{' '}
                  Showing the demo dataset so you can keep exploring.{' '}
                  <span className="text-muted">({loadError})</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={retryLoad}>
                  Retry connection
                </Button>
                <Button size="sm" variant="soft" onClick={switchToDemo}>
                  Continue with demo
                </Button>
              </div>
            </div>
          </div>
        )}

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
            <span
              className={cn(
                'size-1.5 rounded-full',
                dataSource === 'live' && 'bg-emerald-500',
                dataSource === 'demo' && 'bg-amber-500',
                dataSource === null && 'bg-muted',
              )}
            />
            {dataSource === 'live'
              ? 'Live database · shopsmart_analytics (read-only)'
              : dataSource === 'demo'
                ? 'Demo mode · mock data'
                : 'Data source not loaded'}
          </p>
        </footer>
      </div>
    </div>
  )
}
