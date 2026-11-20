import { Link } from 'react-router-dom'
import { ArrowLeft, BarChart3, Compass, SearchX } from 'lucide-react'
import { Button } from '../components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="grid min-h-[70svh] place-items-center py-8">
      <div className="w-full max-w-lg text-center">
        <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 shadow-sm">
          <BarChart3 className="size-3.5 text-brand" />
          <span className="text-[10px] font-semibold tracking-[0.1em] text-muted uppercase">
            ShopSmart Analytics
          </span>
        </div>

        <div className="relative mx-auto mt-8 flex h-36 w-56 items-end justify-center gap-2 rounded-2xl border border-line bg-surface p-5 shadow-card">
          {[38, 62, 45, 88, 56, 72, 94].map((height, index) => (
            <div
              key={index}
              className="w-5 rounded-t-md bg-brand/20"
              style={{ height: `${height}%` }}
            >
              <div
                className="w-full rounded-t-md bg-brand"
                style={{ height: index === 6 ? '100%' : `${45 + index * 6}%`, marginTop: 'auto' }}
              />
            </div>
          ))}
          <div className="absolute -right-3 -bottom-3 grid size-11 place-items-center rounded-xl border border-line bg-surface text-muted shadow-card">
            <SearchX className="size-5" />
          </div>
        </div>

        <p className="mt-6 text-5xl font-extrabold tracking-tight text-ink">404</p>
        <h1 className="mt-2 text-lg font-bold tracking-tight text-ink">This page is off the chart</h1>
        <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-muted">
          The report, page or route you are looking for does not exist. Head back to the dashboard to
          keep exploring your store performance.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link to="/">
            <Button variant="primary">
              <ArrowLeft className="size-3.5" />
              Back to dashboard
            </Button>
          </Link>
          <Link to="/sales">
            <Button variant="secondary">
              <Compass className="size-3.5" />
              Explore analytics
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
