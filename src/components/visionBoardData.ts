export type BoardSection = { id: string; name: string }
export type BoardItem = {
  id: string
  sectionId: string
  kind: 'image' | 'text' | 'quote'
  text: string
  image?: Blob
  imageName?: string
}
export type VisionBoard = { sections: BoardSection[]; items: BoardItem[] }

export function newBoard(): VisionBoard {
  const names = [
    'Dream Lifestyle', 'Career & Education', 'Financial Freedom', 'Business',
    'Love & Relationships', 'Faith & Spirituality', 'Health & Wellness',
    'Travel', 'Personal Growth', 'Dream Home',
  ]
  return { sections: names.map((name, i) => ({ id: 'section-' + i, name })), items: [] }
}

export function boardId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
}

function openBoardDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('Local image storage is unavailable in this browser.'))
      return
    }
    const request = indexedDB.open('vision-2027-board', 1)
    request.onupgradeneeded = () => { request.result.createObjectStore('boards') }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open board storage.'))
    request.onblocked = () => reject(new Error('Board storage is busy in another tab.'))
  })
}

export async function readBoard(): Promise<VisionBoard> {
  const db = await openBoardDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('boards', 'readonly')
      const request = transaction.objectStore('boards').get('current')
      transaction.oncomplete = () => {
        const saved = request.result as VisionBoard | undefined
        resolve(saved ?? newBoard())
      }
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not read the board.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Reading the board was interrupted.'))
    })
  } finally { db.close() }
}

export async function writeBoard(board: VisionBoard): Promise<void> {
  const db = await openBoardDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('boards', 'readwrite')
      transaction.objectStore('boards').put(board, 'current')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save the board.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Saving the board was interrupted.'))
    })
  } finally { db.close() }
}