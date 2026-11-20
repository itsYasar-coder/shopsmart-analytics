import type { ErrorInfo, ReactNode } from 'react'
import { Component } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '../ui/Button'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ShopSmart analytics error:', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="grid min-h-[60svh] place-items-center px-4">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-danger-soft text-danger">
              <AlertTriangle className="size-6" />
            </div>
            <h1 className="mt-4 text-lg font-bold text-ink">Something went wrong</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              The dashboard hit an unexpected error. This is a frontend demo, so refreshing the page
              will restore the mock dataset.
            </p>
            <p className="mt-3 rounded-lg bg-soft px-3 py-2 text-left text-[11.5px] break-words text-muted">
              {this.state.message || 'Unknown rendering error'}
            </p>
            <Button
              variant="primary"
              className="mt-5"
              onClick={() => window.location.reload()}
            >
              <RefreshCw className="size-3.5" />
              Reload dashboard
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
