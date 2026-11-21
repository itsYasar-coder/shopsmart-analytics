import type { DateRange, RangePreset } from '../types'

const DAY_MS = 86_400_000

export const toDateKey = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const parseDate = (value: string): Date => {
  // ISO strings with 'T' parse natively; MySQL DATETIME strings use a
  // space separator ("2026-11-15 10:00:00") — normalise to ISO so they
  // parse as local time. Date-only strings ("2026-11-15") keep the
  // local-midnight constructor.
  if (value.includes('T')) return new Date(value)
  if (value.includes(' ')) return new Date(value.replace(' ', 'T'))
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const startOfDay = (date: Date): Date => {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

export const endOfDay = (date: Date): Date => {
  const next = new Date(date)
  next.setHours(23, 59, 59, 999)
  return next
}

export const startOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1)

export const addDays = (date: Date, amount: number): Date => {
  const next = new Date(date)
  next.setDate(next.getDate() + amount)
  return next
}

export const addMonths = (date: Date, amount: number): Date => {
  const next = new Date(date)
  next.setDate(1)
  next.setMonth(next.getMonth() + amount)
  return next
}

export const addYears = (date: Date, amount: number): Date => {
  const next = new Date(date)
  next.setFullYear(next.getFullYear() + amount)
  return next
}

export const diffDays = (start: Date, end: Date): number =>
  Math.max(1, Math.round((startOfDay(end).getTime() - startOfDay(start).getTime()) / DAY_MS) + 1)

export const isWithinRange = (value: string, start: string, end: string): boolean => {
  const key = value.slice(0, 10)
  return key >= start.slice(0, 10) && key <= end.slice(0, 10)
}

export const formatDate = (value: string | Date, withYear = true): string =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' as const } : {}),
  }).format(typeof value === 'string' ? parseDate(value) : value)

export const formatDateTime = (value: string | Date): string =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(typeof value === 'string' ? parseDate(value) : value)

export const formatRangeLabel = (start: Date, end: Date): string =>
  `${formatDate(start, start.getFullYear() !== end.getFullYear())} – ${formatDate(end)}`

export const PRESET_LABELS: Record<RangePreset, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  '12m': 'Last 12 months',
  ytd: 'Year to date',
  all: 'All time',
}

export const PRESET_OPTIONS: { value: RangePreset; label: string; hint: string }[] = [
  { value: '7d', label: 'Last 7 days', hint: 'This week' },
  { value: '30d', label: 'Last 30 days', hint: 'This month' },
  { value: '90d', label: 'Last 90 days', hint: 'This quarter' },
  { value: '12m', label: 'Last 12 months', hint: 'This year' },
  { value: 'ytd', label: 'Year to date', hint: 'Jan 1 – today' },
  { value: 'all', label: 'All time', hint: 'Full history' },
]

export const getPresetRange = (preset: RangePreset, today = new Date()): DateRange => {
  const end = startOfDay(today)
  let start: Date

  switch (preset) {
    case '7d':
      start = addDays(end, -6)
      break
    case '30d':
      start = addDays(end, -29)
      break
    case '90d':
      start = addDays(end, -89)
      break
    case '12m':
      start = addDays(addMonths(end, -12), 1)
      break
    case 'ytd':
      start = new Date(end.getFullYear(), 0, 1)
      break
    case 'all':
    default:
      start = addMonths(end, -39)
      start.setDate(1)
      break
  }

  return {
    preset,
    start: toDateKey(start),
    end: toDateKey(end),
    label: `${PRESET_LABELS[preset]} · ${formatRangeLabel(start, end)}`,
  }
}

export const getPreviousRange = (range: DateRange): { start: string; end: string } => {
  const start = parseDate(range.start)
  const end = parseDate(range.end)
  const length = diffDays(start, end)
  const previousEnd = addDays(start, -1)
  const previousStart = addDays(previousEnd, -(length - 1))
  return { start: toDateKey(previousStart), end: toDateKey(previousEnd) }
}

export const getRangeDays = (range: DateRange): number =>
  diffDays(parseDate(range.start), parseDate(range.end))

export const getGranularityForRange = (range: DateRange): 'day' | 'week' | 'month' | 'year' => {
  const days = getRangeDays(range)
  if (days <= 45) return 'day'
  if (days <= 180) return 'week'
  if (days <= 500) return 'month'
  return 'year'
}

export const monthKey = (value: string | Date): string => {
  const date = typeof value === 'string' ? parseDate(value) : value
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export const formatMonth = (value: string | Date, includeYear = false): string => {
  const date = typeof value === 'string' ? parseDate(value) : value
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    ...(includeYear ? { year: 'numeric' as const } : {}),
  }).format(date)
}

export const getGreeting = (): string => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}
