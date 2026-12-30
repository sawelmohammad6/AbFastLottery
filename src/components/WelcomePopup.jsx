import { useState } from 'react'

export default function WelcomePopup() {
  const [open, setOpen] = useState(true)
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-green-950/45 p-4 backdrop-blur-sm" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="welcome-message" className="welcome-pop relative w-full max-w-md overflow-hidden rounded-[2rem] border border-green-100 bg-white px-6 py-8 text-center shadow-2xl shadow-green-950/20 sm:px-9 sm:py-10">
        <div aria-hidden="true" className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-green-100/80" />
        <div aria-hidden="true" className="absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-red-50" />
        <div className="relative">
          <div aria-hidden="true" className="mb-4 text-5xl">🏍️🎁</div>
          <p id="welcome-message" className="text-2xl font-extrabold leading-relaxed tracking-tight text-gray-950 sm:text-3xl">বাইক পেলে সায়েলকে গিফট করবো।</p>
          <button type="button" autoFocus onClick={() => setOpen(false)} className="mt-7 w-full rounded-2xl bg-green-700 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-green-700/20 transition hover:-translate-y-0.5 hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-200 sm:w-auto sm:min-w-40">আমি রাজি</button>
        </div>
      </section>
    </div>
  )
}
