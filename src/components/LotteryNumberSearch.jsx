import { useEffect, useRef, useState } from 'react'
import { get, ref } from 'firebase/database'

const SEARCH_TIMEOUT_MS = 12000

function invalidKey(value) {
  return /[.#$\[\]\/\u0000-\u001f\u007f]/.test(value)
}

function getErrorMessage(error) {
  if (error?.code === 'search/timeout') return 'Firebase did not respond in time. Check your connection and try again.'
  if (String(error?.code || '').includes('PERMISSION_DENIED') || String(error?.message || '').includes('PERMISSION_DENIED')) {
    return 'Firebase denied this lookup. The public lottery-number read rule may not be published yet.'
  }
  if (String(error?.code || '').includes('NETWORK') || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return 'Could not connect to Firebase. Check your internet connection and try again.'
  }
  return `Firebase search failed: ${error?.message || 'Please try again.'}`
}

export default function LotteryNumberSearch({ database }) {
  const inputRef = useRef(null)
  const [number, setNumber] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  async function searchNumber(event) {
    event.preventDefault()
    const exactNumber = number.trim()
    if (!exactNumber || loading) return
    if (invalidKey(exactNumber)) {
      setResult({ status: 'error', message: 'Enter a lottery number without database key symbols.' })
      return
    }

    setLoading(true)
    setResult({ status: 'loading', number: exactNumber })
    let timeoutId
    try {
      const snapshot = await Promise.race([
        get(ref(database, `lotteryNumbers/${exactNumber}`)),
        new Promise((_, reject) => {
          timeoutId = window.setTimeout(() => {
            const timeoutError = new Error('Firebase lookup timed out.')
            timeoutError.code = 'search/timeout'
            reject(timeoutError)
          }, SEARCH_TIMEOUT_MS)
        }),
      ])

      if (snapshot.exists()) {
        const record = snapshot.val()
        if (String(record.lotteryNumber ?? exactNumber) === exactNumber) {
          setResult({ status: 'found', number: exactNumber, name: record.participantName || 'Participant name unavailable' })
        } else {
          setResult({ status: 'not-found', number: exactNumber })
        }
      } else {
        setResult({ status: 'not-found', number: exactNumber })
      }
    } catch (error) {
      setResult({ status: 'error', message: getErrorMessage(error) })
    } finally {
      window.clearTimeout(timeoutId)
      setLoading(false)
    }
  }

  function clearSearch() {
    setNumber('')
    setResult(null)
    inputRef.current?.focus()
  }

  return (
    <section aria-labelledby="lottery-search-heading" className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-lg shadow-gray-900/5">
      <div className="px-5 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-green-700">Fast lottery lookup</p>
          <h2 id="lottery-search-heading" className="mt-2 text-2xl font-bold tracking-tight text-black sm:text-3xl">Find a ticket owner</h2>
          <p className="mt-2 text-sm text-gray-600 sm:text-base">Enter the complete lottery number to search.</p>
          <form onSubmit={searchNumber} className="mt-5 flex flex-col gap-2 sm:flex-row">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Lottery number</span>
              <input ref={inputRef} type="text" inputMode="numeric" autoComplete="off" spellCheck="false" placeholder="Enter Lottery Number..." value={number} onChange={(event) => setNumber(event.target.value)} disabled={loading} className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-lg font-semibold tracking-wide text-black outline-none placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-gray-400 focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:cursor-not-allowed disabled:bg-gray-50" />
            </label>
            <button type="submit" disabled={loading || !number.trim()} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-green-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-200 disabled:cursor-not-allowed disabled:bg-gray-300">
              {loading && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {loading ? 'Searching…' : 'Search'}
            </button>
            <button type="button" onClick={clearSearch} disabled={loading} className="min-h-12 rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus:outline-none focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:opacity-50">Clear</button>
          </form>
        </div>
      </div>
      {result && <SearchResult result={result} />}
    </section>
  )
}

function SearchResult({ result }) {
  if (result.status === 'loading') {
    return <div role="status" aria-live="polite" className="border-t border-gray-100 px-5 py-5 text-center text-sm text-gray-600 sm:px-8">Looking up <span className="font-bold text-black">{result.number}</span>…</div>
  }

  if (result.status === 'found') {
    return (
      <div role="status" aria-live="polite" className="lottery-result-pop border-t border-green-200 bg-green-50 px-5 py-6 sm:px-8">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-sm font-extrabold tracking-[0.14em] text-green-800">MATCH FOUND!</p><p className="mt-1 text-2xl font-bold tracking-tight text-black sm:text-3xl">{result.name}</p></div>
          <div className="rounded-2xl border border-green-200 bg-white px-5 py-3 text-center shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-gray-600">Lottery number</p><p className="mt-1 text-3xl font-extrabold tabular-nums tracking-wider text-green-700">{result.number}</p></div>
        </div>
      </div>
    )
  }

  if (result.status === 'not-found') {
    return <div role="status" aria-live="polite" className="border-t border-red-200 bg-red-50 px-5 py-5 sm:px-8"><p className="text-sm font-extrabold tracking-[0.12em] text-red-700">Lottery Number Not Found</p><p className="mt-1 text-sm text-black">This number does not belong to your group.</p></div>
  }

  return <div role="alert" className="border-t border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">{result.message}</div>
}
