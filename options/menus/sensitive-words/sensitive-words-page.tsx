import { Card, Tabs } from "antd"

import { DomainModal } from "./components/domain-modal"
import { PlatformManagementTab } from "./components/platform-management-tab"
import { SettingsTab } from "./components/settings-tab"
import { WordManagementTab } from "./components/word-management-tab"
import { useSensitiveWordsPage } from "./hooks/use-sensitive-words-page"

export function SensitiveWordsPage() {
  const {
    activeTab,
    platforms,
    selectedPlatform,
    currentPlatform,
    loading,
    lastSyncTime,
    isSyncing,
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
  } = useSensitiveWordsPage()

  if (loading) {
    return <Card className="min-h-[520px]" loading />
  }

  return (
    <div className="flex flex-col  ">
      <Card className="min-h-[520px]">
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
                  lastSyncTime={lastSyncTime}
                  isSyncing={isSyncing}
                  formatSyncTime={formatSyncTime}
                  onSync={handleManualSync}
                  onAddPlatform={handleAddPlatform}
                  onDeletePlatform={handleDeletePlatform}
                  onManageDomains={openDomainModal}
                  onViewWords={handleViewWords}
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
                  onToggleWordEnabled={handleToggleWordEnabled}
                  onDeleteWord={handleDeleteWord}
                  onOpenCreate={() =>
                    currentPlatform && openCreateWordModal(currentPlatform.id)
                  }
                  onOpenEdit={(word) =>
                    currentPlatform &&
                    openEditWordModal(currentPlatform.id, word)
                  }
                  onCloseWordModal={closeWordModal}
                />
              )
            },
            {
              key: "settings",
              label: "配置选项",
              children: (
                <SettingsTab
                  settings={detectionSettings}
                  onToggleApiDetection={handleToggleApiDetection}
                  onToggleAutoSwitchByDomain={handleToggleAutoSwitchByDomain}
                  onToggleCaseSensitive={handleToggleCaseSensitive}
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
