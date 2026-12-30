import { useState } from 'react'

function cleanHeader(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
}

function parseWorksheet(rows) {
  if (!rows.length) throw new Error('The selected worksheet is empty.')
  const headers = rows[0].map(cleanHeader)
  const nameIndex = headers.indexOf('name')
  const numberIndex = headers.indexOf('lottery number')
  if (nameIndex < 0 || numberIndex < 0) {
    throw new Error('The first row must contain Name and Lottery Number columns.')
  }

  const valid = []
  const rejected = []
  const seen = new Set()
  rows.slice(1).forEach((row, index) => {
    const sourceRow = index + 2
    const name = String(row[nameIndex] ?? '').trim()
    const number = String(row[numberIndex] ?? '').trim()
    if (!name || !number) {
      rejected.push({ row: sourceRow, reason: 'Name and lottery number are required.' })
    } else if (/[.#$\[\]/\u0000-\u001f\u007f]/.test(number)) {
      rejected.push({ row: sourceRow, reason: 'Lottery number contains characters Firebase cannot use in a database key.' })
    } else if (seen.has(number)) {
      rejected.push({ row: sourceRow, reason: `Duplicate number ${number} in this file.` })
    } else {
      seen.add(number)
      valid.push({ name, number, row: sourceRow })
    }
  })
  return { valid, rejected }
}

export default function ExcelImport({ onImport, disabled }) {
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [summary, setSummary] = useState(null)

  async function readFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    setError('')
    setSummary(null)
    setPreview(null)
    if (!file) return
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      setError('Choose an .xlsx, .xls, or .csv file.')
      return
    }
    try {
      const XLSX = await import('xlsx')
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', raw: false })
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '', raw: false })
      setPreview(parseWorksheet(rows))
    } catch (readError) {
      setError(readError.message || 'Could not read this spreadsheet.')
    }
  }

  async function importRows() {
    if (!preview) return
    setBusy(true)
    setError('')
    setSummary(null)
    try {
      const result = await onImport(preview.valid)
      setSummary({
        imported: result.saved,
        skipped: result.duplicates.length + preview.rejected.length,
        failed: result.failed.length,
        total: preview.valid.length + preview.rejected.length,
        firstFailure: result.failed[0] || null,
      })
      setPreview(null)
    } catch (importError) {
      setError(importError.message || 'Import failed. Check the Firebase connection and rules.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-5 border-t border-gray-200 pt-4">
      <h3 className="text-sm font-semibold text-black">Import Excel / CSV</h3>
      <p className="mt-1 text-xs text-gray-600">Columns: Name and Lottery Number. Existing numbers are kept.</p>
      <label className={`mt-3 inline-flex cursor-pointer rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-800 hover:bg-red-100 ${disabled || busy ? 'pointer-events-none opacity-60' : ''}`}>
        Choose file
        <input type="file" accept=".xlsx,.xls,.csv" onChange={readFile} disabled={disabled || busy} className="sr-only" />
      </label>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-800">{error}</p>}
      {preview && <div className="mt-4 rounded-xl border border-gray-200 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-black">Preview: {preview.valid.length} ready, {preview.rejected.length} invalid or repeated</p>
          <button type="button" onClick={importRows} disabled={busy || disabled} className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60">{busy ? 'Importing…' : 'Import valid rows'}</button>
        </div>
        <div className="mt-3 max-h-56 overflow-auto rounded-lg border border-gray-100">
          {preview.valid.slice(0, 100).map((item) => <div key={`${item.row}-${item.number}`} className="grid grid-cols-[1fr_auto] gap-3 border-b border-gray-100 px-3 py-2 text-sm last:border-0"><span className="truncate text-black">{item.name}</span><span className="font-mono text-gray-700">{item.number}</span></div>)}
        </div>
        {preview.rejected.length > 0 && <div className="mt-3 text-xs text-red-800"><p className="font-semibold">Rows to skip</p><ul className="mt-1 max-h-24 list-inside list-disc overflow-auto">{preview.rejected.slice(0, 30).map((item) => <li key={`${item.row}-${item.reason}`}>Row {item.row}: {item.reason}</li>)}</ul></div>}
      </div>}
      {summary && <div role="status" className={`mt-3 rounded-xl px-3.5 py-3 text-sm font-medium ${summary.failed ? 'bg-red-50 text-red-900' : 'bg-green-50 text-green-900'}`}>
        <p>Import finished: {summary.imported} imported, {summary.skipped} skipped, {summary.failed} failed (of {summary.total} rows).</p>
        {summary.firstFailure && <p className="mt-1 break-words text-xs">First failure{summary.firstFailure.path ? ` at /${summary.firstFailure.path}` : ''} — {summary.firstFailure.code || 'unknown'}: {summary.firstFailure.message || summary.firstFailure.reason || 'Unknown Firebase error'}</p>}
      </div>}
    </div>
  )
}
