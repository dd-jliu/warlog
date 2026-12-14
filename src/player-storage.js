// This cache is separate from the five-report store. A snapshot matches the
// existing player-library API and is saved as structured data in one transaction.
const LEGACY_KEY = 'warlog.players.v1'
const SNAPSHOT = 'players'
let opening

function result(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function transaction(db, mode, run) {
  const tx = db.transaction('library', mode)
  const done = new Promise((resolve, reject) => {
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error || Error('Player library transaction aborted'))
  })
  const operation = Promise.resolve().then(() => run(tx.objectStore('library'))).catch(error => {
    try { tx.abort() } catch {}
    throw error
  })
  const [value] = await Promise.all([operation, done])
  return value
}

function legacySnapshot() {
  try { return localStorage.getItem(LEGACY_KEY) } catch { return null }
}

function readLegacy(raw, parse) {
  try { return parse(raw ?? '[]') } catch { return [] }
}

function database(parse) {
  if (!opening) {
    opening = (async () => {
      const request = indexedDB.open('warlog.players', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('library')
      const db = await result(request)
      db.onversionchange = () => { db.close(); opening = undefined }
      try {
        const old = legacySnapshot()
        if (old !== null) {
          const players = readLegacy(old, parse)
          await transaction(db, 'readwrite', async store => {
            if (await result(store.get(SNAPSHOT)) === undefined) store.put(players, SNAPSHOT)
          })
          try {
            if (legacySnapshot() === old) localStorage.removeItem(LEGACY_KEY)
          } catch {}
        }
        return db
      } catch (error) {
        db.close()
        throw error
      }
    })().catch(error => { opening = undefined; throw error })
  }
  return opening
}

export async function readPlayerCache(parse) {
  try {
    return await transaction(await database(parse), 'readonly', store => result(store.get(SNAPSHOT))) ?? []
  } catch {
    return readLegacy(legacySnapshot(), parse)
  }
}

export async function writePlayerCache(list, parse) {
  try {
    await transaction(await database(parse), 'readwrite', store => result(store.put(list, SNAPSHOT)))
    return true
  } catch { return false }
}
