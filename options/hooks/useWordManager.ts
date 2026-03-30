import { useState, useEffect, useCallback } from "react"
import type { Platform, SensitiveWord, CloudWord } from "~types"
import { wordStorage } from "~storage/word-storage"

export function useWordManager() {
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [selectedPlatform, setSelectedPlatform] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const [saveStatus, setSaveStatus] = useState<string>("")

  // 云端词库相关状态
  const [cloudWords, setCloudWords] = useState<CloudWord[]>([])
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncStatus, setSyncStatus] = useState<string>("")
  const [cloudStats, setCloudStats] = useState<Map<string, number>>(new Map())

  // 编辑状态
  const [editingWord, setEditingWord] = useState<{
    platformId: string
    word: SensitiveWord
  } | null>(null)

  const showSaveStatus = useCallback((message: string) => {
    setSaveStatus(message)
    setTimeout(() => setSaveStatus(""), 2000)
  }, [])

  const loadPlatforms = useCallback(async () => {
    const data = await wordStorage.getPlatforms()
    setPlatforms(data)
    if (data.length > 0 && !selectedPlatform) {
      setSelectedPlatform(data[0].id)
    }
  }, [selectedPlatform])

  const loadCloudData = useCallback(async () => {
    const [words, syncTime, stats] = await Promise.all([
      wordStorage.getCloudWords(),
      wordStorage.getLastSyncTime(),
      wordStorage.getCloudWordsStats()
    ])
    setCloudWords(words)
    setLastSyncTime(syncTime)
    setCloudStats(stats)
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    await Promise.all([loadPlatforms(), loadCloudData()])
    setLoading(false)
  }, [loadPlatforms, loadCloudData])

  useEffect(() => {
    loadData()
  }, [loadData])

  // 手动同步云端词库
  const handleManualSync = useCallback(async () => {
    setIsSyncing(true)
    setSyncStatus("正在同步云端词库...")

    try {
      const result = await chrome.runtime.sendMessage({ type: "MANUAL_SYNC_CLOUD" })
      if (result.success) {
        const platformDetails = result.platformResults
          ?.filter((p: { success: boolean }) => p.success)
          .map((p: { platform: string; added: number }) => `${p.platform}: ${p.added}个`)
          .join(', ')
        setSyncStatus(`同步成功！${platformDetails || `共 ${result.added} 个词`}`)
        await loadCloudData()
        await loadPlatforms()
        showSaveStatus("云端词库同步成功！")
      } else {
        const failedPlatforms = result.platformResults
          ?.filter((p: { success: boolean }) => !p.success)
          .map((p: { platform: string }) => p.platform)
          .join(', ')
        const errorMsg = failedPlatforms ? `同步失败：${failedPlatforms} 平台同步失败` : `同步失败：${result.message}`
        setSyncStatus(errorMsg)
      }
    } catch (error) {
      setSyncStatus("同步出错，请检查网络连接")
    } finally {
      setIsSyncing(false)
      setTimeout(() => setSyncStatus(""), 5000)
    }
  }, [loadCloudData, loadPlatforms, showSaveStatus])

  const handleAddPlatform = useCallback(async (name: string) => {
    if (!name.trim()) return
    await wordStorage.addPlatform(name.trim())
    await loadPlatforms()
    showSaveStatus("平台添加成功！")
  }, [loadPlatforms, showSaveStatus])

  const handleDeletePlatform = useCallback(async (platformId: string) => {
    if (!confirm("确定要删除这个平台吗？平台下的所有敏感词也会被删除。")) {
      return
    }
    await wordStorage.deletePlatform(platformId)
    if (selectedPlatform === platformId) {
      setSelectedPlatform("")
    }
    await loadPlatforms()
    showSaveStatus("平台删除成功！")
  }, [loadPlatforms, selectedPlatform, showSaveStatus])

  const handleAddWord = useCallback(async (platformId: string, word: string, description?: string) => {
    if (!platformId || !word.trim()) return

    if (platformId.startsWith('cloud-')) {
      await wordStorage.addWordToCloudPlatform(
        platformId,
        word.trim(),
        description?.trim() || undefined
      )
    } else {
      await wordStorage.addWord(
        platformId,
        word.trim(),
        description?.trim() || undefined
      )
    }

    await loadPlatforms()
    showSaveStatus("敏感词添加成功！")
  }, [loadPlatforms, showSaveStatus])

  const handleDeleteWord = useCallback(async (platformId: string, wordId: string) => {
    if (!confirm("确定要删除这个敏感词吗？")) return

    if (platformId.startsWith('cloud-')) {
      await wordStorage.deleteWordFromCloudPlatform(platformId, wordId)
    } else {
      await wordStorage.deleteWord(platformId, wordId)
    }

    await loadPlatforms()
    showSaveStatus("敏感词删除成功！")
  }, [loadPlatforms, showSaveStatus])

  const handleUpdateWord = useCallback(async (platformId: string, wordId: string, newWord: string) => {
    if (!newWord.trim()) return

    if (platformId.startsWith('cloud-')) {
      await wordStorage.updateWordInCloudPlatform(
        platformId,
        wordId,
        { word: newWord.trim() }
      )
    } else {
      await wordStorage.updateWord(platformId, wordId, {
        word: newWord.trim()
      })
    }

    setEditingWord(null)
    await loadPlatforms()
    showSaveStatus("敏感词修改成功！")
  }, [loadPlatforms, showSaveStatus])

  const handleReset = useCallback(async () => {
    if (!confirm("确定要重置为默认词库吗？所有自定义的修改将会丢失。")) {
      return
    }
    await wordStorage.resetToDefault()
    await loadData()
    showSaveStatus("已重置为默认词库！")
  }, [loadData, showSaveStatus])

  // 格式化同步时间
  const formatSyncTime = useCallback((timestamp: number | null): string => {
    if (!timestamp) return "从未同步"
    const date = new Date(timestamp)
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    })
  }, [])

  // 获取平台类型标识
  const getPlatformTypeIcon = useCallback((platform: Platform): string => {
    if (platform.id.startsWith('cloud-')) return '☁️'
    return '📁'
  }, [])

  // 获取平台类型描述
  const getPlatformTypeText = useCallback((platform: Platform): string => {
    if (platform.id.startsWith('cloud-')) return '云端平台'
    return '本地平台'
  }, [])

  // 获取词的来源标识
  const getWordSourceIcon = useCallback((word: SensitiveWord): string => {
    if (word.source === 'cloud') return '☁️'
    return '📝'
  }, [])

  // 获取词的来源描述
  const getWordSourceText = useCallback((word: SensitiveWord): string => {
    if (word.source === 'cloud') return `云端 (${word.supplierCode || 'unknown'})`
    return '本地添加'
  }, [])

  // 添加单个域名到平台
  const handleAddDomain = useCallback(async (platformId: string, domain: string): Promise<boolean> => {
    // 判断是否为云端平台
    const isCloudPlatform = platformId.startsWith('cloud-')
    const success = isCloudPlatform
      ? await wordStorage.addDomainToCloudPlatform(platformId, domain)
      : await wordStorage.addDomainToPlatform(platformId, domain)
    
    if (success) {
      await loadPlatforms()
      showSaveStatus("域名添加成功！")
    }
    return success
  }, [loadPlatforms, showSaveStatus])

  // 批量添加域名到平台
  const handleAddDomains = useCallback(async (platformId: string, domains: string[]): Promise<void> => {
    // 判断是否为云端平台
    const isCloudPlatform = platformId.startsWith('cloud-')
    
    // 获取当前域名列表
    const currentDomains = isCloudPlatform
      ? await wordStorage.getCloudPlatformDomains(platformId)
      : (await wordStorage.getLibrary()).platforms.find((p) => p.id === platformId)?.domains || []
    
    // 过滤掉已存在的域名
    const newDomains = domains.filter(d => !currentDomains.includes(d))

    if (newDomains.length === 0) return

    // 批量添加
    if (isCloudPlatform) {
      for (const domain of newDomains) {
        await wordStorage.addDomainToCloudPlatform(platformId, domain)
      }
    } else {
      for (const domain of newDomains) {
        await wordStorage.addDomainToPlatform(platformId, domain)
      }
    }

    await loadPlatforms()
    showSaveStatus(`成功添加 ${newDomains.length} 个域名！`)
  }, [loadPlatforms, showSaveStatus])

  // 从平台移除域名
  const handleRemoveDomain = useCallback(async (platformId: string, domain: string): Promise<void> => {
    // 判断是否为云端平台
    const isCloudPlatform = platformId.startsWith('cloud-')
    
    if (isCloudPlatform) {
      await wordStorage.removeDomainFromCloudPlatform(platformId, domain)
    } else {
      await wordStorage.removeDomainFromPlatform(platformId, domain)
    }
    
    await loadPlatforms()
    showSaveStatus("域名删除成功！")
  }, [loadPlatforms, showSaveStatus])

  const currentPlatform = platforms.find((p) => p.id === selectedPlatform)

  return {
    platforms,
    selectedPlatform,
    setSelectedPlatform,
    currentPlatform,
    loading,
    saveStatus,
    cloudWords,
    lastSyncTime,
    isSyncing,
    syncStatus,
    cloudStats,
    editingWord,
    setEditingWord,
    handleManualSync,
    handleAddPlatform,
    handleDeletePlatform,
    handleAddWord,
    handleDeleteWord,
    handleUpdateWord,
    handleReset,
    handleAddDomain,
    handleAddDomains,
    handleRemoveDomain,
    formatSyncTime,
    getPlatformTypeIcon,
    getPlatformTypeText,
    getWordSourceIcon,
    getWordSourceText,
    loadData
  }
}
