import { useEffect, useState } from 'react'
import { loadBucketItems, saveBucketItems } from './bucketData'

export function useBucketList() {
  const [items, setItems] = useState(loadBucketItems)
  const [storageError, setStorageError] = useState('')
  useEffect(() => {
    try { saveBucketItems(items); setStorageError('') }
    catch { setStorageError('Your bucket list could not be saved in this browser. Check available storage before leaving the page.') }
  }, [items])
  return { items, setItems, storageError }
}