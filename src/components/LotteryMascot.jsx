export default function LotteryMascot({ mood, label }) {
  const happy = mood === 'happy'
  return (
    <div className={`relative mx-auto flex w-24 shrink-0 flex-col items-center sm:mx-0 ${happy ? 'lottery-mascot-bounce' : ''}`} aria-label={label} role="img">
      {happy && <span className="mb-0.5 rounded-full border border-green-200 bg-white px-2.5 py-1 text-xs font-extrabold text-green-800 shadow-sm">Yes! Yes!</span>}
      <svg viewBox="0 0 96 96" className="h-20 w-20 drop-shadow-sm" aria-hidden="true">
        <path d="M17 81c1-15 10-24 24-26h14c14 2 23 11 24 26v5H17z" fill="#19a66a" />
        <path d="M29 65c-8-2-13-7-15-13m53 13c8-2 13-7 15-13" fill="none" stroke="#f4bd91" strokeLinecap="round" strokeWidth="7" />
        <path d="M31 28c0-13 8-21 17-21 11 0 18 8 18 21v21c0 11-8 19-18 19S31 60 31 49z" fill="#ffd2a6" />
        <path d="M29 33c-2-16 6-27 19-27 12 0 20 9 19 24-4-2-6-6-7-10-6 5-15 8-30 7z" fill="#343238" />
        <path d="M32 29c-5 1-6 6-4 10 1 2 3 3 5 3m32-13c5 1 6 6 4 10-1 2-3 3-5 3" fill="#ffd2a6" />
        {happy ? <>
          <path d="M38 39q3-4 6 0m9 0q3-4 6 0" fill="none" stroke="#342b2b" strokeLinecap="round" strokeWidth="2.8" />
          <path d="M42 48q6 8 12 0" fill="none" stroke="#a33b45" strokeLinecap="round" strokeWidth="2.5" />
          <circle cx="37" cy="46" r="2.5" fill="#f29b8f" opacity=".75" /><circle cx="59" cy="46" r="2.5" fill="#f29b8f" opacity=".75" />
        </> : <>
          <path d="m37 38 7 2m8-2-7 2" fill="none" stroke="#342b2b" strokeLinecap="round" strokeWidth="2.5" />
          <circle cx="41" cy="43" r="1.8" fill="#342b2b" /><circle cx="55" cy="43" r="1.8" fill="#342b2b" />
          <path d="M42 55q6-7 12 0" fill="none" stroke="#a33b45" strokeLinecap="round" strokeWidth="2.5" />
          <path d="M34 47c-1 4 0 7 2 8 2-2 3-5 1-8z" fill="#68c8e8" />
        </>}
      </svg>
    </div>
  )
}
