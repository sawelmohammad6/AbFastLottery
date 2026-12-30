import { get, ref, runTransaction, set } from 'firebase/database'

function participantKey(name) {
  return encodeURIComponent(name.trim().toLocaleLowerCase())
}

export function buildPublicStats(records) {
  const participants = {}
  for (const record of Object.values(records || {})) {
    const name = String(record?.participantName || '').trim() || 'Participant name unavailable'
    const key = participantKey(name)
    const current = participants[key]
    participants[key] = {
      name: current?.name || name,
      totalTickets: (current?.totalTickets || 0) + 1,
    }
  }
  return {
    totalTickets: Object.keys(records || {}).length,
    participants,
    updatedAt: Date.now(),
  }
}

/** Admin-only rebuild from the current lotteryNumbers records. */
export async function rebuildPublicStats(database) {
  const snapshot = await get(ref(database, 'lotteryNumbers'))
  const stats = buildPublicStats(snapshot.val() || {})
  await set(ref(database, 'publicStats'), stats)
  return stats
}

/** Update only the aggregate participant row after a unique ticket transaction commits. */
export async function addTicketToPublicStats(database, name) {
  const cleanName = String(name || '').trim() || 'Participant name unavailable'
  const key = participantKey(cleanName)
  return runTransaction(ref(database, 'publicStats'), (current) => {
    if (!current || !Number.isFinite(current.totalTickets) || !current.participants) return
    const oldParticipant = current.participants[key]
    return {
      ...current,
      totalTickets: current.totalTickets + 1,
      participants: {
        ...current.participants,
        [key]: {
          name: oldParticipant?.name || cleanName,
          totalTickets: (oldParticipant?.totalTickets || 0) + 1,
        },
      },
      updatedAt: Date.now(),
    }
  }, { applyLocally: false })
}
