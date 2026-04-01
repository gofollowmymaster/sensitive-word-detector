import { Alert, Card, Space, Tabs } from "antd"

import { DomainModal } from "./components/domain-modal"
import { PlatformManagementTab } from "./components/platform-management-tab"
import { WordManagementTab } from "./components/word-management-tab"
import { useSensitiveWordsPage } from "./hooks/use-sensitive-words-page"
import styles from "./sensitive-words-page.module.css"

export function SensitiveWordsPage() {
  const {
    activeTab,
    platforms,
    selectedPlatform,
    currentPlatform,
    loading,
    saveStatus,
    lastSyncTime,
    isSyncing,
    syncStatus,
    cloudStats,
    wordModalState,
    getPlatformTypeText,
    getWordSourceText,
    setSelectedPlatform,
    handleManualSync,
    handleAddPlatform,
    handleDeletePlatform,
    handleAddWord,
    handleDeleteWord,
    handleUpdateWord,
    openCreateWordModal,
    openEditWordModal,
    closeWordModal,
    handleReset,
    modalPlatform,
    isDomainModalOpen,
    openDomainModal,
    closeDomainModal,
    handleAddDomains,
    handleRemoveDomain,
    formatSyncTime,
    handleTabChange
  } = useSensitiveWordsPage()

  if (loading) {
    return <Card className={styles.tabsCard} loading />
  }

  return (
    <div className={styles.page}>
      <div>
        <Space direction="vertical" size={8} style={{ display: "flex" }}>
          {saveStatus ? <Alert message={saveStatus} showIcon type="success" /> : null}
          {syncStatus && activeTab === "word-management" ? (
            <Alert
              message={syncStatus}
              showIcon
              type={
                syncStatus.includes("失败") || syncStatus.includes("出错")
                  ? "error"
                  : "success"
              }
            />
          ) : null}
        </Space>
      </div>

      <Card className={styles.tabsCard}>
        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          items={[
            {
              key: "platform-management",
              label: "平台管理",
              children: (
                <PlatformManagementTab
                  platforms={platforms}
                  cloudStats={cloudStats}
                  lastSyncTime={lastSyncTime}
                  isSyncing={isSyncing}
                  syncStatus={syncStatus}
                  formatSyncTime={formatSyncTime}
                  onSync={handleManualSync}
                  onAddPlatform={handleAddPlatform}
                  onDeletePlatform={handleDeletePlatform}
                  onManageDomains={openDomainModal}
                  onReset={handleReset}
                />
              )
            },
            {
              key: "word-management",
              label: "敏感词管理",
              children: (
                <WordManagementTab
                  platforms={platforms}
                  selectedPlatform={selectedPlatform}
                  currentPlatform={currentPlatform}
                  wordModalState={wordModalState}
                  getPlatformTypeText={getPlatformTypeText}
                  getWordSourceText={getWordSourceText}
                  onSelectPlatform={setSelectedPlatform}
                  onAddWord={handleAddWord}
                  onUpdateWord={handleUpdateWord}
                  onDeleteWord={handleDeleteWord}
                  onOpenCreate={() =>
                    currentPlatform && openCreateWordModal(currentPlatform.id)
                  }
                  onOpenEdit={(word) =>
                    currentPlatform && openEditWordModal(currentPlatform.id, word)
                  }
                  onCloseWordModal={closeWordModal}
                />
              )
            }
          ]}
        />
      </Card>

      <DomainModal
        platform={modalPlatform}
        platforms={platforms}
        isOpen={isDomainModalOpen}
        onClose={closeDomainModal}
        onAddDomains={handleAddDomains}
        onRemoveDomain={handleRemoveDomain}
      />
    </div>
  )
}
