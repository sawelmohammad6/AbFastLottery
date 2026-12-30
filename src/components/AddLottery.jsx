import { useEffect, useRef, useState } from 'react'
import { browserLocalPersistence, onAuthStateChanged, setPersistence, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { get, ref } from 'firebase/database'
import { auth } from '../firebase/firebaseConfig.js'
import { saveLotteryRows } from '../firebase/lotteryRepository.js'
import { rebuildPublicStats } from '../firebase/publicStats.js'
import ExcelImport from './ExcelImport.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const adminEmail = String(import.meta.env.VITE_FIREBASE_OWNER_EMAIL || '').trim().toLowerCase()

function signInMessage(error) {
  if (error?.code === 'auth/configuration-not-found' || error?.code === 'auth/operation-not-allowed') return { key: 'emailPasswordDisabled' }
  if (error?.code === 'auth/invalid-api-key') return { key: 'invalidApiKey' }
  return error?.code ? { key: 'signInCodeError', params: { code: error.code } } : { key: 'signInFailed' }
}

function databaseErrorMessage(error, t) {
  const code = error?.code || error?.error?.code
  const message = error?.message || error?.reason || error?.error?.message || t('firebaseError')
  const detail = `${code || ''} ${message}`
  const params = { path: error?.path || 'unknown', code: code || 'unknown', message, admin: adminEmail }
  if (detail.includes('PERMISSION_DENIED')) return { key: 'writePermission', params }
  if (detail.includes('NETWORK') || (typeof navigator !== 'undefined' && !navigator.onLine)) return { key: 'writeNetwork', params }
  if (code === 'app/admin-email-mismatch') return { key: 'adminMismatch', params: { email: error?.actualEmail || '', admin: adminEmail } }
  return { key: 'writeFailed', params }
}

export default function AddLottery({ database }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [email, setEmail] = useState(adminEmail)
  const [password, setPassword] = useState('')
  const [signInError, setSignInError] = useState(null)
  const [signingIn, setSigningIn] = useState(false)
  const [name, setName] = useState('')
  const [number, setNumber] = useState('')
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)
  const statsReadyRef = useRef(false)
  const statsPromiseRef = useRef(null)
  const [statsError, setStatsError] = useState(null)

  useEffect(() => onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser)
    setAuthLoading(false)
    setSignInError('')
  }, (error) => {
    setSignInError(signInMessage(error))
    setAuthLoading(false)
  }), [t])

  const isAdmin = Boolean(user?.email && adminEmail && user.email.toLowerCase() === adminEmail)

  function ensurePublicStats() {
    if (statsReadyRef.current) return Promise.resolve()
    if (!statsPromiseRef.current) {
      statsPromiseRef.current = rebuildPublicStats(database)
        .then(() => {
          statsReadyRef.current = true
          setStatsError(null)
        })
        .catch((error) => {
          setStatsError(error)
          throw error
        })
        .finally(() => { statsPromiseRef.current = null })
    }
    return statsPromiseRef.current
  }

  useEffect(() => {
    if (!isAdmin) {
      statsReadyRef.current = false
      return
    }
    ensurePublicStats().catch(() => {})
  }, [isAdmin, database])

  async function submitSignIn(event) {
    event.preventDefault()
    setSigningIn(true)
    setSignInError('')
    try {
      await setPersistence(auth, browserLocalPersistence)
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
      if (credential.user.email?.toLowerCase() !== adminEmail) {
        await signOut(auth)
        setSignInError({ key: 'notConfiguredAdmin' })
      } else setPassword('')
    } catch (error) {
      setSignInError(signInMessage(error))
    } finally {
      setSigningIn(false)
    }
  }

  async function persistRows(rows) {
    const currentUser = auth.currentUser
    const signedInEmail = currentUser?.email?.trim().toLowerCase() || ''
    if (!currentUser || signedInEmail !== adminEmail) {
      const error = new Error(t('adminMismatch', { email: signedInEmail || '(none)', admin: adminEmail }))
      error.code = 'app/admin-email-mismatch'
      error.actualEmail = signedInEmail || '(none)'
      throw error
    }
    await currentUser.getIdToken(true)
    try { await ensurePublicStats() } catch { /* Preserve entry behavior if the summary rule has not been published yet. */ }
    let participantSnapshot
    try {
      participantSnapshot = await get(ref(database, 'participants'))
    } catch (error) {
      error.path = 'participants'
      throw error
    }
    return saveLotteryRows(database, participantSnapshot.val() || {}, rows)
  }

  async function submitLottery(event) {
    event.preventDefault()
    const cleanName = name.trim()
    const cleanNumber = number.trim()
    if (!cleanName || !cleanNumber) {
      setMessage({ type: 'error', key: 'missingEntry' })
      return
    }
    setSaving(true)
    setMessage(null)
    try {
      const result = await persistRows([{ name: cleanName, number: cleanNumber }])
      if (result.saved) {
        setMessage(result.countFailures?.length
          ? { type: 'error', key: 'entrySavedStatsFailed', params: { number: cleanNumber, name: cleanName } }
          : { type: 'success', key: 'addedEntry', params: { number: cleanNumber, name: cleanName } })
        setName('')
        setNumber('')
      } else if (result.duplicates?.[0]) {
        const duplicate = result.duplicates[0]
        setMessage({ type: 'error', key: 'duplicateNumber', params: { number: cleanNumber, owner: duplicate.existingOwnerName ? t('ownerSuffix', { name: duplicate.existingOwnerName }) : '' } })
      } else {
        setMessage({ type: 'error', ...databaseErrorMessage(result.failed?.[0] || {}, t) })
      }
    } catch (error) {
      setMessage({ type: 'error', ...databaseErrorMessage(error, t) })
    } finally {
      setSaving(false)
    }
  }

  async function importRows(rows) {
    try {
      return await persistRows(rows)
    } catch (error) {
      return { saved: 0, savedRows: [], duplicates: [], failed: rows.map((row) => ({ ...row, code: error?.code || 'unknown', message: error?.message || String(error), path: error?.path || 'admin session' })) }
    }
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
        <div><h2 className="text-base font-semibold text-black">{t('addLottery')}</h2><p className="mt-0.5 text-sm text-gray-600">{t('adminOnly')}</p></div>
        <button type="button" onClick={() => setOpen((current) => !current)} className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-100">{open ? t('close') : t('addLottery')}</button>
      </div>
      {open && <div className="border-t border-gray-200 p-4 sm:p-5">
        {!adminEmail ? <p role="alert" className="text-sm text-red-700">{t('adminEmailRequired')}</p> : authLoading ? <p role="status" className="text-sm text-gray-600">{t('checkingSession')}</p> : !user ? (
          <form onSubmit={submitSignIn} className="mx-auto max-w-md space-y-3">
            <label className="block"><span className="mb-1 block text-sm font-medium text-black">{t('adminEmail')}</span><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-gray-300 px-3.5 py-3 text-sm text-black outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100" /></label>
            <label className="block"><span className="mb-1 block text-sm font-medium text-black">{t('password')}</span><input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-gray-300 px-3.5 py-3 text-sm text-black outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100" /></label>
            {signInError && <p role="alert" className="text-sm text-red-700">{t(signInError.key, signInError.params)}</p>}
            <button type="submit" disabled={signingIn} className="w-full rounded-xl bg-green-700 px-4 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-wait disabled:opacity-70">{signingIn ? t('signingIn') : t('adminSignIn')}</button>
          </form>
        ) : !isAdmin ? (
          <div className="flex flex-wrap items-center justify-between gap-3"><p role="alert" className="text-sm text-red-700">{t('signedInNotAdmin')}</p><button type="button" onClick={() => signOut(auth)} className="text-sm font-semibold text-green-800">{t('logOut')}</button></div>
        ) : (
          <div className="mx-auto max-w-xl">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-gray-600">{t('sessionActive')} <span className="font-semibold text-black">{user.email}</span></p><button type="button" onClick={() => signOut(auth)} className="text-sm font-semibold text-red-700 hover:text-red-800">{t('logOut')}</button></div>
            {statsError && <p role="alert" className="mb-3 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-800">{t('publicStatsSyncError')}</p>}
            <form onSubmit={submitLottery} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" noValidate>
              <label className="block"><span className="mb-1 block text-sm font-medium text-black">{t('participantName')}</span><input value={name} onChange={(event) => setName(event.target.value)} disabled={saving} className="w-full rounded-xl border border-gray-300 px-3 py-3 text-sm text-black outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:bg-gray-50" /></label>
              <label className="block"><span className="mb-1 block text-sm font-medium text-black">{t('lotteryNumber')}</span><input type="text" inputMode="numeric" value={number} onChange={(event) => setNumber(event.target.value)} disabled={saving} className="w-full rounded-xl border border-gray-300 px-3 py-3 text-sm text-black outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:bg-gray-50" /></label>
              <button type="submit" disabled={saving} className="self-end rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-wait disabled:bg-gray-300">{saving ? t('adding') : t('add')}</button>
            </form>
            {message && <p role={message.type === 'error' ? 'alert' : 'status'} className={`mt-3 rounded-xl px-3.5 py-3 text-sm font-medium ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{t(message.key, message.params)}</p>}
            <ExcelImport onImport={importRows} disabled={saving} />
          </div>
        )}
      </div>}
    </section>
  )
}
