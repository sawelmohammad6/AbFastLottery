import { useEffect, useMemo, useState } from 'react'
import { onValue, ref } from 'firebase/database'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function TotalEntries({ database }) {
  const { language, t } = useLanguage()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(null)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => onValue(
    ref(database, 'publicStats'),
    (snapshot) => {
      setStats(snapshot.val())
      setError(null)
    },
    (firebaseError) => {
      console.error('[TotalEntries] Firebase read failed at /publicStats', {
        code: firebaseError?.code || 'unknown',
        message: firebaseError?.message || 'No message supplied by Firebase.',
      })
      setError({ code: firebaseError?.code || 'unknown', message: firebaseError?.message || '' })
      setStats(null)
    },
  ), [database])

  const summary = useMemo(() => {
    if (!stats || !Number.isFinite(stats.totalTickets) || !stats.participants) return null
    const participants = Object.values(stats.participants).map((participant) => ({
      name: String(participant?.name || t('nameUnavailable')),
      total: Number.isFinite(participant?.totalTickets) ? participant.totalTickets : 0,
    })).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, language))
    return { totalTickets: stats.totalTickets, participants }
  }, [stats, language, t])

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
      {error ? <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-800">{t('totalEntriesError', { path: '/publicStats', code: error.code, message: error.message })}</p> : !summary ? <p role="status" className="py-3 text-center text-sm text-gray-600">{t('totalEntriesPending')}</p> : <>
        <p className="mb-3 text-sm font-semibold text-black">{t('uniqueParticipantsCount', { count: summary.participants.length })}</p>
        {summary.participants.length ? <div className="subtle-scrollbar max-h-[260px] overflow-y-auto overflow-x-hidden overscroll-contain rounded-xl border border-gray-200 sm:max-h-[500px]">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="sticky top-0 z-10 bg-green-50 text-xs font-bold uppercase tracking-wide text-green-900"><tr><th className="w-[68%] px-3 py-3 sm:px-4">{t('participantName')}</th><th className="px-3 py-3 text-right sm:px-4">{t('ticketTotal')}</th></tr></thead>
            <tbody>{summary.participants.map((participant, index) => <tr key={`${participant.name}-${index}`} className="border-t border-gray-100 even:bg-gray-50/70"><td className="break-words px-3 py-3 text-black sm:px-4">{participant.name}</td><td className="px-3 py-3 text-right font-bold tabular-nums text-green-800 sm:px-4">{participant.total}</td></tr>)}</tbody>
          </table>
        </div> : <p className="rounded-xl bg-gray-50 px-3.5 py-3 text-sm text-gray-600">{t('noEntries')}</p>}
      </>}
    </div>}
  </section>
}
