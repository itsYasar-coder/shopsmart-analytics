import { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  CalendarDays,
  Download,
  FileText,
  Layers,
  Loader2,
  Package,
  Printer,
  Sparkles,
  Users,
} from 'lucide-react'
import { useAppData } from '../context/AppDataProvider'
import { useDateRange } from '../context/DateRangeProvider'
import { useToast } from '../context/ToastProvider'
import { PageHeader } from '../components/ui/PageHeader'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Table, TBody, Td, Th, THead, Tr } from '../components/ui/Table'
import { Skeleton } from '../components/ui/Skeleton'
import { exportCsv, exportPdf } from '../lib/export'
import { generateReport, reportOptions } from '../lib/reports'
import { formatDate, getPresetRange } from '../lib/date'
import type { ReportConfig, ReportKind, RangePreset } from '../types'
import { cn } from '../lib/cn'

const reportIcons = {
  sales: BarChart3,
  monthly: CalendarDays,
  products: Package,
  categories: Layers,
  customers: Users,
}

const quickRanges: { preset: RangePreset; label: string }[] = [
  { preset: '30d', label: '30 days' },
  { preset: '90d', label: '90 days' },
  { preset: '12m', label: '12 months' },
  { preset: 'ytd', label: 'YTD' },
  { preset: 'all', label: 'All time' },
]

interface GeneratedMeta {
  kind: ReportKind
  start: string
  end: string
}

interface ExportHistoryItem {
  id: number
  name: string
  format: 'CSV' | 'PDF'
  time: string
}

