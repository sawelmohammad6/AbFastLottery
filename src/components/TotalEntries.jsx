import { useEffect, useMemo, useState } from 'react'
import { onValue, ref } from 'firebase/database'
import { useLanguage } from '../i18n/LanguageContext.jsx'

function summarizeEntries(records, language, missingName) {
  const entries = Object.values(records || {})
  const participants = new Map()
  for (const entry of entries) {
    const name = String(entry?.participantName || '').trim() || missingName
    const key = name.toLocaleLowerCase()
    const current = participants.get(key) || { name, total: 0 }
    current.total += 1
    participants.set(key, current)
  }
  return {
    totalTickets: entries.length,
    participants: [...participants.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, language)),
  }
}

export default function TotalEntries({ database }) {
  const { language, t } = useLanguage()
  const [records, setRecords] = useState(null)
  const [error, setError] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => onValue(
    ref(database, 'lotteryNumbers'),
    (snapshot) => {
      setRecords(snapshot.val() || {})
      setError(false)
    },
    () => {
      setError(true)
      setRecords(null)
    },
  ), [database])

  const summary = useMemo(() => records === null ? null : summarizeEntries(records, language, t('nameUnavailable')), [records, language, t])

  return <section className="rounded-2xl border border-green-200 bg-white shadow-sm">
    <button type="button" aria-expanded={expanded} aria-controls="total-entry-details" onClick={() => setExpanded((value) => !value)} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left hover:bg-green-50/60 focus:outline-none focus:ring-4 focus:ring-green-100 sm:px-5">
      <span>
        <span className="block text-xs font-semibold uppercase tracking-wide text-gray-600">{t('totalEntries')}</span>
        <span className="mt-0.5 block text-2xl font-extrabold tabular-nums text-green-800" aria-live="polite">{error ? '—' : summary ? summary.totalTickets : t('countLoading')}</span>
      </span>
      <span className="flex items-center gap-2 text-right">
        <span className="text-xs font-semibold text-green-800 sm:text-sm">{error ? t('totalEntriesUnavailable') : summary ? t('uniqueParticipantsCount', { count: summary.participants.length }) : t('loadingEntries')}</span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className={`h-5 w-5 shrink-0 text-green-800 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2"><path d="m5 7 5 5 5-5" /></svg>
      </span>
    </button>
    {expanded && <div id="total-entry-details" className="border-t border-gray-100 px-4 pb-4 pt-3 sm:px-5">
      {error ? <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-800">{t('totalEntriesError')}</p> : !summary ? <p role="status" className="py-3 text-center text-sm text-gray-600">{t('loadingEntries')}</p> : <>
        <p className="mb-3 text-sm font-semibold text-black">{t('uniqueParticipantsCount', { count: summary.participants.length })}</p>
        {summary.participants.length ? <div className="overflow-hidden rounded-xl border border-gray-200">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="bg-green-50 text-xs font-bold uppercase tracking-wide text-green-900"><tr><th className="w-[68%] px-3 py-3 sm:px-4">{t('participantName')}</th><th className="px-3 py-3 text-right sm:px-4">{t('ticketTotal')}</th></tr></thead>
            <tbody>{summary.participants.map((participant, index) => <tr key={`${participant.name}-${index}`} className="border-t border-gray-100 even:bg-gray-50/70"><td className="break-words px-3 py-3 text-black sm:px-4">{participant.name}</td><td className="px-3 py-3 text-right font-bold tabular-nums text-green-800 sm:px-4">{participant.total}</td></tr>)}</tbody>
          </table>
        </div> : <p className="rounded-xl bg-gray-50 px-3.5 py-3 text-sm text-gray-600">{t('noEntries')}</p>}
      </>}
    </div>}
  </section>
}
