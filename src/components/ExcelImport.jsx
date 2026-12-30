import { useState } from 'react'

function cleanHeader(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
}

function parseWorksheet(rows) {
  if (!rows.length) throw new Error('The selected worksheet is empty.')
  const headers = rows[0].map(cleanHeader)
  const nameIndex = headers.indexOf('name')
  const numberIndex = headers.indexOf('lottery number')
  if (nameIndex < 0 || numberIndex < 0) throw new Error('The first row must contain Name and Lottery Number columns.')

  const valid = []
  const skipped = []
  const failed = []
  const seen = new Map()
  rows.slice(1).forEach((row, index) => {
    const sourceRow = index + 2
    const name = String(row[nameIndex] ?? '').trim()
    const number = String(row[numberIndex] ?? '').trim()
    if (!name || !number) {
      failed.push({ name, number, row: sourceRow, reason: !name && !number ? 'Participant name and lottery number are both missing.' : !name ? 'Participant name is missing.' : 'Lottery number is missing.' })
    } else if (/[.#$\[\]/\u0000-\u001f\u007f]/.test(number)) {
      failed.push({ name, number, row: sourceRow, reason: 'Lottery number contains characters Firebase cannot use in a database key.' })
    } else if (seen.has(number)) {
      const existingOwnerName = seen.get(number)
      skipped.push({ name, number, row: sourceRow, existingOwnerName, reason: `Lottery number ${number} already appears earlier in this file under ${existingOwnerName}.` })
    } else {
      seen.set(number, name)
      valid.push({ name, number, row: sourceRow })
    }
  })
  return { valid, skipped, failed }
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
      const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '', raw: false, blankrows: true })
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
      const result = preview.valid.length ? await onImport(preview.valid) : { saved: 0, savedRows: [], duplicates: [], failed: [] }
      const skippedRows = [...preview.skipped, ...result.duplicates]
      const failedRows = [...preview.failed, ...result.failed]
      setSummary({
        imported: result.saved,
        skipped: skippedRows.length,
        failed: failedRows.length,
        total: result.saved + skippedRows.length + failedRows.length,
        importedRows: result.savedRows || [],
        skippedRows,
        failedRows,
      })
      setPreview(null)
    } catch (importError) {
      setError(importError.message || 'Import failed. Check the Firebase connection and rules.')
    } finally {
      setBusy(false)
    }
  }

  async function downloadRejectedRows() {
    if (!summary) return
    const rows = [
      ...summary.skippedRows.map((item) => ({ Status: 'Skipped', 'Participant Name': item.name || '', 'Lottery Number': item.number || '', 'Existing Owner Name': item.existingOwnerName || '', 'Source Row': item.row || '', Reason: item.reason || 'Duplicate number already exists in Firebase.' })),
      ...summary.failedRows.map((item) => ({ Status: 'Failed', 'Participant Name': item.name || '', 'Lottery Number': item.number || '', 'Existing Owner Name': '', 'Source Row': item.row || '', Reason: item.code ? `${item.code}: ${item.message}` : item.reason || item.message || 'Import failed.' })),
    ]
    if (!rows.length) return
    const XLSX = await import('xlsx')
    const sheet = XLSX.utils.json_to_sheet(rows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, sheet, 'Skipped and Failed')
    XLSX.writeFile(workbook, 'lottery-import-skipped-failed.xlsx')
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
          <p className="text-sm font-semibold text-black">Preview: {preview.valid.length} ready, {preview.skipped.length} skipped, {preview.failed.length} failed</p>
          <button type="button" onClick={importRows} disabled={busy || disabled} className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60">{busy ? 'Importing…' : 'Import rows'}</button>
        </div>
        <div className="mt-3 max-h-56 overflow-auto rounded-lg border border-gray-100">
          {preview.valid.map((item) => <div key={`${item.row}-${item.number}`} className="grid grid-cols-[1fr_auto] gap-3 border-b border-gray-100 px-3 py-2 text-sm last:border-0"><span className="truncate text-black">{item.name}</span><span className="font-mono text-gray-700">{item.number}</span></div>)}
        </div>
        {(preview.skipped.length > 0 || preview.failed.length > 0) && <div className="mt-3 space-y-3 text-xs">
          {preview.skipped.length > 0 && <ImportRowsList title="Skipped rows" items={preview.skipped} />}
          {preview.failed.length > 0 && <ImportRowsList title="Failed rows" items={preview.failed} />}
        </div>}
      </div>}
      {summary && <div role="status" className={`mt-3 rounded-xl px-3.5 py-3 text-sm font-medium ${summary.failed ? 'bg-red-50 text-red-900' : 'bg-green-50 text-green-900'}`}>
        <p>Total rows: {summary.total} · Imported: {summary.imported} · Skipped: {summary.skipped} · Failed: {summary.failed}</p>
        <div className="mt-3 space-y-3 font-normal">
          {summary.importedRows.length > 0 && <ImportRowsList title="Successfully imported" items={summary.importedRows} />}
          {summary.skippedRows.length > 0 && <ImportRowsList title="Skipped rows" items={summary.skippedRows} />}
          {summary.failedRows.length > 0 && <ImportRowsList title="Failed rows" items={summary.failedRows} />}
        </div>
        {(summary.skippedRows.length > 0 || summary.failedRows.length > 0) && <button type="button" onClick={downloadRejectedRows} className="mt-4 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-800 hover:bg-red-50">Download Skipped / Failed Records (.xlsx)</button>}
      </div>}
    </div>
  )
}

function ImportRowsList({ title, items }) {
  return <section>
    <h4 className="font-semibold">{title} ({items.length})</h4>
    <ul className="mt-1 max-h-64 space-y-1 overflow-auto rounded-lg border border-black/10 bg-white p-2 text-xs font-normal text-black">
      {items.map((item, index) => <li key={`${item.row || 'db'}-${item.number || 'blank'}-${index}`} className="rounded-md border-b border-gray-100 px-2 py-2 last:border-0">
        <p><span className="font-semibold">Name:</span> {item.name || '(missing)'}</p>
        <p><span className="font-semibold">Lottery Number:</span> <span className="font-mono">{item.number || '(missing)'}</span></p>
        {item.existingOwnerName && <p><span className="font-semibold">Existing owner:</span> {item.existingOwnerName}</p>}
        <p className="break-words text-gray-700"><span className="font-semibold">Reason:</span> {item.reason || (item.code ? `${item.code}: ${item.message}` : 'Imported successfully.')}</p>
      </li>)}
    </ul>
  </section>
}
