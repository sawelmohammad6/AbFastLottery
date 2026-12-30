import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const messages = {
  en: {
    quickLookup: 'Quick ticket lookup', subtitle: 'Find Your Lottery Number Instantly', language: 'Language',
    fastLookup: 'Fast lottery lookup', findOwner: 'Find a ticket owner', enterComplete: 'Enter the complete lottery number to search.', preview: 'Preview',
    lotteryNumber: 'Lottery number', searchPlaceholder: 'Enter Lottery Number...', search: 'Search', searching: 'Searching…', clear: 'Clear', lookingUp: 'Looking up',
    invalidSearch: 'Enter a lottery number without database key symbols.', searchTimeout: 'Firebase did not respond in time. Check your connection and try again.',
    searchPermission: 'Firebase denied this lookup. The public lottery-number read rule may not be published yet.', searchNetwork: 'Could not connect to Firebase. Check your internet connection and try again.',
    searchFailed: 'Firebase search failed (error {code}). Please try again.', nameUnavailable: 'Participant name unavailable', matchFound: 'MATCH FOUND!', notFound: 'Lottery Number Not Found', noMatchHelp: 'This number does not belong to your group.',
    addLottery: 'Add Lottery', close: 'Close', adminOnly: 'Admin only', adminEmail: 'Admin email', password: 'Password', signingIn: 'Signing in…', adminSignIn: 'Admin sign in',
    sessionActive: 'Admin session active for', logOut: 'Log out', participantName: 'Participant Name', add: 'Add', adding: 'Adding…',
    adminEmailRequired: 'Set VITE_FIREBASE_OWNER_EMAIL to the admin email in your deployment environment.', checkingSession: 'Checking admin session…',
    emailPasswordDisabled: 'Email/password sign-in is not enabled in Firebase Authentication for this project.', invalidApiKey: 'Firebase configuration was rejected. Check the Web app API key in your environment settings.',
    signInFailed: 'Could not sign in. Check the admin email and password.', signInCodeError: 'Sign-in failed (error {code}). Check the admin email and password.', notConfiguredAdmin: 'This account is not the configured admin account.', signedInNotAdmin: 'This signed-in account is not the configured admin.', adminMismatch: 'Signed-in email is {email}; expected {admin}.',
    missingEntry: 'Enter both a name and lottery number.', addedEntry: 'Added {number} for {name}.', duplicateNumber: 'Lottery number {number} already exists in Firebase{owner}.', ownerSuffix: ' for {name}',
    writePermission: 'Firebase write failed at /{path} — {code}: {message}. Confirm the signed-in email is {admin} and publish the admin-only rules to project abfastlottery.', importWritePermission: 'Firebase denied this row at /{path} — {code}: {message}.',
    importWriteNetwork: 'Firebase connection failed for this row at /{path} — {code}: {message}.', importWriteFailed: 'Firebase failed this row at /{path} — {code}: {message}.',
    writeNetwork: 'Firebase connection failed at /{path} — {code}: {message}', writeFailed: 'Firebase write failed at /{path} — {code}: {message}',
    importTitle: 'Import Excel / CSV', importColumns: 'Columns: Name and Lottery Number. Existing numbers are kept.', chooseFile: 'Choose file',
    chooseSupported: 'Choose an .xlsx, .xls, or .csv file.', fileReadFailed: 'Could not read the selected file. Check its format and try again.', emptySheet: 'The selected worksheet is empty.', requiredHeaders: 'The first row must contain Name and Lottery Number columns.',
    missingBoth: 'Participant name and lottery number are both missing.', missingName: 'Participant name is missing.', missingNumber: 'Lottery number is missing.', invalidNumber: 'Lottery number contains characters Firebase cannot use in a database key.',
    duplicateInFile: 'Lottery number {number} already appears earlier in this file under {name}.', ready: 'ready', skipped: 'skipped', failed: 'failed', importRows: 'Import rows', importing: 'Importing…',
    totalRows: 'Total rows', imported: 'Imported', skippedRows: 'Skipped rows', failedRows: 'Failed rows', successfullyImported: 'Successfully imported',
    nameLabel: 'Name:', numberLabel: 'Lottery Number:', existingOwner: 'Existing owner:', reason: 'Reason:', missingValue: '(missing)', importedSuccessfully: 'Imported successfully.',
    downloadRejected: 'Download Skipped / Failed Records (.xlsx)', duplicateInFirebase: 'Duplicate number already exists in Firebase.',
    importFailed: 'Import failed. Check the Firebase connection and rules.', firebaseError: 'Firebase error', configTitle: 'Firebase needs configuration', configMessage: 'Set the VITE_FIREBASE_* values from .env.example in your deployment environment to enable lottery search.',
    developedBy: 'Developed by Sawel', mobile: 'Mobile', happyMascot: 'Happy cartoon saying Yes! Yes!', sadMascot: 'Sad cartoon',
    soundOn: 'Sound on', soundOff: 'Sound muted', muteSound: 'Mute sound effects', unmuteSound: 'Unmute sound effects', totalEntries: 'Total lottery tickets', countLoading: '…',
    uniqueParticipantsCount: '{count} unique participants', ticketTotal: 'Tickets', loadingEntries: 'Loading ticket totals…', totalEntriesPending: 'Waiting for the admin to sync existing tickets.', totalEntriesUnavailable: 'Count unavailable', totalEntriesError: 'Firebase read failed at {path} ({code}): {message}', noEntries: 'No lottery tickets have been added yet.',
    publicStatsSyncError: 'Could not sync the participant summary. Check the admin-only publicStats write rule.', entrySavedStatsFailed: 'Added {number} for {name}, but participant totals could not sync.', countSyncWarning: 'Some imported tickets were saved, but the public participant totals need syncing.',
  },
  bn: {
    quickLookup: 'দ্রুত টিকিট খুঁজুন', subtitle: 'আপনার লটারির নম্বর খুঁজুন মুহূর্তেই', language: 'ভাষা',
    fastLookup: 'দ্রুত লটারি অনুসন্ধান', findOwner: 'টিকিটের মালিক খুঁজুন', enterComplete: 'খুঁজতে সম্পূর্ণ লটারি নম্বর লিখুন।', preview: 'প্রিভিউ',
    lotteryNumber: 'লটারি নম্বর', searchPlaceholder: 'লটারি নম্বর লিখুন...', search: 'খুঁজুন', searching: 'খোঁজা হচ্ছে…', clear: 'মুছুন', lookingUp: 'খোঁজা হচ্ছে',
    invalidSearch: 'ডেটাবেস কী-তে ব্যবহার করা যায় না এমন চিহ্ন ছাড়া লটারি নম্বর লিখুন।', searchTimeout: 'Firebase সময়মতো সাড়া দেয়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।',
    searchPermission: 'Firebase এই অনুসন্ধানের অনুমতি দেয়নি। পাবলিক লটারি নম্বর পড়ার নিয়মটি প্রকাশিত হয়েছে কি না দেখুন।', searchNetwork: 'Firebase-এ সংযোগ করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।',
    searchFailed: 'Firebase অনুসন্ধান ব্যর্থ হয়েছে (ত্রুটি {code})। আবার চেষ্টা করুন।', nameUnavailable: 'অংশগ্রহণকারীর নাম পাওয়া যায়নি', matchFound: 'মিল পাওয়া গেছে!', notFound: 'লটারি নম্বর পাওয়া যায়নি', noMatchHelp: 'এই লটারি নম্বরটি আপনার দলের কারও নয়।',
    addLottery: 'লটারি যোগ করুন', close: 'বন্ধ করুন', adminOnly: 'শুধু অ্যাডমিন', adminEmail: 'অ্যাডমিন ইমেইল', password: 'পাসওয়ার্ড', signingIn: 'লগইন হচ্ছে…', adminSignIn: 'অ্যাডমিন লগইন',
    sessionActive: 'অ্যাডমিন সেশন চালু আছে:', logOut: 'লগআউট', participantName: 'অংশগ্রহণকারীর নাম', add: 'যোগ করুন', adding: 'যোগ হচ্ছে…',
    adminEmailRequired: 'ডেপ্লয়মেন্ট পরিবেশে অ্যাডমিন ইমেইল হিসেবে VITE_FIREBASE_OWNER_EMAIL সেট করুন।', checkingSession: 'অ্যাডমিন সেশন যাচাই হচ্ছে…',
    emailPasswordDisabled: 'এই Firebase প্রজেক্টে ইমেইল/পাসওয়ার্ড লগইন চালু নেই।', invalidApiKey: 'Firebase কনফিগারেশন গ্রহণ করা হয়নি। পরিবেশ সেটিংসে Web App API key পরীক্ষা করুন।',
    signInFailed: 'লগইন করা যায়নি। অ্যাডমিন ইমেইল ও পাসওয়ার্ড পরীক্ষা করুন।', signInCodeError: 'লগইন ব্যর্থ (ত্রুটি {code})। অ্যাডমিন ইমেইল ও পাসওয়ার্ড পরীক্ষা করুন।', notConfiguredAdmin: 'এই অ্যাকাউন্টটি নির্ধারিত অ্যাডমিন অ্যাকাউন্ট নয়।', signedInNotAdmin: 'বর্তমান লগইন করা অ্যাকাউন্টটি নির্ধারিত অ্যাডমিন নয়।', adminMismatch: 'লগইন করা ইমেইল {email}; প্রত্যাশিত {admin}।',
    missingEntry: 'নাম ও লটারি নম্বর—দুটিই লিখুন।', addedEntry: '{name}-এর জন্য {number} যোগ করা হয়েছে।', duplicateNumber: 'লটারি নম্বর {number} Firebase-এ আগে থেকেই আছে{owner}।', ownerSuffix: ' — মালিক {name}',
    writePermission: 'Firebase-এ /{path} পথে লেখা যায়নি — {code}: {message}। লগইন করা ইমেইল {admin} কি না এবং abfastlottery প্রজেক্টে অ্যাডমিন-শুধু নিয়ম প্রকাশিত কি না নিশ্চিত করুন।', importWritePermission: 'Firebase এই সারি লেখার অনুমতি দেয়নি — /{path} — {code}: {message}।',
    importWriteNetwork: 'এই সারির জন্য Firebase সংযোগ ব্যর্থ — /{path} — {code}: {message}।', importWriteFailed: 'Firebase এই সারিতে ব্যর্থ হয়েছে — /{path} — {code}: {message}।',
    writeNetwork: 'Firebase সংযোগ ব্যর্থ — /{path} — {code}: {message}', writeFailed: 'Firebase-এ /{path} পথে লেখা ব্যর্থ — {code}: {message}',
    importTitle: 'Excel / CSV ইমপোর্ট', importColumns: 'কলাম: Name এবং Lottery Number। আগে থেকে থাকা নম্বর অপরিবর্তিত থাকবে।', chooseFile: 'ফাইল বাছুন',
    chooseSupported: '.xlsx, .xls অথবা .csv ফাইল বাছুন।', fileReadFailed: 'নির্বাচিত ফাইলটি পড়া যায়নি। ফাইলের ধরন পরীক্ষা করে আবার চেষ্টা করুন।', emptySheet: 'নির্বাচিত শিটটি খালি।', requiredHeaders: 'প্রথম সারিতে Name এবং Lottery Number কলাম থাকতে হবে।',
    missingBoth: 'অংশগ্রহণকারীর নাম ও লটারি নম্বর—দুটিই নেই।', missingName: 'অংশগ্রহণকারীর নাম নেই।', missingNumber: 'লটারি নম্বর নেই।', invalidNumber: 'লটারি নম্বরে Firebase কী-তে ব্যবহার করা যায় না এমন চিহ্ন আছে।',
    duplicateInFile: 'লটারি নম্বর {number} এই ফাইলে আগেই {name}-এর নামে রয়েছে।', ready: 'প্রস্তুত', skipped: 'বাদ', failed: 'ব্যর্থ', importRows: 'সারিগুলো ইমপোর্ট করুন', importing: 'ইমপোর্ট হচ্ছে…',
    totalRows: 'মোট সারি', imported: 'ইমপোর্ট হয়েছে', skippedRows: 'বাদ দেওয়া সারি', failedRows: 'ব্যর্থ সারি', successfullyImported: 'সফলভাবে ইমপোর্ট হয়েছে',
    nameLabel: 'নাম:', numberLabel: 'লটারি নম্বর:', existingOwner: 'বর্তমান মালিক:', reason: 'কারণ:', missingValue: '(নেই)', importedSuccessfully: 'সফলভাবে ইমপোর্ট হয়েছে।',
    downloadRejected: 'বাদ/ব্যর্থ সারি ডাউনলোড করুন (.xlsx)', duplicateInFirebase: 'এই নম্বরটি Firebase-এ আগে থেকেই আছে।',
    importFailed: 'ইমপোর্ট ব্যর্থ। Firebase সংযোগ ও নিয়ম পরীক্ষা করুন।', firebaseError: 'Firebase ত্রুটি', configTitle: 'Firebase কনফিগারেশন প্রয়োজন', configMessage: 'লটারি অনুসন্ধান চালু করতে ডেপ্লয়মেন্ট পরিবেশে .env.example থেকে VITE_FIREBASE_* মানগুলো সেট করুন।',
    developedBy: 'ডেভেলপ করেছেন সাওয়েল', mobile: 'মোবাইল', happyMascot: 'হ্যাপি কার্টুন, বলছে Yes! Yes!', sadMascot: 'মন খারাপ কার্টুন',
    soundOn: 'সাউন্ড চালু', soundOff: 'সাউন্ড বন্ধ', muteSound: 'সাউন্ড ইফেক্ট বন্ধ করুন', unmuteSound: 'সাউন্ড ইফেক্ট চালু করুন', totalEntries: 'মোট লটারি টিকিট', countLoading: '…',
    uniqueParticipantsCount: 'মোট {count} জন অংশগ্রহণকারী', ticketTotal: 'টিকিট', loadingEntries: 'টিকিটের হিসাব লোড হচ্ছে…', totalEntriesPending: 'আগের টিকিটের হিসাব অ্যাডমিন সিঙ্ক করার অপেক্ষায়।', totalEntriesUnavailable: 'হিসাব পাওয়া যাচ্ছে না', totalEntriesError: 'Firebase read ব্যর্থ হয়েছে {path} পথে ({code}): {message}', noEntries: 'এখনও কোনো লটারি টিকিট যোগ করা হয়নি।',
    publicStatsSyncError: 'অংশগ্রহণকারীদের সারাংশ সিঙ্ক করা যায়নি। অ্যাডমিন-শুধু publicStats write rule পরীক্ষা করুন।', entrySavedStatsFailed: '{name}-এর জন্য {number} যোগ হয়েছে, কিন্তু অংশগ্রহণকারীদের হিসাব সিঙ্ক হয়নি।', countSyncWarning: 'কিছু টিকিট সেভ হয়েছে, কিন্তু অংশগ্রহণকারীদের মোট হিসাব সিঙ্ক করা প্রয়োজন।',
  },
}

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem('ab-lottery-language') === 'bn' ? 'bn' : 'en'
    } catch {
      return 'en'
    }
  })
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try { return localStorage.getItem('ab-lottery-sound-muted') !== 'true' } catch { return true }
  })

  useEffect(() => {
    document.documentElement.lang = language
    try { localStorage.setItem('ab-lottery-language', language) } catch { /* preference is optional */ }
  }, [language])

  useEffect(() => {
    try { localStorage.setItem('ab-lottery-sound-muted', soundEnabled ? 'false' : 'true') } catch { /* preference is optional */ }
  }, [soundEnabled])

  const value = useMemo(() => ({
    language,
    setLanguage,
    soundEnabled,
    setSoundEnabled,
    t: (key, params = {}) => {
      let message = messages[language][key] || messages.en[key] || key
      for (const [name, replacement] of Object.entries(params)) message = message.replaceAll(`{${name}}`, String(replacement ?? ''))
      return message
    },
  }), [language])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider')
  return value
}
