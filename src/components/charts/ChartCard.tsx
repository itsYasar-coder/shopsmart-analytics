import type { ReactNode } from 'react'
import { Card, CardHeader } from '../ui/Card'
import { cn } from '../../lib/cn'

interface ChartCardProps {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
  footer?: ReactNode
}

export function ChartCard({ title, description, action, children, className, bodyClassName, footer }: ChartCardProps) {
  return (
    <Card className={cn('flex min-w-0 flex-col', className)}>
      <CardHeader title={title} description={description} action={action} />
      <div className={cn('min-w-0 flex-1 px-3 pb-3 sm:px-4', bodyClassName)}>{children}</div>
      {footer ? <div className="border-t border-line px-5 py-3">{footer}</div> : null}
    </Card>
  )
}
