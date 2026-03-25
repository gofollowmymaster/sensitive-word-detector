import { useState, useEffect } from "react"
import type { Platform, SensitiveWord, CloudWord } from "~types"
import { wordStorage } from "~storage/word-storage"
import styles from "./styles.module.css"

export default function OptionsPage() {
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [selectedPlatform, setSelectedPlatform] = useState<string>("")
  const [newPlatformName, setNewPlatformName] = useState("")
  const [newWord, setNewWord] = useState("")
  const [newDescription, setNewDescription] = useState("")
  const [editingWord, setEditingWord] = useState<{
    platformId: string
    word: SensitiveWord
  } | null>(null)
  const [editValue, setEditValue] = useState("")
  const [loading, setLoading] = useState(true)
  const [saveStatus, setSaveStatus] = useState<string>("")

  // 云端词库相关状态
  const [cloudWords, setCloudWords] = useState<CloudWord[]>([])
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncStatus, setSyncStatus] = useState<string>("")
  const [cloudStats, setCloudStats] = useState<Map<string, number>>(new Map())

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    await Promise.all([
      loadPlatforms(),
      loadCloudData()
    ])
    setLoading(false)
  }

  const loadPlatforms = async () => {
    const data = await wordStorage.getPlatforms()
    setPlatforms(data)
    if (data.length > 0 && !selectedPlatform) {
      setSelectedPlatform(data[0].id)
    }
  }

  const loadCloudData = async () => {
    const [words, syncTime, stats] = await Promise.all([
      wordStorage.getCloudWords(),
      wordStorage.getLastSyncTime(),
      wordStorage.getCloudWordsStats()
    ])
    setCloudWords(words)
    setLastSyncTime(syncTime)
    setCloudStats(stats)
  }

  const showSaveStatus = (message: string) => {
    setSaveStatus(message)
    setTimeout(() => setSaveStatus(""), 2000)
  }

  // 手动同步云端词库
  const handleManualSync = async () => {
    setIsSyncing(true)
    setSyncStatus("正在同步云端词库...")

    try {
      const result = await chrome.runtime.sendMessage({ type: "MANUAL_SYNC_CLOUD" })
      if (result.success) {
        // 显示各平台的同步结果
        const platformDetails = result.platformResults
          ?.filter((p: { success: boolean }) => p.success)
          .map((p: { platform: string; added: number }) => `${p.platform}: ${p.added}个`)
          .join(', ')
        setSyncStatus(`同步成功！${platformDetails || `共 ${result.added} 个词`}`)
        await loadCloudData()
        await loadPlatforms() // 重新加载平台列表
        showSaveStatus("云端词库同步成功！")
      } else {
        // 显示失败的详细信息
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
      // 5秒后清除同步状态
      setTimeout(() => setSyncStatus(""), 5000)
    }
  }

  // 格式化同步时间
  const formatSyncTime = (timestamp: number | null): string => {
    if (!timestamp) return "从未同步"
    const date = new Date(timestamp)
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  const handleAddPlatform = async () => {
    if (!newPlatformName.trim()) return
    await wordStorage.addPlatform(newPlatformName.trim())
    setNewPlatformName("")
    await loadPlatforms()
    showSaveStatus("平台添加成功！")
  }

  const handleDeletePlatform = async (platformId: string) => {
    if (!confirm("确定要删除这个平台吗？平台下的所有敏感词也会被删除。")) {
      return
    }
    await wordStorage.deletePlatform(platformId)
    if (selectedPlatform === platformId) {
      setSelectedPlatform("")
    }
    await loadPlatforms()
    showSaveStatus("平台删除成功！")
  }

  const handleAddWord = async () => {
    if (!selectedPlatform || !newWord.trim()) return
    
    // 判断是否为云端平台
    if (selectedPlatform.startsWith('cloud-')) {
      // 向云端平台添加本地词
      await wordStorage.addWordToCloudPlatform(
        selectedPlatform,
        newWord.trim(),
        newDescription.trim() || undefined
      )
    } else {
      // 向本地平台添加词
      await wordStorage.addWord(
        selectedPlatform,
        newWord.trim(),
        newDescription.trim() || undefined
      )
    }
    
    setNewWord("")
    setNewDescription("")
    await loadPlatforms()
    showSaveStatus("敏感词添加成功！")
  }

  const handleDeleteWord = async (platformId: string, wordId: string) => {
    if (!confirm("确定要删除这个敏感词吗？")) return
    
    // 判断是否为云端平台
    if (platformId.startsWith('cloud-')) {
      await wordStorage.deleteWordFromCloudPlatform(platformId, wordId)
    } else {
      await wordStorage.deleteWord(platformId, wordId)
    }
    
    await loadPlatforms()
    showSaveStatus("敏感词删除成功！")
  }

  const handleStartEdit = (platformId: string, word: SensitiveWord) => {
    setEditingWord({ platformId, word })
    setEditValue(word.word)
  }

  const handleSaveEdit = async () => {
    if (!editingWord || !editValue.trim()) return
    
    // 判断是否为云端平台
    if (editingWord.platformId.startsWith('cloud-')) {
      await wordStorage.updateWordInCloudPlatform(
        editingWord.platformId,
        editingWord.word.id,
        { word: editValue.trim() }
      )
    } else {
      await wordStorage.updateWord(editingWord.platformId, editingWord.word.id, {
        word: editValue.trim()
      })
    }
    
    setEditingWord(null)
    setEditValue("")
    await loadPlatforms()
    showSaveStatus("敏感词修改成功！")
  }

  const handleCancelEdit = () => {
    setEditingWord(null)
    setEditValue("")
  }

  const handleReset = async () => {
    if (!confirm("确定要重置为默认词库吗？所有自定义的修改将会丢失。")) {
      return
    }
    await wordStorage.resetToDefault()
    await loadData()
    showSaveStatus("已重置为默认词库！")
  }

  // 获取词的来源标识
  const getWordSourceIcon = (word: SensitiveWord): string => {
    if (word.source === 'cloud') return '☁️'
    return '📝'
  }

  // 获取词的来源描述
  const getWordSourceText = (word: SensitiveWord): string => {
    if (word.source === 'cloud') return `云端 (${word.supplierCode || 'unknown'})`
    return '本地添加'
  }

  // 获取平台类型标识
  const getPlatformTypeIcon = (platform: Platform): string => {
    if (platform.id.startsWith('cloud-')) return '☁️'
    return '📁'
  }

  // 获取平台类型描述
  const getPlatformTypeText = (platform: Platform): string => {
    if (platform.id.startsWith('cloud-')) return '云端平台'
    return '本地平台'
  }

  const currentPlatform = platforms.find((p) => p.id === selectedPlatform)

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>加载中...</div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>敏感词库管理</h1>
        <button className={styles.resetBtn} onClick={handleReset}>
          重置默认词库
        </button>
      </div>

      {saveStatus && (
        <div className={styles.statusBar}>{saveStatus}</div>
      )}

      {/* 云端词库管理区域 */}
      <div className={styles.cloudSection}>
        <div className={styles.cloudHeader}>
          <h2 className={styles.cloudTitle}>☁️ 云端词库管理</h2>
          <span className={styles.syncTime}>
            上次同步: {formatSyncTime(lastSyncTime)}
          </span>
        </div>

        <div className={styles.cloudStats}>
          <div className={styles.statsTitle}>云端词统计:</div>
          {cloudStats.size === 0 ? (
            <div className={styles.statsEmpty}>暂无云端数据</div>
          ) : (
            <div className={styles.statsList}>
              {Array.from(cloudStats.entries()).map(([supplier, count]) => (
                <div key={supplier} className={styles.statsItem}>
                  <span className={styles.statsName}>{supplier.toUpperCase()}</span>
                  <span className={styles.statsCount}>{count} 个词</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.syncSection}>
          <button
            className={styles.syncBtn}
            onClick={handleManualSync}
            disabled={isSyncing}
          >
            {isSyncing ? (
              <>
                <span className={styles.spinner}>🔄</span>
                同步中...
              </>
            ) : (
              <>
                <span>🔄</span>
                手动同步云端词库
              </>
            )}
          </button>
          {syncStatus && (
            <div className={`${styles.syncStatus} ${syncStatus.includes('失败') || syncStatus.includes('出错') ? styles.syncError : styles.syncSuccess}`}>
              {syncStatus}
            </div>
          )}
          <p className={styles.syncTip}>
            点击同步将清空本地云端数据并获取最新数据，本地新增的词不会被删除
          </p>
        </div>
      </div>

      <div className={styles.main}>
        {/* 左侧：平台管理 */}
        <div className={styles.sidebar}>
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>添加平台</h2>
            <div className={styles.inputGroup}>
              <input
                type="text"
                value={newPlatformName}
                onChange={(e) => setNewPlatformName(e.target.value)}
                placeholder="输入平台名称"
                className={styles.input}
              />
              <button
                className={styles.addBtn}
                onClick={handleAddPlatform}
                disabled={!newPlatformName.trim()}
              >
                添加
              </button>
            </div>
          </div>

          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>平台列表</h2>
            {platforms.length === 0 ? (
              <div className={styles.empty}>暂无平台</div>
            ) : (
              <div className={styles.platformList}>
                {platforms.map((platform) => (
                  <div
                    key={platform.id}
                    className={`${styles.platformItem} ${
                      selectedPlatform === platform.id ? styles.active : ""
                    }`}
                    onClick={() => setSelectedPlatform(platform.id)}
                  >
                    <div className={styles.platformInfo}>
                      <span className={styles.platformName}>
                        <span className={styles.platformTypeIconSmall}>{getPlatformTypeIcon(platform)}</span>
                        {platform.name}
                      </span>
                      <span className={styles.wordCount}>
                        {platform.words.length} 个词
                      </span>
                    </div>
                    {!platform.id.startsWith('cloud-') && (
                      <button
                        className={styles.deletePlatformBtn}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeletePlatform(platform.id)
                        }}
                        title="删除平台"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 右侧：敏感词管理 */}
        <div className={styles.content}>
          {currentPlatform ? (
            <>
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  添加敏感词到 &quot;{currentPlatform.name}&quot;
                  <span className={styles.platformTypeTag}>{getPlatformTypeText(currentPlatform)}</span>
                </h2>
                <div className={styles.addWordForm}>
                  <input
                    type="text"
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    placeholder="输入敏感词"
                    className={styles.input}
                  />
                  <input
                    type="text"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="输入描述（可选）"
                    className={styles.input}
                  />
                  <button
                    className={styles.addBtn}
                    onClick={handleAddWord}
                    disabled={!newWord.trim()}
                  >
                    添加敏感词
                  </button>
                </div>
              </div>

              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  {currentPlatform.name} 的敏感词列表
                  <span className={styles.countBadge}>
                    {currentPlatform.words.length} 个词
                  </span>
                </h2>
                {currentPlatform.words.length === 0 ? (
                  <div className={styles.empty}>暂无敏感词</div>
                ) : (
                  <div className={styles.wordList}>
                    {currentPlatform.words.map((word) => (
                      <div key={word.id} className={styles.wordItem}>
                        {editingWord?.word.id === word.id ? (
                          <div className={styles.editForm}>
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className={styles.editInput}
                              autoFocus
                            />
                            <button
                              className={styles.saveBtn}
                              onClick={handleSaveEdit}
                            >
                              保存
                            </button>
                            <button
                              className={styles.cancelBtn}
                              onClick={handleCancelEdit}
                            >
                              取消
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className={styles.wordInfo}>
                              <div className={styles.wordMain}>
                                <span className={styles.wordSourceIcon}>
                                  {getWordSourceIcon(word)}
                                </span>
                                <span className={styles.wordText}>
                                  {word.word}
                                </span>
                              </div>
                              {word.description && (
                                <span className={styles.wordDesc}>
                                  {word.description}
                                </span>
                              )}
                              <span className={styles.wordSource}>
                                {getWordSourceText(word)}
                              </span>
                            </div>
                            <div className={styles.wordActions}>
                              <button
                                className={styles.editBtn}
                                onClick={() =>
                                  handleStartEdit(currentPlatform.id, word)
                                }
                              >
                                编辑
                              </button>
                              <button
                                className={styles.deleteBtn}
                                onClick={() =>
                                  handleDeleteWord(currentPlatform.id, word.id)
                                }
                              >
                                删除
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📚</div>
              <p>请先选择一个平台或创建新平台</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
