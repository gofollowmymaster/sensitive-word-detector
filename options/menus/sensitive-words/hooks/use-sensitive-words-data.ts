import { useCallback, useEffect, useState } from "react"

import { wordStorage } from "~storage/word-storage"
import type { Platform } from "~types"

export function useSensitiveWordsData() {
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [selectedPlatform, setSelectedPlatform] = useState("")
  const [loading, setLoading] = useState(true)
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null)
  const [cloudStats, setCloudStats] = useState<Map<string, number>>(new Map())

  const loadPlatforms = useCallback(async () => {
    const data = await wordStorage.getPlatforms()
    setPlatforms(data)
    setSelectedPlatform((current) => {
      if (!data.length) {
        return ""
      }

      if (current && data.some((platform) => platform.id === current)) {
        return current
      }

      return data[0].id
    })
  }, [])

  const loadCloudData = useCallback(async () => {
    const [syncTime, stats] = await Promise.all([
      wordStorage.getLastSyncTime(),
      wordStorage.getCloudWordsStats()
    ])

    setLastSyncTime(syncTime)
    setCloudStats(stats)
  }, [])

  const reloadAll = useCallback(async () => {
    setLoading(true)
    await Promise.all([loadPlatforms(), loadCloudData()])
    setLoading(false)
  }, [loadCloudData, loadPlatforms])

  useEffect(() => {
    reloadAll()
  }, [reloadAll])

  return {
    platforms,
    selectedPlatform,
    setSelectedPlatform,
    loading,
    lastSyncTime,
    cloudStats,
    loadPlatforms,
    loadCloudData,
    reloadAll
  }
}
