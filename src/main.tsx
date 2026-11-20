import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ThemeProvider } from './context/ThemeProvider'
import { PreferencesProvider } from './context/PreferencesProvider'
import { DateRangeProvider } from './context/DateRangeProvider'
import { ToastProvider } from './context/ToastProvider'
import { AppDataProvider } from './context/AppDataProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <PreferencesProvider>
        <DateRangeProvider>
          <ToastProvider>
            <AppDataProvider>
              <App />
            </AppDataProvider>
          </ToastProvider>
        </DateRangeProvider>
      </PreferencesProvider>
    </ThemeProvider>
  </StrictMode>,
)