export function ReportsPage() {
  const { orders, products, customers, categories, isLoading } = useAppData()
  const { range } = useDateRange()
  const { pushToast } = useToast()

  const [kind, setKind] = useState<ReportKind>('sales')
  const [start, setStart] = useState(range.start)
  const [end, setEnd] = useState(range.end)
  const [generating, setGenerating] = useState(false)
  const [showAllRows, setShowAllRows] = useState(false)
  const [history, setHistory] = useState<ExportHistoryItem[]>([])

  const [config, setConfig] = useState<ReportConfig>(() =>
    generateReport('sales', range.start, range.end, orders, products, customers, categories),
  )
  const [generatedMeta, setGeneratedMeta] = useState<GeneratedMeta>({
    kind: 'sales',
    start: range.start,
    end: range.end,
  })

  useEffect(() => {
    setStart(range.start)
    setEnd(range.end)
  }, [range.start, range.end])

  useEffect(() => {
    setShowAllRows(false)
  }, [config])

  const isValid = Boolean(start && end && start <= end)
  const isDirty =
    config.kind !== kind || generatedMeta.start !== start || generatedMeta.end !== end

  const selectedReport = reportOptions.find((option) => option.kind === kind) ?? reportOptions[0]
  const previewRows = showAllRows ? config.rows : config.rows.slice(0, 8)
  const filename = `${config.kind}-report-${generatedMeta.start}-to-${generatedMeta.end}`

  const generate = () => {
    if (!isValid || generating) return
    setGenerating(true)
    window.setTimeout(() => {
      const next = generateReport(kind, start, end, orders, products, customers, categories)
      setConfig(next)
      setGeneratedMeta({ kind, start, end })
      setGenerating(false)
      pushToast('Report generated', {
        description: `${next.title} · ${next.rows.length} rows ready to export.`,
        variant: 'success',
      })
    }, 650)
  }

  const addHistory = (format: 'CSV' | 'PDF') => {
    setHistory((current) => [
      {
        id: Date.now(),
        name: config.title,
        format,
        time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      },
      ...current,
    ].slice(0, 4))
  }

  const handleCsvExport = () => {
    if (!isValid) return
    exportCsv(config, filename)
    addHistory('CSV')
    pushToast('CSV downloaded', {
      description: `${config.rows.length} rows exported from ${config.title}.`,
      variant: 'success',
    })
  }

  const handlePdfExport = () => {
    if (!isValid) return
    const opened = exportPdf(config, filename)
    if (!opened) {
      pushToast('Unable to open print view', {
        description: 'Allow pop-ups for this site, then try the PDF export again.',
        variant: 'error',
      })
      return
    }
    addHistory('PDF')
    pushToast('PDF print view opened', {
      description: 'Choose “Save as PDF” in the print dialog to finish exporting.',
      variant: 'info',
    })
  }

  const applyQuickRange = (preset: RangePreset) => {
    const next = getPresetRange(preset)
    setStart(next.start)
    setEnd(next.end)
  }

  const summaryTotal = useMemo(() => config.summary, [config.summary])

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-7 w-56 animate-pulse rounded-lg bg-muted-surface" />
        <div className="grid gap-4 xl:grid-cols-3">
          <Skeleton className="h-[520px] rounded-2xl" />
          <Skeleton className="h-[520px] rounded-2xl xl:col-span-2" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand" dot>
              Export center
            </Badge>
            <span className="text-[11.5px] font-medium text-muted">
              {formatDate(range.start)} – {formatDate(range.end)}
            </span>
          </div>
        }
        title="Reports & exports"
        description="Build presentation-ready business reports, preview the data, then export to CSV or PDF."
        actions={
          <>
            <Button variant="secondary" onClick={handleCsvExport} disabled={!isValid}>
              <Download className="size-3.5" />
              Export CSV
            </Button>
            <Button variant="primary" onClick={handlePdfExport} disabled={!isValid}>
              <Printer className="size-3.5" />
              Export PDF
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="h-fit xl:col-span-1">
          <div className="border-b border-line px-5 py-4">
            <h3 className="text-[15px] font-semibold tracking-tight text-ink">Report builder</h3>
            <p className="mt-0.5 text-xs text-muted">Choose a report, set the period, generate.</p>
          </div>

          <div className="space-y-4 p-5">
            <div>
              <p className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
                Report type
              </p>
              <div className="space-y-1.5">
                {reportOptions.map((option) => {
                  const Icon = reportIcons[option.icon]
                  const active = option.kind === kind
                  return (
                    <button
                      key={option.kind}
                      type="button"
                      onClick={() => setKind(option.kind)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all',
                        active
                          ? 'border-brand/25 bg-brand-soft/70 ring-1 ring-brand/10'
                          : 'border-line bg-surface hover:border-line-strong hover:bg-soft',
                      )}
                    >
                      <span
                        className={cn(
                          'grid size-8 shrink-0 place-items-center rounded-lg ring-1 ring-inset',
                          active
                            ? 'bg-surface text-brand ring-brand/15'
                            : 'bg-soft text-muted ring-line',
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block text-[12px] font-semibold', active ? 'text-brand' : 'text-ink')}>
                          {option.title}
                        </span>
                        <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">
                          {option.description}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'mt-1 size-3 shrink-0 rounded-full border-2',
                          active ? 'border-brand bg-brand' : 'border-line-strong bg-transparent',
                        )}
                      />
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="border-t border-line pt-4">
              <p className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
                Date range
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1.5">
                  <span className="block text-[11.5px] font-medium text-muted">Start date</span>
                  <input
                    type="date"
                    value={start}
                    max={end || undefined}
                    onChange={(event) => setStart(event.target.value)}
                    className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-[11.5px] font-medium text-ink shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-[11.5px] font-medium text-muted">End date</span>
                  <input
                    type="date"
                    value={end}
                    min={start || undefined}
                    onChange={(event) => setEnd(event.target.value)}
                    className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-[11.5px] font-medium text-ink shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
                  />
                </label>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {quickRanges.map((option) => (
                  <button
                    key={option.preset}
                    type="button"
                    onClick={() => applyQuickRange(option.preset)}
                    className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-semibold text-muted transition-colors hover:border-line-strong hover:bg-soft hover:text-ink"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {!isValid ? (
                <p className="mt-2 text-[11.5px] font-medium text-danger">
                  End date must be on or after the start date.
                </p>
              ) : (
                <p className="mt-2 text-[11px] text-muted">
                  {formatDate(start)} – {formatDate(end)}
                </p>
              )}
            </div>

            <Button
              variant="primary"
              className="w-full"
              onClick={generate}
              disabled={!isValid || generating}
            >
              {generating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-3.5" />}
              {generating ? 'Generating report...' : 'Generate report'}
            </Button>

            {isDirty ? (
              <p className="text-center text-[11px] text-warning">
                Settings changed — generate to refresh the preview.
              </p>
            ) : (
              <p className="text-center text-[11px] text-muted">Preview is up to date</p>
            )}
          </div>

          <div className="border-t border-line bg-soft/60 px-5 py-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
                Recent exports
              </p>
              <FileText className="size-3.5 text-muted" />
            </div>
            {history.length === 0 ? (
              <p className="text-[11.5px] leading-relaxed text-muted">
                Exported files will appear here. Nothing is uploaded — exports run entirely in your browser.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {history.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 rounded-lg bg-surface px-2.5 py-2 ring-1 ring-line">
                    <span className="grid size-6 shrink-0 place-items-center rounded-md bg-brand-soft text-brand">
                      <FileText className="size-3" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11.5px] font-semibold text-ink">{item.name}</span>
                      <span className="block text-[9.5px] text-muted">{item.time}</span>
                    </span>
                    <Badge tone={item.format === 'PDF' ? 'violet' : 'teal'}>{item.format}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <div className="min-w-0 xl:col-span-2">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-lg bg-brand-soft text-brand">
                  <FileText className="size-3.5" />
                </span>
                <div>
                  <p className="text-[12px] font-semibold text-ink">Report preview</p>
                  <p className="text-[11px] text-muted">
                    {config.rows.length} rows · {generatedMeta.kind} report
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="success" dot>
                  Ready
                </Badge>
                <button
                  type="button"
                  onClick={handleCsvExport}
                  className="grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-soft hover:text-ink"
                  title="Download CSV"
                  aria-label="Download CSV"
                >
                  <Download className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handlePdfExport}
                  className="grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-soft hover:text-ink"
                  title="Print / PDF"
                  aria-label="Print report as PDF"
                >
                  <Printer className="size-3.5" />
                </button>
              </div>
            </div>

            <div className="bg-soft/35 p-4 sm:p-5">
              <div className="rounded-xl border border-line bg-surface p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-navy text-white">
                      <BarChart3 className="size-5" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold tracking-[0.14em] text-brand uppercase">
                        ShopSmart Analytics
                      </p>
                      <h3 className="mt-0.5 text-base font-bold tracking-tight text-ink">{config.title}</h3>
                      <p className="mt-0.5 text-[11.5px] text-muted">{config.description}</p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] text-muted">Generated</p>
                    <p className="text-[11px] font-semibold text-ink">
                      {new Date().toLocaleDateString('en-US', { dateStyle: 'medium' })}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {formatDate(generatedMeta.start)} – {formatDate(generatedMeta.end)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                  {summaryTotal.map((item) => (
                    <div key={item.label} className="rounded-lg border border-line bg-soft/70 p-3">
                      <p className="text-[9px] font-semibold tracking-[0.06em] text-muted uppercase">
                        {item.label}
                      </p>
                      <p className="mt-1 text-[14px] font-bold text-ink tabular">{item.value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  {previewRows.length === 0 ? (
                    <EmptyState
                      compact
                      title="No rows in this report"
                      description="Try a wider date range or a different report type."
                    />
                  ) : (
                    <Table minWidth={640}>
                      <THead>
                        <tr>
                          {config.columns.map((column) => (
                            <Th key={column.key} align={column.align === 'right' ? 'right' : 'left'}>
                              {column.label}
                            </Th>
                          ))}
                        </tr>
                      </THead>
                      <TBody>
                        {previewRows.map((row, index) => (
                          <Tr key={index} className="hover:bg-soft/60">
                            {config.columns.map((column) => (
                              <Td
                                key={column.key}
                                align={column.align === 'right' ? 'right' : 'left'}
                                className={cn('whitespace-nowrap', column.key === 'period' || column.key === 'product' || column.key === 'customer' ? 'font-medium text-ink' : 'tabular')}
                              >
                                {row[column.key] ?? '—'}
                              </Td>
                            ))}
                          </Tr>
                        ))}
                      </TBody>
                    </Table>
                  )}
                </div>

                {config.rows.length > 8 ? (
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                    <p className="text-[11px] text-muted">
                      Showing {previewRows.length} of {config.rows.length} rows
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAllRows((current) => !current)}
                      className="text-[11.5px] font-semibold text-brand hover:text-brand-strong"
                    >
                      {showAllRows ? 'Show fewer rows' : `View all ${config.rows.length} rows`}
                    </button>
                  </div>
                ) : null}

                <div className="mt-4 flex flex-col gap-1 border-t border-line pt-3 text-[9px] text-muted sm:flex-row sm:items-center sm:justify-between">
                  <span>ShopSmart Analytics · E-commerce intelligence</span>
                  <span>Mock data demonstration · {formatNumberSafe(orders.length)} orders analysed</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-line px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11.5px] text-muted">
                Exports include all {config.rows.length} rows, not just the visible preview.
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={handleCsvExport}>
                  <Download className="size-3.5" />
                  CSV
                </Button>
                <Button variant="primary" size="sm" onClick={handlePdfExport}>
                  <Printer className="size-3.5" />
                  PDF
                </Button>
              </div>
            </div>
          </Card>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-xl border border-line bg-surface/60 px-4 py-3 text-[11.5px] text-muted">
            <span>
              <span className="font-semibold text-ink-soft">Selected:</span> {selectedReport.title}
            </span>
            <span>
              <span className="font-semibold text-ink-soft">Rows:</span> {config.rows.length}
            </span>
            <span>
              <span className="font-semibold text-ink-soft">CSV:</span> spreadsheet-ready
            </span>
            <span>
              <span className="font-semibold text-ink-soft">PDF:</span> print dialog → Save as PDF
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function formatNumberSafe(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}
