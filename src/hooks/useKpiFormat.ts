import { usePreferences } from '../context/PreferencesProvider'
import {
  formatCompactCurrency,
  formatCompactNumber,
  formatCurrency,
  formatNumber,
} from '../lib/format'

/**
 * Shared KPI formatting so the "Compact KPI values" preference
 * applies consistently across every dashboard and analytics page.
 */
export function useKpiFormat() {
  const { preferences } = usePreferences()
  const compact = preferences.compactNumbers

  return {
    money: (value: number, decimals = false): string =>
      compact ? formatCompactCurrency(value) : formatCurrency(value, decimals),
    count: (value: number): string => (compact ? formatCompactNumber(value) : formatNumber(value)),
  }
}
