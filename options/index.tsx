import { useState } from "react"
import type { Platform } from "~types"
import { useWordManager } from "./hooks/useWordManager"
import { CloudSyncSection } from "./components/CloudSyncSection"
import { PlatformSidebar } from "./components/PlatformSidebar"
import { WordManager } from "./components/WordManager"
import { DomainModal } from "./components/DomainModal"
import styles from "./styles.module.css"

export default function OptionsPage() {
  const {
    platforms,
    selectedPlatform,
    setSelectedPlatform,
    currentPlatform,
    loading,
    saveStatus,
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
    handleAddDomains,
    handleRemoveDomain,
    formatSyncTime,
    getPlatformTypeIcon,
    getPlatformTypeText,
    getWordSourceIcon,
    getWordSourceText
  } = useWordManager()

  // 弹窗状态
  const [isDomainModalOpen, setIsDomainModalOpen] = useState(false)
  const [modalPlatform, setModalPlatform] = useState<Platform | null>(null)

  // 打开域名管理弹窗
  const handleOpenDomainModal = (platform: Platform) => {
    console.log('[ platform ] >', platform)
    console.log('[ platforms ] >', platforms)
    // 从最新的 platforms 数组中获取平台数据，确保数据是最新的
    const latestPlatform = platforms.find(p => p.id === platform.id) || platform
    console.log('[ latestPlatform ] >', latestPlatform)
    setModalPlatform(latestPlatform)
    setIsDomainModalOpen(true)
  }

  // 关闭弹窗
  const handleCloseDomainModal = () => {
    setIsDomainModalOpen(false)
    setModalPlatform(null)
  }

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

      <CloudSyncSection
        lastSyncTime={lastSyncTime}
        isSyncing={isSyncing}
        syncStatus={syncStatus}
        cloudStats={cloudStats}
        formatSyncTime={formatSyncTime}
        onSync={handleManualSync}
      />

      <div className={styles.main}>
        <PlatformSidebar
          platforms={platforms}
          selectedPlatform={selectedPlatform}
          getPlatformTypeIcon={getPlatformTypeIcon}
          onSelect={setSelectedPlatform}
          onAdd={handleAddPlatform}
          onDelete={handleDeletePlatform}
          onManageDomains={handleOpenDomainModal}
        />

        <div className={styles.content}>
          <WordManager
            currentPlatform={currentPlatform}
            editingWord={editingWord}
            getPlatformTypeText={getPlatformTypeText}
            getWordSourceIcon={getWordSourceIcon}
            getWordSourceText={getWordSourceText}
            onAddWord={handleAddWord}
            onUpdateWord={handleUpdateWord}
            onDeleteWord={handleDeleteWord}
            onStartEdit={(word) => currentPlatform && setEditingWord({ platformId: currentPlatform.id, word })}
            onCancelEdit={() => setEditingWord(null)}
          />
        </div>
      </div>

      {/* 域名管理弹窗 */}
      <DomainModal
        platform={modalPlatform}
        platforms={platforms}
        isOpen={isDomainModalOpen}
        onClose={handleCloseDomainModal}
        onAddDomains={handleAddDomains}
        onRemoveDomain={handleRemoveDomain}
      />
    </div>
  )
}
