import { NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleDot,
  Sparkles,
  X,
} from 'lucide-react'
import { navItems } from '../../config/navigation'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'
import { currentUser } from '../../data/mockData'
import { useAppData } from '../../context/AppDataProvider'

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: SidebarProps) {
  const { orders, dataSource } = useAppData()
  const processingCount = orders.filter((order) => order.orderStatus === 'Processing').length

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[#04101f]/55 backdrop-blur-[2px] animate-fade-in lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col overflow-hidden bg-[linear-gradient(180deg,#0a1324_0%,#101e38_100%)] text-white transition-[transform,width] duration-300 ease-out lg:translate-x-0',
          collapsed ? 'lg:w-[84px]' : 'lg:w-[268px]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-white/8 px-4',
            collapsed && 'lg:justify-center lg:px-2',
          )}
        >
          <NavLink to="/" onClick={onCloseMobile} className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#4f46e5] text-white shadow-[0_8px_20px_-8px_rgba(79,70,229,0.9)]">
              <BarChart3 className="size-5" strokeWidth={2.4} />
            </span>
            <span className={cn('min-w-0 leading-tight transition-opacity', collapsed && 'lg:hidden')}>
              <span className="block truncate text-[15px] font-bold tracking-tight text-white">
                ShopSmart
              </span>
              <span className="block text-[11px] font-semibold tracking-[0.16em] text-[#7d95b5] uppercase">
                Analytics
              </span>
            </span>
          </NavLink>
          <button
            type="button"
            onClick={onCloseMobile}
            className="ml-auto rounded-lg p-1.5 text-[#9db0ca] transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="no-scrollbar flex-1 overflow-y-auto px-3 py-4">
          <p
            className={cn(
              'mb-2 px-2.5 text-[9.5px] font-semibold tracking-[0.14em] text-[#6c83a1] uppercase',
              collapsed && 'lg:hidden',
            )}
          >
            Workspace
          </p>
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon: LucideIcon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex h-10 items-center gap-3 rounded-xl px-2.5 text-[13px] font-medium transition-all duration-150',
                        isActive
                          ? 'bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                          : 'text-[#9db0ca] hover:bg-white/[0.055] hover:text-white',
                        collapsed && 'lg:justify-center lg:px-0',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? (
                          <span className="absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#818cf8]" />
                        ) : null}
                        <Icon
                          className={cn(
                            'size-[18px] shrink-0 transition-colors',
                            isActive ? 'text-[#a5b4fc]' : 'text-[#8198b5] group-hover:text-[#c7d6e8]',
                          )}
                          strokeWidth={1.9}
                        />
                        <span className={cn('flex-1 truncate', collapsed && 'lg:hidden')}>{item.label}</span>
                        {item.label === 'Orders' && processingCount > 0 ? (
                          <span
                            className={cn(
                              'rounded-full bg-[#4f46e5]/25 px-1.5 py-0.5 text-[9.5px] font-bold text-[#c7d2fe] ring-1 ring-[#818cf8]/20',
                              collapsed && 'lg:hidden',
                            )}
                          >
                            {processingCount}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                </li>
              )
            })}
          </ul>

          <div className={cn('mt-5 px-0.5', collapsed && 'lg:hidden')}>
            <div className="rounded-xl border border-white/10 bg-white/[0.045] p-3.5">
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-lg bg-[#4f46e5]/20 text-[#c7d2fe]">
                  <Sparkles className="size-3.5" />
                </span>
                <p className="text-[11.5px] font-semibold text-white">Store health</p>
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-[#8ea5c2]">
                {dataSource === 'demo'
                  ? 'Demo workspace loaded — browsing the mock catalog data.'
                  : 'All systems operational. Your store is syncing beautifully.'}
              </p>
              <div
                className={cn(
                  'mt-2.5 flex items-center gap-1.5 text-[11px] font-medium',
                  dataSource === 'demo' ? 'text-amber-300' : 'text-emerald-300',
                )}
              >
                <CircleDot className="size-3" />
                {dataSource === 'demo'
                  ? 'Demo mode · mock data'
                  : dataSource === 'live'
                    ? 'Live · database connected'
                    : 'Connecting to data source…'}
              </div>
            </div>
          </div>
        </nav>

        <div className="shrink-0 border-t border-white/8 p-3">
          <NavLink
            to="/settings"
            onClick={onCloseMobile}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-1.5 py-2 transition-colors hover:bg-white/[0.06]',
              collapsed && 'lg:justify-center lg:px-0',
            )}
            title={collapsed ? currentUser.name : undefined}
          >
            <Avatar name={currentUser.name} size="sm" className="ring-2 ring-white/10" />
            <div className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
              <p className="truncate text-[12px] font-semibold text-white">{currentUser.name}</p>
              <p className="truncate text-[11px] text-[#7d95b5]">{currentUser.role}</p>
            </div>
            <ChevronRight className={cn('size-3.5 text-[#6c83a1]', collapsed && 'lg:hidden')} />
          </NavLink>

          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              'mt-2 hidden h-9 w-full items-center gap-2 rounded-lg px-2.5 text-[11px] font-medium text-[#8ea5c2] transition-colors hover:bg-white/[0.06] hover:text-white lg:flex',
              collapsed && 'lg:justify-center lg:px-0',
            )}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
            <span className={cn(collapsed && 'lg:hidden')}>Collapse sidebar</span>
          </button>
        </div>
      </aside>
    </>
  )
}
