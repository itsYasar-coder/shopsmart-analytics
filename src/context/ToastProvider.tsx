import { createContext, useCallback, useContext, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '../lib/cn'

export type ToastVariant = 'success' | 'error' | 'info'

export interface Toast {
  id: number
  title: string
  description?: string
  variant: ToastVariant
}

interface ToastContextValue {
  toasts: Toast[]
  pushToast: (title: string, options?: { description?: string; variant?: ToastVariant }) => void
  dismissToast: (id: number) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const variantStyles: Record<ToastVariant, { icon: typeof CheckCircle2; classes: string; iconClass: string }> = {
  success: {
    icon: CheckCircle2,
    classes: 'border-emerald-200 bg-white dark:border-emerald-500/25 dark:bg-[#0d2130]',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  error: {
    icon: AlertCircle,
    classes: 'border-rose-200 bg-white dark:border-rose-500/25 dark:bg-[#241016]',
    iconClass: 'text-rose-600 dark:text-rose-400',
  },
  info: {
    icon: Info,
    classes: 'border-blue-200 bg-white dark:border-blue-500/25 dark:bg-[#0b1b30]',
    iconClass: 'text-blue-600 dark:text-blue-400',
  },
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const counter = useRef(0)

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (title: string, options?: { description?: string; variant?: ToastVariant }) => {
      counter.current += 1
      const id = counter.current
      setToasts((current) => [
        ...current.slice(-2),
        { id, title, description: options?.description, variant: options?.variant ?? 'success' },
      ])
      window.setTimeout(() => dismissToast(id), 4200)
    },
    [dismissToast],
  )

  return (
    <ToastContext.Provider value={{ toasts, pushToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[120] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-w-sm"
      >
        {toasts.map((toast) => {
          const config = variantStyles[toast.variant]
          const Icon = config.icon
          return (
            <div
              key={toast.id}
              className={cn(
                'pointer-events-auto flex w-full items-start gap-3 rounded-xl border p-4 shadow-pop animate-scale-in',
                config.classes,
              )}
              role="status"
            >
              <Icon className={cn('mt-0.5 size-[18px] shrink-0', config.iconClass)} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink">{toast.title}</p>
                {toast.description ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-md p-1 text-muted transition-colors hover:bg-muted-surface hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
