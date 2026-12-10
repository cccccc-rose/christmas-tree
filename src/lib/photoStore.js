// Photos are kept in IndexedDB on this device only (localStorage is too small for images).
const DB = 'xmas-tree'
const STORE = 'photos'

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx(mode, fn) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const result = fn(t.objectStore(STORE))
    t.oncomplete = () => resolve(result?.result ?? result)
    t.onerror = () => reject(t.error)
  })
}

export const listPhotos = async () => {
  const rows = await tx('readonly', (s) => s.getAll())
  return rows.sort((a, b) => a.createdAt - b.createdAt)
}

export const addPhoto = (blob) =>
  tx('readwrite', (s) => {
    const row = { id: crypto.randomUUID(), blob, createdAt: Date.now() }
    s.put(row)
    return row
  })

export const deletePhoto = (id) => tx('readwrite', (s) => s.delete(id))

// Downscale big phone photos before saving so textures stay light.
export async function shrinkImage(file, max = 1024) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86))
}
