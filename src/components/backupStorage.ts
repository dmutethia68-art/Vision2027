import { readBoard, writeBoard } from './visionBoardData'
import { decodeBoard, encodeBoard, isPlannerKey, validateBackup, type Backup } from './backupFormat'

function readLocal(): Record<string, string> {
  const result: Record<string, string> = {}
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && isPlannerKey(key)) {
      const value = localStorage.getItem(key)
      if (value !== null) result[key] = value
    }
  }
  return result
}

function replaceLocal(next: Record<string, string>) {
  for (const key of Object.keys(readLocal())) if (!(key in next)) localStorage.removeItem(key)
  for (const [key, value] of Object.entries(next)) localStorage.setItem(key, value)
}

export async function createBackup(): Promise<Backup> {
  const board = await readBoard()
  const backup: Backup = {
    format: 'vision-2027-backup', version: 1, exportedAt: new Date().toISOString(),
    local: readLocal(), board: await encodeBoard(board),
  }
  return validateBackup(backup)
}

export async function restoreBackup(backup: Backup): Promise<void> {
  validateBackup(backup)
  const board = decodeBoard(backup.board)
  const previousLocal = readLocal()
  const previousBoard = await readBoard()
  await writeBoard(board)
  try {
    replaceLocal(backup.local)
  } catch {
    let recovered = true
    try { replaceLocal(previousLocal) } catch { recovered = false }
    try { await writeBoard(previousBoard) } catch { recovered = false }
    throw new Error(recovered
      ? 'Restore failed. Your previous data was restored.'
      : 'Restore failed and recovery was incomplete. Keep your backup file and check browser storage before continuing.')
  }
}
