import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { DateRange, RangePreset } from '../types'
import { getPreviousRange, getPresetRange } from '../lib/date'
import { usePreferences } from './PreferencesProvider'

interface DateRangeContextValue {
  range: DateRange
  setPreset: (preset: RangePreset) => void
  previousRange: { start: string; end: string }
}

const DateRangeContext = createContext<DateRangeContextValue | null>(null)

export function DateRangeProvider({ children }: { children: ReactNode }) {
  const { preferences } = usePreferences()
  const [range, setRange] = useState<DateRange>(() => getPresetRange(preferences.defaultRange))

  const setPreset = useCallback((preset: RangePreset) => {
    setRange(getPresetRange(preset))
  }, [])

  const previousRange = useMemo(() => getPreviousRange(range), [range])

  const value = useMemo(
    () => ({ range, setPreset, previousRange }),
    [range, setPreset, previousRange],
  )

  return <DateRangeContext.Provider value={value}>{children}</DateRangeContext.Provider>
}

export function useDateRange(): DateRangeContextValue {
  const context = useContext(DateRangeContext)
  if (!context) throw new Error('useDateRange must be used inside DateRangeProvider')
  return context
}
