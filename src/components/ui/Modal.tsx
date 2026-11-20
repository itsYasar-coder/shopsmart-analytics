import { useEffect, useId } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../lib/cn'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  variant?: 'modal' | 'drawer'
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  variant = 'modal',
}: ModalProps) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[100] flex" role="presentation">
      <div
        className="absolute inset-0 bg-[#04101f]/55 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      {variant === 'drawer' ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="relative ml-auto flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-line bg-surface shadow-pop animate-slide-in"
        >
          <ModalHeader title={title} description={description} titleId={titleId} onClose={onClose} />
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {footer ? <div className="border-t border-line bg-soft px-5 py-3.5">{footer}</div> : null}
        </div>
      ) : (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="relative m-auto flex max-h-[92svh] w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-pop animate-scale-in sm:w-full"
        >
          <div className={cn('flex max-h-[92svh] w-full flex-col', sizeClasses[size])}>
            <ModalHeader title={title} description={description} titleId={titleId} onClose={onClose} />
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
            {footer ? (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-soft px-5 py-3.5">
                {footer}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

function ModalHeader({
  title,
  description,
  titleId,
  onClose,
}: {
  title: string
  description?: string
  titleId: string
  onClose: () => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 id={titleId} className="text-base font-semibold tracking-tight text-ink">
          {title}
        </h2>
        {description ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p> : null}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-muted-surface hover:text-ink"
        aria-label="Close dialog"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}
