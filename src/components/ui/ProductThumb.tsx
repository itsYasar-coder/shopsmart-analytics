import { BookOpen, Dumbbell, Headphones, Home, Shirt, Sparkles, Utensils } from 'lucide-react'
import type { CategoryName } from '../../types'
import { categoryIconColor } from '../../lib/format'
import { cn } from '../../lib/cn'

const iconMap: Record<CategoryName, typeof Headphones> = {
  Electronics: Headphones,
  Fashion: Shirt,
  'Home Appliances': Home,
  'Home & Kitchen': Utensils,
  Books: BookOpen,
  'Sports & Fitness': Dumbbell,
  'Beauty & Personal Care': Sparkles,
}

const sizeMap = {
  sm: 'size-9 rounded-lg',
  md: 'size-10 rounded-xl',
  lg: 'size-14 rounded-xl',
} as const

const iconSizeMap = {
  sm: 'size-4',
  md: 'size-4.5',
  lg: 'size-6',
} as const

export function ProductThumb({
  category,
  size = 'md',
  className,
}: {
  category: CategoryName
  size?: keyof typeof sizeMap
  className?: string
}) {
  const Icon = iconMap[category]
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center ring-1 ring-inset ring-black/[0.03] dark:ring-white/[0.04]',
        sizeMap[size],
        categoryIconColor(category),
        className,
      )}
      aria-hidden="true"
    >
      <Icon className={iconSizeMap[size]} strokeWidth={1.8} />
    </span>
  )
}
