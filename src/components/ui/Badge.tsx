import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import type { CustomerSegment, OrderStatus, PaymentStatus, ProductStatus } from '../../types'

type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'violet' | 'neutral' | 'teal' | 'brand'

const toneClasses: Record<BadgeTone, string> = {
  success: 'bg-success-soft text-success ring-success/15',
  warning: 'bg-warning-soft text-warning ring-warning/15',
  danger: 'bg-danger-soft text-danger ring-danger/15',
  info: 'bg-info-soft text-info ring-info/15',
  violet: 'bg-violet-soft text-violet ring-violet/15',
  neutral: 'bg-muted-surface text-ink-soft ring-line-strong/40',
  teal: 'bg-teal-soft text-teal ring-teal/15',
  brand: 'bg-brand-soft text-brand ring-brand/15',
}

const dotClasses: Record<BadgeTone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  violet: 'bg-violet',
  neutral: 'bg-muted',
  teal: 'bg-teal',
  brand: 'bg-brand',
}

interface BadgeProps {
  children: ReactNode
  tone?: BadgeTone
  dot?: boolean
  className?: string
}

export function Badge({ children, tone = 'neutral', dot = false, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ring-1 ring-inset',
        toneClasses[tone],
        className,
      )}
    >
      {dot ? <span className={cn('size-1.5 rounded-full', dotClasses[tone])} /> : null}
      {children}
    </span>
  )
}

const orderTones: Record<OrderStatus, BadgeTone> = {
  Pending: 'warning',
  Delivered: 'success',
  Shipped: 'info',
  Processing: 'brand',
  Cancelled: 'danger',
  Returned: 'violet',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge tone={orderTones[status]} dot>
      {status}
    </Badge>
  )
}

const paymentTones: Record<PaymentStatus, BadgeTone> = {
  Paid: 'success',
  Successful: 'success',
  Pending: 'warning',
  Refunded: 'violet',
  Failed: 'danger',
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={paymentTones[status]}>{status}</Badge>
}

const productTones: Record<ProductStatus, BadgeTone> = {
  Active: 'success',
  'Low Stock': 'warning',
  'Out of Stock': 'danger',
  Draft: 'neutral',
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return (
    <Badge tone={productTones[status]} dot>
      {status}
    </Badge>
  )
}

const segmentTones: Record<CustomerSegment, BadgeTone> = {
  VIP: 'violet',
  Returning: 'brand',
  New: 'teal',
}

export function SegmentBadge({ segment }: { segment: CustomerSegment }) {
  return <Badge tone={segmentTones[segment]}>{segment}</Badge>
}
