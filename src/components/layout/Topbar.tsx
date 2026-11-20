import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileText,
  LogOut,
  Menu,
  Moon,
  Package,
  Search,
  Settings,
  ShoppingCart,
  Sun,
  UserRound,
  Users,
} from 'lucide-react'
import { getPageMeta } from '../../config/navigation'
import { PRESET_LABELS, PRESET_OPTIONS } from '../../lib/date'
import { useDateRange } from '../../context/DateRangeProvider'
import { useTheme } from '../../context/ThemeProvider'
import { useToast } from '../../context/ToastProvider'
import { useClickOutside } from '../../hooks/useClickOutside'
import { currentUser, notifications as initialNotifications } from '../../data/mockData'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'
import { GlobalSearch } from './GlobalSearch'
import type { NotificationItem, RangePreset } from '../../types'

interface TopbarProps {
  onOpenMobile: () => void
}

const shortLabels: Record<RangePreset, string> = {
  '7d': '7D',
  '30d': '30D',
  '90d': '90D',
  '12m': '12M',
  ytd: 'YTD',
  all: 'All',
}

const notificationIcons: Record<NotificationItem['icon'], typeof ShoppingCart> = {
  order: ShoppingCart,
  stock: Package,
  customer: Users,
  report: FileText,
}

const notificationStyles: Record<NotificationItem['icon'], string> = {
  order: 'bg-brand-soft text-brand',
  stock: 'bg-warning-soft text-warning',
  customer: 'bg-violet-soft text-violet',
  report: 'bg-teal-soft text-teal',
}

