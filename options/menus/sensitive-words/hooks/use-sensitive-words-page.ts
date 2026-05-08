import { message } from "antd"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"

import { wordStorage } from "~storage/word-storage"
import type { DetectionSettings, Platform, SensitiveWord } from "~types"

import { usePlatformActions } from "../platform-management/hooks/use-platform-actions"
import { useSensitiveWordsData } from "./use-sensitive-words-data"
import { useWordActions } from "../word-management/hooks/use-word-actions"

export function useSensitiveWordsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get("tab") || "platform-management"
  const [isSyncing, setIsSyncing] = useState(false)
  const [isDomainModalOpen, setIsDomainModalOpen] = useState(false)
  const [modalPlatform, setModalPlatform] = useState<Platform | null>(null)
  const [detectionSettings, setDetectionSettings] = useState<DetectionSettings>(
    {
      apiDetectionEnabled: false,
      autoSwitchByDomain: false,
      caseSensitive: false
    }
  )

  const {
    platforms,
    selectedPlatform,
    setSelectedPlatform,
    loading,
    lastSyncTime,
    cloudStats,
    loadPlatforms,
    loadCloudData,
    reloadAll
  } = useSensitiveWordsData()

  const {
    handleAddPlatform,
    handleDeletePlatform,
    handleAddDomains,
    handleRemoveDomain,
    handleReset: resetPlatforms
  } = usePlatformActions({
    selectedPlatform,
    setSelectedPlatform,
    reloadAll
  })

  const {
    wordModalState,
    handleAddWord,
    handleDeleteWord,
    handleUpdateWord,
    handleToggleWordEnabled,
    openCreateWordModal,
    openEditWordModal,
    closeWordModal
  } = useWordActions({
    reloadAll
  })

  const handleManualSync = useCallback(async () => {
    setIsSyncing(true)
    const messageKey = "manual-cloud-sync"
    message.open({
      key: messageKey,
      type: "loading",
      content: "正在同步云端词库...",
      duration: 0
    })

    try {
      const result = await chrome.runtime.sendMessage({
        type: "MANUAL_SYNC_CLOUD"
      })

      if (result.success) {
        const platformDetails = result.platformResults
          ?.filter((item: { success: boolean }) => item.success)
          .map(
            (item: { platform: string; added: number }) =>
              `${item.platform}: ${item.added}个`
          )
          .join(", ")

        message.success({
          key: messageKey,
          content: `同步成功！${platformDetails || `共 ${result.added} 个词`}`
        })
        await Promise.all([loadCloudData(), loadPlatforms()])
      } else {
        const failedPlatforms = result.platformResults
          ?.filter((item: { success: boolean }) => !item.success)
          .map((item: { platform: string }) => item.platform)
          .join(", ")

        message.error({
          key: messageKey,
          content: failedPlatforms
            ? `同步失败：${failedPlatforms} 平台同步失败`
            : `同步失败：${result.message}`
        })
      }
    } catch {
      message.error({
        key: messageKey,
        content: "同步出错，请检查网络连接"
      })
    } finally {
      setIsSyncing(false)
    }
  }, [loadCloudData, loadPlatforms])

  const formatSyncTime = useCallback((timestamp: number | null) => {
    if (!timestamp) return "从未同步"

    return new Date(timestamp).toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    })
  }, [])

  const getPlatformTypeText = useCallback((platform: Platform) => {
    return platform.id.startsWith("cloud-") ? "云端平台" : "本地平台"
  }, [])

  const getWordSourceText = useCallback((word: SensitiveWord) => {
    return word.source === "cloud"
      ? `云端 (${word.supplierCode || "unknown"})`
      : "本地添加"
  }, [])

  const loadDetectionSettings = useCallback(async () => {
    const settings = await wordStorage.getDetectionSettings()
    setDetectionSettings(settings)
  }, [])

  const handleToggleApiDetection = useCallback(async (enabled: boolean) => {
    await wordStorage.setApiDetectionEnabled(enabled)
    setDetectionSettings((current) => ({
      ...current,
      apiDetectionEnabled: enabled
    }))
  }, [])

  const handleToggleAutoSwitchByDomain = useCallback(
    async (enabled: boolean) => {
      await wordStorage.setAutoSwitchByDomainEnabled(enabled)
      setDetectionSettings((current) => ({
        ...current,
        autoSwitchByDomain: enabled
      }))
    },
    []
  )

  const handleToggleCaseSensitive = useCallback(async (enabled: boolean) => {
    await wordStorage.setCaseSensitive(enabled)
    setDetectionSettings((current) => ({
      ...current,
      caseSensitive: enabled
    }))
  }, [])

  const handleReset = useCallback(async () => {
    await resetPlatforms()
    await loadDetectionSettings()
  }, [loadDetectionSettings, resetPlatforms])

  const openDomainModal = useCallback(
    (platform: Platform) => {
      const latestPlatform =
        platforms.find((item) => item.id === platform.id) || platform
      setModalPlatform(latestPlatform)
      setIsDomainModalOpen(true)
    },
    [platforms]
  )

  const closeDomainModal = useCallback(() => {
    setModalPlatform(null)
    setIsDomainModalOpen(false)
  }, [])

  const currentPlatform = useMemo(() => {
    return platforms.find((platform) => platform.id === selectedPlatform)
  }, [platforms, selectedPlatform])

  useEffect(() => {
    void loadDetectionSettings()
  }, [loadDetectionSettings])

  const handleTabChange = useCallback(
    (nextTab: string) => {
      setSearchParams({ tab: nextTab })
    },
    [setSearchParams]
  )

  const handleViewWords = useCallback(
    (platformId: string) => {
      setSelectedPlatform(platformId)
      handleTabChange("word-management")
    },
    [setSelectedPlatform, handleTabChange]
  )

  return {
    activeTab,
    platforms,
    selectedPlatform,
    setSelectedPlatform,
    currentPlatform,
    loading,
    lastSyncTime,
    isSyncing,
    cloudStats,
    wordModalState,
    getPlatformTypeText,
    getWordSourceText,
    handleManualSync,
    handleAddPlatform,
    handleDeletePlatform,
    handleAddWord,
    handleDeleteWord,
    handleUpdateWord,
    handleToggleWordEnabled,
    openCreateWordModal,
    openEditWordModal,
    closeWordModal,
    handleReset,
    handleViewWords,
    modalPlatform,
    isDomainModalOpen,
    openDomainModal,
    closeDomainModal,
    handleAddDomains,
    handleRemoveDomain,
    formatSyncTime,
    handleTabChange,
    detectionSettings,
    handleToggleApiDetection,
    handleToggleAutoSwitchByDomain,
    handleToggleCaseSensitive
  }
}
