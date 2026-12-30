import { useEffect, useState } from 'react'
import { browserLocalPersistence, onAuthStateChanged, setPersistence, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { get, ref } from 'firebase/database'
import { auth } from '../firebase/firebaseConfig.js'
import { saveLotteryRows } from '../firebase/lotteryRepository.js'
import ExcelImport from './ExcelImport.jsx'

const adminEmail = String(import.meta.env.VITE_FIREBASE_OWNER_EMAIL || '').trim().toLowerCase()

function signInMessage(error) {
  if (error?.code === 'auth/configuration-not-found' || error?.code === 'auth/operation-not-allowed') {
    return 'Email/password sign-in is not enabled in Firebase Authentication for this project.'
  }
  if (error?.code === 'auth/invalid-api-key') {
    return 'Firebase configuration was rejected. Check the Web app API key in your environment settings.'
  }
  return error?.message || 'Could not sign in. Check the admin email and password.'
}

function databaseErrorMessage(error) {
  const code = error?.code || error?.error?.code
  const message = error?.message || error?.reason || error?.error?.message || 'Unknown Firebase error'
  const detail = `${code || ''} ${message}`
  if (detail.includes('PERMISSION_DENIED')) {
    return `Firebase write failed${error?.path ? ` at /${error.path}` : ''} — ${code || 'PERMISSION_DENIED'}: ${message}. Confirm the signed-in email is ${adminEmail} and publish the admin-only rules to project abfastlottery.`
  }
  if (detail.includes('NETWORK') || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return `Firebase connection failed${error?.path ? ` at /${error.path}` : ''} — ${code || 'NETWORK_ERROR'}: ${message}`
  }
  return `Firebase write failed${error?.path ? ` at /${error.path}` : ''} — ${code || 'unknown'}: ${message}`
}

export default function AddLottery({ database }) {
  const [open, setOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [email, setEmail] = useState(adminEmail)
  const [password, setPassword] = useState('')
  const [signInError, setSignInError] = useState('')
  const [signingIn, setSigningIn] = useState(false)
  const [name, setName] = useState('')
  const [number, setNumber] = useState('')
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser)
    setAuthLoading(false)
    setSignInError('')
  }, (error) => {
    setSignInError(signInMessage(error))
    setAuthLoading(false)
  }), [])

  const isAdmin = Boolean(user?.email && adminEmail && user.email.toLowerCase() === adminEmail)

  async function submitSignIn(event) {
    event.preventDefault()
    setSigningIn(true)
    setSignInError('')
    try {
      await setPersistence(auth, browserLocalPersistence)
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
      if (credential.user.email?.toLowerCase() !== adminEmail) {
        await signOut(auth)
        setSignInError('This account is not the configured admin account.')
      } else {
        setPassword('')
      }
    } catch (error) {
      setSignInError(signInMessage(error))
    } finally {
      setSigningIn(false)
    }
  }

  async function submitLottery(event) {
    event.preventDefault()
    const cleanName = name.trim()
    const cleanNumber = number.trim()
    if (!cleanName || !cleanNumber) {
      setMessage({ type: 'error', text: 'Enter both a name and lottery number.' })
      return
    }

    setSaving(true)
    setMessage(null)
    try {
      const result = await persistRows([{ name: cleanName, number: cleanNumber }])
      if (result.saved) {
        setMessage({ type: 'success', text: `Added ${cleanNumber} for ${cleanName}.` })
        setName('')
        setNumber('')
      } else {
        const failure = result.failed?.[0]
        setMessage({ type: 'error', text: result.duplicates?.[0]?.reason || (failure ? databaseErrorMessage(failure) : 'The lottery entry could not be saved.') })
      }
    } catch (error) {
      setMessage({ type: 'error', text: databaseErrorMessage(error) })
    } finally {
      setSaving(false)
    }
  }

  async function persistRows(rows) {
    const currentUser = auth.currentUser
    const signedInEmail = currentUser?.email?.trim().toLowerCase() || ''
    if (!currentUser || signedInEmail !== adminEmail) {
      const error = new Error(`Signed-in email is ${signedInEmail || '(none)'}; expected ${adminEmail}.`)
      error.code = 'app/admin-email-mismatch'
      throw error
    }
    await currentUser.getIdToken(true)

    let participantSnapshot
    try {
      participantSnapshot = await get(ref(database, 'participants'))
    } catch (error) {
      error.path = 'participants'
      throw error
    }

    // Each lotteryNumbers/{number} transaction both checks for an existing
    // number and inserts only when absent; no collection download is needed.
    return saveLotteryRows(database, participantSnapshot.val() || {}, rows)
  }

  async function importRows(rows) {
    try {
      return await persistRows(rows)
    } catch (error) {
      return { saved: 0, duplicates: [], failed: rows.map((row) => ({ ...row, code: error?.code || 'unknown', message: error?.message || String(error), path: error?.path || 'admin session' })) }
    }
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
        <div><h2 className="text-base font-semibold text-black">Add Lottery</h2><p className="mt-0.5 text-sm text-gray-600">Admin only</p></div>
        <button type="button" onClick={() => setOpen((current) => !current)} className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-100">{open ? 'Close' : 'Add Lottery'}</button>
      </div>

      {open && <div className="border-t border-gray-200 p-4 sm:p-5">
        {!adminEmail ? (
          <p role="alert" className="text-sm text-red-700">Set VITE_FIREBASE_OWNER_EMAIL to the admin email in your deployment environment.</p>
        ) : authLoading ? (
          <p role="status" className="text-sm text-gray-600">Checking admin session…</p>
        ) : !user ? (
          <form onSubmit={submitSignIn} className="mx-auto max-w-md space-y-3">
            <label className="block"><span className="mb-1 block text-sm font-medium text-black">Admin email</span><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-gray-300 px-3.5 py-3 text-sm text-black outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100" /></label>
            <label className="block"><span className="mb-1 block text-sm font-medium text-black">Password</span><input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-gray-300 px-3.5 py-3 text-sm text-black outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100" /></label>
            {signInError && <p role="alert" className="text-sm text-red-700">{signInError}</p>}
            <button type="submit" disabled={signingIn} className="w-full rounded-xl bg-green-700 px-4 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-wait disabled:opacity-70">{signingIn ? 'Signing in…' : 'Admin sign in'}</button>
          </form>
        ) : !isAdmin ? (
          <div className="flex flex-wrap items-center justify-between gap-3"><p role="alert" className="text-sm text-red-700">This signed-in account is not the configured admin.</p><button type="button" onClick={() => signOut(auth)} className="text-sm font-semibold text-green-800">Sign out</button></div>
        ) : (
          <div className="mx-auto max-w-xl">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-gray-600">Admin session active for <span className="font-semibold text-black">{user.email}</span></p><button type="button" onClick={() => signOut(auth)} className="text-sm font-semibold text-red-700 hover:text-red-800">Log out</button></div>
            <form onSubmit={submitLottery} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" noValidate>
              <label className="block"><span className="mb-1 block text-sm font-medium text-black">Participant Name</span><input value={name} onChange={(event) => setName(event.target.value)} disabled={saving} className="w-full rounded-xl border border-gray-300 px-3 py-3 text-sm text-black outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:bg-gray-50" /></label>
              <label className="block"><span className="mb-1 block text-sm font-medium text-black">Lottery Number</span><input type="text" inputMode="numeric" value={number} onChange={(event) => setNumber(event.target.value)} disabled={saving} className="w-full rounded-xl border border-gray-300 px-3 py-3 text-sm text-black outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:bg-gray-50" /></label>
              <button type="submit" disabled={saving} className="self-end rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-wait disabled:bg-gray-300">{saving ? 'Adding…' : 'Add'}</button>
            </form>
            {message && <p role={message.type === 'error' ? 'alert' : 'status'} className={`mt-3 rounded-xl px-3.5 py-3 text-sm font-medium ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{message.text}</p>}
            <ExcelImport onImport={importRows} disabled={saving} />
          </div>
        )}
      </div>}
    </section>
  )
}
