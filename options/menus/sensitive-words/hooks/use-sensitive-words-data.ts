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

  const reloadAll = useCallback(async (options?: { showLoading?: boolean }) => {
    const showLoading = options?.showLoading ?? false

    if (showLoading) {
      setLoading(true)
    }

    try {
      await Promise.all([loadPlatforms(), loadCloudData()])
    } finally {
      if (showLoading) {
        setLoading(false)
      }
    }
  }, [loadCloudData, loadPlatforms])

  useEffect(() => {
    void reloadAll({ showLoading: true })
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
