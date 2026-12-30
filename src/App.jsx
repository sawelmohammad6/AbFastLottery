import Header from './components/Header.jsx'
import LotteryNumberSearch from './components/LotteryNumberSearch.jsx'
import AddLottery from './components/AddLottery.jsx'
import TotalEntries from './components/TotalEntries.jsx'
import WelcomePopup from './components/WelcomePopup.jsx'
import { database, firebaseConfigured } from './firebase/firebaseConfig.js'
import { useLanguage } from './i18n/LanguageContext.jsx'

export default function App() {
  const { t } = useLanguage()
  return (
    <main className="mobile-soft-green min-h-screen bg-white text-black">
      <WelcomePopup />
      <Header />
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-9 lg:px-10">
        {!firebaseConfigured ? (
          <StatusCard title={t('configTitle')} message={t('configMessage')} />
        ) : (
          <div className="space-y-6">
            <TotalEntries database={database} />
            <LotteryNumberSearch database={database} />
            <AddLottery database={database} />
          </div>
        )}
      </div>
      <footer className="mt-8 border-t border-gray-200 bg-gray-50 px-4 py-5 text-center text-sm text-gray-700">
        <p className="inline-flex items-center justify-center gap-1.5 font-semibold text-black">
          Developed by Sawel
          <svg aria-hidden="true" viewBox="0 0 32 32" className="h-5 w-5 text-green-800" fill="currentColor">
            <path d="M16 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM5 25.5c0-5.1 4.9-8.5 11-8.5 2.1 0 4 .4 5.6 1.1a8.5 8.5 0 0 0-1 2.9H10.5v5.5H5v-1Zm17.5-5.5h7a1.5 1.5 0 0 1 1.5 1.5V27H21v-5.5a1.5 1.5 0 0 1 1.5-1.5ZM19 28h13v1H19v-1Z" />
          </svg>
        </p>
        <p className="mt-1">Contacts: <a href="https://wa.me/8801913474094" aria-label="WhatsApp 01913474094" className="inline-flex items-center gap-1.5 font-bold text-green-800 underline-offset-2 hover:underline">
          01913474094
          <svg aria-hidden="true" viewBox="0 0 32 32" className="h-5 w-5 fill-current">
            <path d="M16.02 3.2A12.65 12.65 0 0 0 5.16 22.34L3.4 28.8l6.61-1.73A12.66 12.66 0 1 0 16.02 3.2Zm0 23.05c-1.9 0-3.76-.51-5.37-1.48l-.39-.23-3.92 1.03 1.05-3.82-.25-.4a10.37 10.37 0 1 1 8.88 4.9Zm5.7-7.77c-.31-.16-1.84-.91-2.13-1.01-.29-.11-.5-.16-.71.16-.21.31-.81 1.01-.99 1.22-.19.21-.37.24-.68.08-.32-.16-1.34-.49-2.55-1.56-.94-.83-1.57-1.85-1.75-2.16-.18-.32-.02-.49.14-.65.14-.14.32-.37.47-.55.16-.19.21-.32.32-.53.1-.21.05-.4-.03-.55-.08-.16-.71-1.7-.97-2.32-.26-.61-.52-.52-.71-.53h-.61c-.21 0-.55.08-.84.4-.29.31-1.1 1.07-1.1 2.61s1.13 3.03 1.29 3.24c.16.21 2.22 3.39 5.38 4.75.75.32 1.34.51 1.8.65.76.24 1.45.21 2 .13.61-.09 1.84-.75 2.1-1.48.26-.73.26-1.35.18-1.48-.08-.13-.29-.21-.6-.37Z" />
          </svg>
        </a></p>
      </footer>
    </main>
  )
}

function StatusCard({ title, message }) {
  return <div className="rounded-2xl border border-gray-200 bg-white px-5 py-8 text-center shadow-sm"><h2 className="font-semibold text-black">{title}</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-gray-600">{message}</p></div>
}
