import { useMemo } from 'react'
import { useTheme } from '../../context/ThemeProvider'

export const useChartTheme = () => {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  return useMemo(
    () => ({
      isDark,
      grid: isDark ? '#1b2f49' : '#e9eef6',
      axis: isDark ? '#8fa2ba' : '#64748b',
      text: isDark ? '#e9eff8' : '#0b1424',
      muted: isDark ? '#8fa2ba' : '#64748b',
      surface: isDark ? '#0c1929' : '#ffffff',
      border: isDark ? '#1b2f49' : '#e6ebf2',
      brand: isDark ? '#818cf8' : '#4f46e5',
      profit: '#14b8a6',
      violet: '#8b5cf6',
      amber: '#f59e0b',
      rose: '#f43f5e',
      previous: isDark ? '#5b7290' : '#9aa9bd',
    }),
    [isDark],
  )
}