export function Topbar({ onOpenMobile }: TopbarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const meta = getPageMeta(location.pathname)
  const { range, setPreset } = useDateRange()
  const { resolvedTheme, toggleTheme } = useTheme()
  const { pushToast } = useToast()

  const [searchOpen, setSearchOpen] = useState(false)
  const [dateOpen, setDateOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifications, setNotifications] = useState(initialNotifications)

  const dateRef = useClickOutside<HTMLDivElement>(() => setDateOpen(false), dateOpen)
  const notificationsRef = useClickOutside<HTMLDivElement>(() => setNotificationsOpen(false), notificationsOpen)
  const profileRef = useClickOutside<HTMLDivElement>(() => setProfileOpen(false), profileOpen)

  const unread = notifications.filter((notification) => notification.unread).length

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    setDateOpen(false)
    setNotificationsOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 sm:h-16 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-0 lg:px-7">
          <button
            type="button"
            onClick={onOpenMobile}
            className="order-1 grid size-9 shrink-0 place-items-center rounded-lg border border-line text-ink-soft transition-colors hover:bg-soft sm:order-none lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-4.5" />
          </button>

          <div className="order-2 min-w-0 flex-1 sm:order-none lg:flex-none">
            <div className="hidden items-center gap-1 text-[10px] font-medium text-muted sm:flex">
              <span>ShopSmart</span>
              <ChevronRight className="size-2.5" />
              <span>{meta.description}</span>
            </div>
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-ink sm:text-base">
              {meta.title}
            </h2>
          </div>

          <div className="order-4 h-0 basis-full sm:hidden" aria-hidden="true" />

          <div className="contents sm:ml-auto sm:flex sm:items-center sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden h-9 w-48 items-center gap-2 rounded-lg border border-line bg-soft px-3 text-left text-xs text-muted transition-all hover:border-line-strong hover:bg-surface xl:flex 2xl:w-64"
            >
              <Search className="size-3.5" />
              <span className="flex-1 truncate">Search anything...</span>
              <span className="flex items-center gap-0.5">
                <kbd className="rounded border border-line bg-surface px-1 py-0.5 text-[9px] font-semibold">⌘</kbd>
                <kbd className="rounded border border-line bg-surface px-1 py-0.5 text-[9px] font-semibold">K</kbd>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="order-5 flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-soft px-3 text-left text-[11.5px] text-muted transition-colors hover:border-line-strong hover:bg-surface sm:order-none sm:w-9 sm:flex-none sm:justify-center sm:px-0 xl:hidden"
              aria-label="Open search"
            >
              <Search className="size-4 shrink-0" />
              <span className="truncate sm:hidden">Search anything...</span>
            </button>

            <div className="relative order-8 sm:order-none" ref={dateRef}>
              <button
                type="button"
                onClick={() => setDateOpen((current) => !current)}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-[11.5px] font-semibold text-ink-soft shadow-sm transition-colors hover:border-line-strong hover:bg-soft"
                aria-expanded={dateOpen}
                aria-label="Select date range"
              >
                <CalendarDays className="size-3.5 text-muted" />
                <span className="hidden sm:inline">{PRESET_LABELS[range.preset]}</span>
                <span className="sm:hidden">{shortLabels[range.preset]}</span>
                <ChevronDown className={cn('size-3 text-muted transition-transform', dateOpen && 'rotate-180')} />
              </button>
              {dateOpen ? (
                <div className="absolute right-0 z-50 mt-2 w-[min(calc(100vw-2rem),19rem)] overflow-hidden rounded-xl border border-line bg-surface shadow-pop animate-scale-in max-sm:fixed max-sm:inset-x-3 max-sm:top-full max-sm:mt-1 max-sm:w-auto">
                  <div className="border-b border-line px-3.5 py-3">
                    <p className="text-[10px] font-semibold tracking-[0.1em] text-muted uppercase">Reporting period</p>
                    <p className="mt-0.5 text-xs font-medium text-ink">{range.label.split('·')[1]?.trim()}</p>
                  </div>
                  <div className="space-y-0.5 p-1.5">
                    {PRESET_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setPreset(option.value)
                          setDateOpen(false)
                        }}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors',
                          range.preset === option.value ? 'bg-brand-soft' : 'hover:bg-soft',
                        )}
                      >
                        <span>
                          <span className="block text-xs font-semibold text-ink">{option.label}</span>
                          <span className="block text-[10px] text-muted">{option.hint}</span>
                        </span>
                        {range.preset === option.value ? <Check className="size-3.5 text-brand" /> : null}
                      </button>
                    ))}
                  </div>
                  <p className="border-t border-line bg-soft px-3.5 py-2 text-[10px] text-muted">
                    Applies to dashboard, analytics and reports.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="relative order-6 sm:order-none" ref={notificationsRef}>
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((current) => !current)
                  setProfileOpen(false)
                }}
                className="relative grid size-9 place-items-center rounded-lg border border-line text-ink-soft transition-colors hover:bg-soft"
                aria-label={`Notifications (${unread} unread)`}
                aria-expanded={notificationsOpen}
              >
                <Bell className="size-4" />
                {unread > 0 ? (
                  <span className="absolute top-2 right-2 size-1.5 rounded-full bg-rose-500 ring-2 ring-surface" />
                ) : null}
              </button>
              {notificationsOpen ? (
                <div className="absolute right-0 z-50 mt-2 w-[min(calc(100vw-2rem),21.5rem)] overflow-hidden rounded-xl border border-line bg-surface shadow-pop animate-scale-in max-sm:fixed max-sm:inset-x-3 max-sm:top-full max-sm:mt-1 max-sm:w-auto">
                  <div className="flex items-center justify-between border-b border-line px-4 py-3">
                    <div>
                      <p className="text-[13px] font-semibold text-ink">Notifications</p>
                      <p className="text-[10px] text-muted">{unread} unread updates</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setNotifications((current) =>
                          current.map((notification) => ({ ...notification, unread: false })),
                        )
                      }
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand hover:text-brand-strong"
                    >
                      <CheckCheck className="size-3" />
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.map((notification) => {
                      const Icon = notificationIcons[notification.icon]
                      return (
                        <div
                          key={notification.id}
                          className={cn(
                            'flex gap-3 border-b border-line px-4 py-3 last:border-0',
                            notification.unread && 'bg-brand-soft/35',
                          )}
                        >
                          <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', notificationStyles[notification.icon])}>
                            <Icon className="size-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11.5px] font-semibold text-ink">{notification.title}</p>
                            <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{notification.description}</p>
                            <p className="mt-1 text-[9.5px] text-muted/80">{notification.time}</p>
                          </div>
                          {notification.unread ? <span className="mt-1 ml-auto size-1.5 shrink-0 rounded-full bg-brand" /> : null}
                        </div>
                      )
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/orders')
                      setNotificationsOpen(false)
                    }}
                    className="block w-full border-t border-line bg-soft py-2.5 text-center text-[11px] font-semibold text-brand transition-colors hover:bg-brand-soft"
                  >
                    View order activity
                  </button>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="order-7 grid size-9 shrink-0 place-items-center rounded-lg border border-line text-ink-soft transition-colors hover:bg-soft sm:order-none"
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {resolvedTheme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>

            <div className="relative order-3 sm:order-none" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((current) => !current)
                  setNotificationsOpen(false)
                }}
                className="flex h-9 items-center gap-2 rounded-lg border border-transparent py-0.5 pr-1 pl-0.5 transition-colors hover:border-line hover:bg-soft"
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
              >
                <Avatar name={currentUser.name} size="sm" />
                <span className="hidden text-left xl:block">
                  <span className="block text-[11.5px] font-semibold leading-tight text-ink">{currentUser.name}</span>
                  <span className="block text-[9.5px] leading-tight text-muted">{currentUser.role}</span>
                </span>
                <ChevronDown className={cn('hidden size-3 text-muted transition-transform xl:block', profileOpen && 'rotate-180')} />
              </button>

              {profileOpen ? (
                <div className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl border border-line bg-surface shadow-pop animate-scale-in">
                  <div className="flex items-center gap-2.5 border-b border-line px-4 py-3.5">
                    <Avatar name={currentUser.name} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-semibold text-ink">{currentUser.name}</p>
                      <p className="truncate text-[10px] text-muted">{currentUser.email}</p>
                    </div>
                  </div>
                  <div className="p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        navigate('/settings')
                        setProfileOpen(false)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-ink-soft transition-colors hover:bg-soft"
                    >
                      <UserRound className="size-3.5 text-muted" />
                      Account settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigate('/reports')
                        setProfileOpen(false)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-ink-soft transition-colors hover:bg-soft"
                    >
                      <FileText className="size-3.5 text-muted" />
                      Export reports
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigate('/settings')
                        setProfileOpen(false)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-ink-soft transition-colors hover:bg-soft"
                    >
                      <Settings className="size-3.5 text-muted" />
                      Workspace preferences
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        pushToast('Help center', {
                          description: 'This is a frontend demo. All data is mock data stored in memory.',
                          variant: 'info',
                        })
                        setProfileOpen(false)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-ink-soft transition-colors hover:bg-soft"
                    >
                      <CircleHelp className="size-3.5 text-muted" />
                      Help & support
                    </button>
                  </div>
                  <div className="border-t border-line p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        pushToast('Demo mode', {
                          description: 'Authentication is disabled in this frontend preview.',
                          variant: 'info',
                        })
                        setProfileOpen(false)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    >
                      <LogOut className="size-3.5" />
                      Sign out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
