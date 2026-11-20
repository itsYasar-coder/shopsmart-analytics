import { avatarColor, initials } from '../../lib/format'
import { cn } from '../../lib/cn'

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

const sizeClasses: Record<AvatarSize, string> = {
  xs: 'size-6 text-[9px]',
  sm: 'size-8 text-[10px]',
  md: 'size-9 text-[11px]',
  lg: 'size-11 text-sm',
  xl: 'size-16 text-lg',
}

export function Avatar({ name, size = 'md', className }: { name: string; size?: AvatarSize; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-wide',
        sizeClasses[size],
        avatarColor(name),
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}
