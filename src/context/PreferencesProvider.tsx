import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { DashboardPreferences, RangePreset } from '../types'

const STORAGE_KEY = 'shopsmart-preferences'

export const defaultPreferences: DashboardPreferences = {
  defaultRange: '12m',
  compactNumbers: false,
  showComparison: true,
  emailReports: true,
  lowStockAlerts: true,
  newOrderAlerts: true,
}

const validPresets: RangePreset[] = ['7d', '30d', '90d', '12m', 'ytd', 'all']

const readPreferences = (): DashboardPreferences => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultPreferences
    const parsed = JSON.parse(raw) as Partial<DashboardPreferences>
    return {
      ...defaultPreferences,
      ...parsed,
      defaultRange:
        parsed.defaultRange && validPresets.includes(parsed.defaultRange)
          ? parsed.defaultRange
          : defaultPreferences.defaultRange,
    }
  } catch {
    return defaultPreferences
  }
}

interface PreferencesContextValue {
  preferences: DashboardPreferences
  updatePreferences: (updates: Partial<DashboardPreferences>) => void
  resetPreferences: () => void
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null)

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<DashboardPreferences>(readPreferences)

  const updatePreferences = useCallback((updates: Partial<DashboardPreferences>) => {
    setPreferences((current) => {
      const next = { ...current, ...updates }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  const resetPreferences = useCallback(() => {
    setPreferences(defaultPreferences)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultPreferences))
    } catch {
      /* ignore */
    }
  }, [])

  const value = useMemo(
    () => ({ preferences, updatePreferences, resetPreferences }),
    [preferences, updatePreferences, resetPreferences],
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext)
  if (!context) throw new Error('usePreferences must be used inside PreferencesProvider')
  return context
}
