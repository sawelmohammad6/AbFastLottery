import { useEffect, useRef, useState } from 'react'

const EDGE_GAP = 8

function randomArenaPosition(button, popup, arena) {
  const buttonRect = button.getBoundingClientRect()
  const popupRect = popup.getBoundingClientRect()
  const arenaRect = arena.getBoundingClientRect()
  const leftEdge = Math.max(EDGE_GAP, arenaRect.left - popupRect.left)
  const topEdge = Math.max(EDGE_GAP, arenaRect.top - popupRect.top)
  const rightEdge = Math.min(popupRect.width - buttonRect.width - EDGE_GAP, arenaRect.right - popupRect.left - buttonRect.width)
  const bottomEdge = Math.min(popupRect.height - buttonRect.height - EDGE_GAP, arenaRect.bottom - popupRect.top - buttonRect.height)
  return {
    x: leftEdge + Math.random() * Math.max(0, rightEdge - leftEdge),
    y: topEdge + Math.random() * Math.max(0, bottomEdge - topEdge),
  }
}

export default function WelcomePopup() {
  const [open, setOpen] = useState(true)
  const [noPosition, setNoPosition] = useState(null)
  const popupRef = useRef(null)
  const arenaRef = useRef(null)
  const noButtonRef = useRef(null)

  function dodge(event) {
    event.preventDefault()
    event.stopPropagation()
    if (noButtonRef.current && popupRef.current && arenaRef.current) {
      setNoPosition(randomArenaPosition(noButtonRef.current, popupRef.current, arenaRef.current))
    }
  }

  useEffect(() => {
    if (!noPosition) return undefined
    function repositionForViewport() {
      if (noButtonRef.current && popupRef.current && arenaRef.current) {
        setNoPosition(randomArenaPosition(noButtonRef.current, popupRef.current, arenaRef.current))
      }
    }
    window.addEventListener('resize', repositionForViewport)
    return () => window.removeEventListener('resize', repositionForViewport)
  }, [noPosition])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-green-950/45 p-4 backdrop-blur-sm" role="presentation">
      <section ref={popupRef} role="dialog" aria-modal="true" aria-labelledby="welcome-message" className="welcome-pop relative w-full max-w-md overflow-hidden rounded-[2rem] border border-green-100 bg-white px-5 py-8 text-center shadow-2xl shadow-green-950/20 sm:px-9 sm:py-10">
        <div aria-hidden="true" className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-green-100/80" />
        <div aria-hidden="true" className="absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-red-50" />
        <div ref={popupRef} className="relative">
          <div aria-hidden="true" className="mb-4 text-5xl">🏍️🎁</div>
          <p id="welcome-message" className="text-2xl font-extrabold leading-relaxed tracking-tight text-gray-950 sm:text-3xl">বাইক পেলে সায়েলকে গিফট করবো।</p>
          <div className="mt-7 flex items-center justify-center gap-3">
            <button type="button" autoFocus onClick={() => setOpen(false)} className="rounded-2xl bg-green-700 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-green-700/20 transition hover:-translate-y-0.5 hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-200 sm:min-w-36 sm:text-base">আমি রাজি</button>
            <button
              ref={noButtonRef}
              type="button"
              aria-disabled="true"
              aria-label="আমি রাজি না"
              onPointerEnter={dodge}
              onPointerDown={dodge}
              onTouchStart={dodge}
              onFocus={dodge}
              onClick={dodge}
              style={noPosition ? { position: 'absolute', left: noPosition.x, top: noPosition.y } : undefined}
              className="welcome-dodge rounded-2xl bg-red-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-700/20 focus:outline-none focus:ring-4 focus:ring-red-200 sm:min-w-36 sm:text-base"
            >আমি রাজি না</button>
          </div>
          <div ref={arenaRef} aria-hidden="true" className="mt-2 h-12 w-full" />
        </div>
      </section>
    </div>
  )
}
