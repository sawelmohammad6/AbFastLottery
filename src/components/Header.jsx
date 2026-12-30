export default function Header() {
  return (
    <header className="w-full border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-4 sm:px-8 sm:py-5 lg:px-10">
        <img src="/ab-logo.png" alt="A.B logo" className="h-16 w-16 shrink-0 object-contain sm:h-[4.5rem] sm:w-[4.5rem]" />
        <div className="min-w-0">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-green-700 sm:text-sm">
            Quick ticket lookup
          </p>
          <h1 className="text-xl font-bold tracking-tight text-black sm:text-2xl lg:text-3xl">
            A.B Fast Lottery Finder
          </h1>
          <p className="mt-1 text-sm text-gray-600 sm:text-base">
            Find Your Lottery Number Instantly
          </p>
        </div>
      </div>
    </header>
  )
}
