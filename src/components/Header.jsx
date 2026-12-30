import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function Header() {
  const { language, setLanguage, soundEnabled, setSoundEnabled, t } = useLanguage()
  return (
    <header className="w-full border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-5 lg:px-10">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <img src="/ab-logo.png" alt="A.B logo" className="h-14 w-14 shrink-0 object-contain sm:h-[4.5rem] sm:w-[4.5rem]" />
          <div className="min-w-0">
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-green-700 sm:text-sm">{t('quickLookup')}</p>
            <h1 className="text-lg font-bold tracking-tight text-black sm:text-2xl lg:text-3xl">A.B Fast Lottery Finder</h1>
            <p className="mt-1 text-xs text-gray-600 sm:text-base">{t('subtitle')}</p>
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button type="button" aria-label={soundEnabled ? t('muteSound') : t('unmuteSound')} title={soundEnabled ? t('muteSound') : t('unmuteSound')} aria-pressed={soundEnabled} onClick={() => setSoundEnabled((current) => !current)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-green-800 shadow-sm hover:bg-green-50 focus:outline-none focus:ring-4 focus:ring-green-100">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5 6 9H3v6h3l5 4z" />
              {soundEnabled ? <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18 6a8.5 8.5 0 0 1 0 12" /></> : <><path d="m16 9 5 6m0-6-5 6" /></>}
            </svg>
          </button>
          <nav aria-label={t('language')} className="flex shrink-0 items-center rounded-xl border border-gray-200 bg-white p-1 text-sm font-semibold shadow-sm">
            <button type="button" lang="bn" aria-pressed={language === 'bn'} onClick={() => setLanguage('bn')} className={`rounded-lg px-3 py-2 transition ${language === 'bn' ? 'bg-green-700 text-white' : 'text-gray-700 hover:bg-gray-100'}`}>বাংলা</button>
            <span aria-hidden="true" className="px-0.5 text-gray-300">|</span>
            <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')} className={`rounded-lg px-3 py-2 transition ${language === 'en' ? 'bg-green-700 text-white' : 'text-gray-700 hover:bg-gray-100'}`}>English</button>
          </nav>
        </div>
      </div>
    </header>
  )
}
