import { useState } from "react"
import type React from "react"
import type { Platform } from "~types"
import styles from "../styles.module.css"

interface PlatformSidebarProps {
  platforms: Platform[]
  selectedPlatform: string
  getPlatformTypeIcon: (platform: Platform) => string
  onSelect: (platformId: string) => void
  onAdd: (name: string) => void
  onDelete: (platformId: string) => void
  onManageDomains?: (platform: Platform) => void
}

export const PlatformSidebar: React.FC<PlatformSidebarProps> = ({
  platforms,
  selectedPlatform,
  getPlatformTypeIcon,
  onSelect,
  onAdd,
  onDelete,
  onManageDomains
}) => {
  const [newPlatformName, setNewPlatformName] = useState("")

  const handleAdd = () => {
    if (!newPlatformName.trim()) return
    onAdd(newPlatformName.trim())
    setNewPlatformName("")
  }

  const handleManageDomains = (e: React.MouseEvent, platform: Platform) => {
    e.stopPropagation()
    onManageDomains?.(platform)
  }

  return (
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
            onClick={handleAdd}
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
                onClick={() => onSelect(platform.id)}
              >
                <div className={styles.platformInfo}>
                  <span className={styles.platformName}>
                    <span className={styles.platformTypeIconSmall}>{getPlatformTypeIcon(platform)}</span>
                    {platform.name}
                  </span>
                  <span className={styles.wordCount}>
                    {platform.words.length} 个词
                    {platform.domains && platform.domains.length > 0 && (
                      <span className={styles.domainCount}> · {platform.domains.length} 个域名</span>
                    )}
                  </span>
                </div>
                <div className={styles.platformActions}>
                  {/* 域名管理按钮 - 所有平台都支持 */}
                  {onManageDomains && (
                    <button
                      className={styles.manageDomainBtn}
                      onClick={(e) => handleManageDomains(e, platform)}
                      title="管理域名"
                    >
                      🌐
                    </button>
                  )}
                  {/* 删除按钮 - 只对本地平台显示 */}
                  {!platform.id.startsWith('cloud-') && (
                    <button
                      className={styles.deletePlatformBtn}
                      onClick={(e) => {
                        e.stopPropagation()
                        onDelete(platform.id)
                      }}
                      title="删除平台"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
