import { downloadFile, toCsv } from './format'
import type { ReportConfig } from '../types'

const escapeHtml = (value: string | number): string =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export const exportCsv = (config: ReportConfig, filename: string): void => {
  const headers = config.columns.map((column) => column.label)
  const rows = config.rows.map((row) =>
    config.columns.map((column) => row[column.key] ?? ''),
  )
  const csv = toCsv(headers, rows)
  downloadFile(csv, `${filename}.csv`, 'text/csv;charset=utf-8;')
}

export const exportPdf = (config: ReportConfig, filename: string): boolean => {
  const printWindow = window.open('', '_blank', 'width=1100,height=800')
  if (!printWindow) return false

  const summaryHtml = config.summary
    .map(
      (item) => `
        <div class="summary-item">
          <span>${escapeHtml(item.label)}</span>
          <strong>${escapeHtml(item.value)}</strong>
        </div>`,
    )
    .join('')

  const headerHtml = config.columns
    .map((column) => `<th class="${column.align === 'right' ? 'right' : ''}">${escapeHtml(column.label)}</th>`)
    .join('')

  const rowsHtml = config.rows
    .map(
      (row) => `
        <tr>${config.columns
          .map(
            (column) =>
              `<td class="${column.align === 'right' ? 'right' : ''}">${escapeHtml(row[column.key] ?? '')}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('')

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(config.title)} — ShopSmart Analytics</title>
    <style>
      * { box-sizing: border-box; }
      body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #0b1b33; margin: 0; padding: 40px; background: #fff; }
      .brand { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #0a1f3d; padding-bottom: 18px; }
      .brand h1 { margin: 0; font-size: 24px; letter-spacing: -0.5px; }
      .brand p { margin: 4px 0 0; color: #687b94; font-size: 12px; }
      .badge { background: #eaf1ff; color: #1d4ed8; font-size: 11px; font-weight: 700; padding: 6px 12px; border-radius: 999px; letter-spacing: 0.04em; text-transform: uppercase; }
      .meta { display: flex; justify-content: space-between; color: #687b94; font-size: 11px; margin: 18px 0 24px; }
      .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 26px; }
      .summary-item { border: 1px solid #e5eaf2; border-radius: 10px; padding: 14px; background: #f8fafc; }
      .summary-item span { display: block; color: #687b94; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px; }
      .summary-item strong { font-size: 17px; }
      table { width: 100%; border-collapse: collapse; font-size: 11px; }
      th { background: #0a1f3d; color: #fff; text-align: left; padding: 10px 12px; font-weight: 600; }
      td { padding: 9px 12px; border-bottom: 1px solid #e5eaf2; }
      tr:nth-child(even) td { background: #f8fafc; }
      .right { text-align: right; }
      .footer { margin-top: 28px; border-top: 1px solid #e5eaf2; padding-top: 14px; display: flex; justify-content: space-between; color: #687b94; font-size: 10px; }
      @page { margin: 12mm; }
      @media print { body { padding: 0; } }
    </style>
  </head>
  <body>
    <div class="brand">
      <div>
        <h1>ShopSmart Analytics</h1>
        <p>E-commerce business intelligence report</p>
      </div>
      <span class="badge">${escapeHtml(config.kind)} report</span>
    </div>
    <div class="meta">
      <span><strong>${escapeHtml(config.title)}</strong> — ${escapeHtml(config.description)}</span>
      <span>Generated ${new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</span>
    </div>
    <div class="summary">${summaryHtml}</div>
    <table>
      <thead><tr>${headerHtml}</tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="footer">
      <span>ShopSmart Analytics · Academic project demonstration</span>
      <span>Confidential — for internal store use</span>
    </div>
    <script>
      window.addEventListener('load', function () {
        setTimeout(function () { window.print() }, 250)
      })
    </script>
  </body>
</html>`

  printWindow.document.open()
  printWindow.document.write(html)
  printWindow.document.close()
  printWindow.document.title = `${filename}.pdf`
  return true
}
