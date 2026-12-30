import { push, ref, runTransaction, set } from 'firebase/database'
import { addTicketToPublicStats } from './publicStats.js'

function normalizedName(name) {
  return name.trim().toLocaleLowerCase()
}

function errorInfo(error, path) {
  return {
    path,
    code: error?.code || 'unknown',
    message: error?.message || String(error || 'Unknown Firebase error'),
  }
}

function getOrCreateParticipant(database, name, participantRecords, participantByName, createdParticipants) {
  const cleanName = name.trim()
  const key = normalizedName(cleanName)
  const existingId = participantByName.get(key)
  if (existingId) return { id: existingId, name: participantRecords[existingId]?.name ?? cleanName, isNew: false }

  const participantRef = push(ref(database, 'participants'))
  const participant = { id: participantRef.key, name: cleanName, isNew: true }
  participantByName.set(key, participant.id)
  createdParticipants.set(participant.id, { name: cleanName, createdAt: Date.now() })
  return participant
}

/** Save unique lottery numbers using a transaction at each lotteryNumbers/{number} path. */
export async function saveLotteryRows(database, participantRecords, rows, currentNumbers = new Set()) {
  const participantByName = new Map(
    Object.entries(participantRecords).map(([id, participant]) => [normalizedName(participant.name || ''), id]),
  )
  const createdParticipants = new Map()
  const persistedParticipants = new Set(Object.keys(participantRecords))
  const knownNumbers = new Set(currentNumbers)
  const result = { saved: 0, savedNumbers: [], savedRows: [], duplicates: [], failed: [] }

  for (const row of rows) {
    const name = String(row.name ?? '').trim()
    const number = String(row.number ?? row.lotteryNumber ?? '').trim()
    if (!name || !number) {
      result.failed.push({ ...row, reason: 'Name and lottery number are both required.' })
      continue
    }
    if (/[.#$\[\]\/\u0000-\u001f\u007f]/.test(number)) {
      result.failed.push({ ...row, reason: 'Lottery number contains characters Firebase cannot use in a database key.' })
      continue
    }
    if (knownNumbers.has(number)) {
      result.duplicates.push({ ...row, name, number, reason: `Lottery number ${number} already exists in Firebase.` })
      continue
    }
    const participant = getOrCreateParticipant(database, name, participantRecords, participantByName, createdParticipants)
    if (!persistedParticipants.has(participant.id)) {
      try {
        await set(ref(database, `participants/${participant.id}`), createdParticipants.get(participant.id))
        persistedParticipants.add(participant.id)
      } catch (error) {
        result.failed.push({ ...row, ...errorInfo(error, `participants/${participant.id}`) })
        continue
      }
    }
    const numberRef = ref(database, `lotteryNumbers/${number}`)
    let existingRecord = null
    try {
      const transaction = await runTransaction(numberRef, (current) => {
        if (current !== null) {
          existingRecord = current
          return
        }
        return {
          participantId: participant.id,
          participantName: participant.name,
          lotteryNumber: number,
          createdAt: Date.now(),
        }
      }, { applyLocally: false })

      if (!transaction.committed) {
        const existingOwnerName = String(existingRecord?.participantName || '').trim()
        result.duplicates.push({
          ...row,
          name,
          number,
          existingOwnerName,
          reason: `Lottery number ${number} already exists in Firebase${existingOwnerName ? ` for ${existingOwnerName}` : ''}.`,
        })
        knownNumbers.add(number)
        continue
      }
      result.saved += 1
      result.savedNumbers.push(number)
      result.savedRows.push({ ...row, name, number, reason: 'Imported successfully.' })
      knownNumbers.add(number)
      try {
        const statsTransaction = await addTicketToPublicStats(database, name)
        if (!statsTransaction.committed) throw Object.assign(new Error('Public participant totals are not initialized.'), { code: 'stats/not-initialized' })
      } catch (error) {
        result.countFailures = [...(result.countFailures || []), errorInfo(error, 'publicStats')]
      }
    } catch (error) {
      result.failed.push({ ...row, name, number, ...errorInfo(error, `lotteryNumbers/${number}`) })
    }
  }

  result.rejected = result.duplicates.length + result.failed.length
  result.createdParticipants = Object.fromEntries(createdParticipants)
  return result
}
