import Header from './components/Header.jsx'
import LotteryNumberSearch from './components/LotteryNumberSearch.jsx'
import AddLottery from './components/AddLottery.jsx'
import { database, firebaseConfigured } from './firebase/firebaseConfig.js'

export default function App() {
  return (
    <main className="min-h-screen bg-white text-black">
      <Header />
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-9 lg:px-10">
        {!firebaseConfigured ? (
          <StatusCard title="Firebase needs configuration" message="Set the VITE_FIREBASE_* values from .env.example in your deployment environment to enable lottery search." />
        ) : (
          <div className="space-y-6">
            <LotteryNumberSearch database={database} />
            <AddLottery database={database} />
          </div>
        )}
      </div>
    </main>
  )
}

function StatusCard({ title, message }) {
  return <div className="rounded-2xl border border-gray-200 bg-white px-5 py-8 text-center shadow-sm"><h2 className="font-semibold text-black">{title}</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-gray-600">{message}</p></div>
}
