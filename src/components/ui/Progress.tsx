import { cn } from '../../lib/cn'

interface ProgressProps {
  value: number
  color?: string
  className?: string
  height?: 'xs' | 'sm' | 'md'
}

export function Progress({ value, color, className, height = 'sm' }: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-full bg-muted-surface',
        height === 'xs' && 'h-1',
        height === 'sm' && 'h-1.5',
        height === 'md' && 'h-2',
        className,
      )}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${clamped}%`, backgroundColor: color ?? 'var(--brand)' }}
      />
    </div>
  )
}
