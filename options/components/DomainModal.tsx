import { useState, useCallback } from "react"
import type React from "react"
import type { Platform } from "~types"
import { DomainMatcher } from "~utils/domain-matcher"
import styles from "../styles.module.css"

interface DomainModalProps {
  platform: Platform | null
  platforms: Platform[]
  isOpen: boolean
  onClose: () => void
  onAddDomains: (platformId: string, domains: string[]) => Promise<void>
  onRemoveDomain: (platformId: string, domain: string) => void
}

export const DomainModal: React.FC<DomainModalProps> = ({
  platform,
  platforms,
  isOpen,
  onClose,
  onAddDomains,
  onRemoveDomain
}) => {
  const [domainInput, setDomainInput] = useState("")
  const [error, setError] = useState("")
  const [successCount, setSuccessCount] = useState(0)

  const handleClose = useCallback(() => {
    setDomainInput("")
    setError("")
    setSuccessCount(0)
    onClose()
  }, [onClose])

  const handleAdd = async () => {
    if (!platform || !domainInput.trim()) return

    // 支持多种分隔符：换行、逗号、空格
    const domains = domainInput
      .split(/[\n,，\s]+/)
      .map(d => d.trim())
      .filter(d => d.length > 0)

    if (domains.length === 0) {
      setError("请输入至少一个域名")
      return
    }

    // 验证所有域名
    const invalidDomains: string[] = []
    const validDomains: string[] = []

    for (const domain of domains) {
      if (DomainMatcher.isValidDomain(domain)) {
        validDomains.push(DomainMatcher.formatDomain(domain))
      } else {
        invalidDomains.push(domain)
      }
    }

    if (invalidDomains.length > 0) {
      setError(`以下域名格式无效: ${invalidDomains.join(", ")}`)
      return
    }

    // 去重
    const currentDomains = platform.domains || []
    const newDomains = validDomains.filter(d => !currentDomains.includes(d))

    if (newDomains.length === 0) {
      setError("所有域名都已存在")
      return
    }

    await onAddDomains(platform.id, newDomains)
    setSuccessCount(newDomains.length)
    setDomainInput("")
    setError("")

    // 3秒后清除成功提示
    setTimeout(() => setSuccessCount(0), 3000)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && e.metaKey) {
      handleAdd()
    }
  }

  const handleRemove = (domain: string) => {
    if (!platform) return
    onRemoveDomain(platform.id, domain)
  }

  if (!isOpen || !platform) return null

  // 从最新的 platforms 数组中获取当前平台的域名列表
  const currentPlatform = platforms.find(p => p.id === platform.id)
  const domains = currentPlatform?.domains || []

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalContent}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>
            绑定域名 - {platform.name}
          </h3>
          <button className={styles.modalCloseBtn} onClick={handleClose}>
            ×
          </button>
        </div>

        <div className={styles.modalBody}>
          {/* 批量输入区域 */}
          <div className={styles.domainInputSection}>
            <label className={styles.domainInputLabel}>
              批量添加域名（支持换行、逗号或空格分隔）
            </label>
            <textarea
              className={styles.domainTextarea}
              value={domainInput}
              onChange={(e) => {
                setDomainInput(e.target.value)
                setError("")
              }}
              onKeyDown={handleKeyDown}
              placeholder={`例如：
example.com
*.example.com
sub.example.com`}
              rows={4}
            />
            {error && <div className={styles.domainInputError}>{error}</div>}
            {successCount > 0 && (
              <div className={styles.domainInputSuccess}>
                成功添加 {successCount} 个域名
              </div>
            )}
            <button
              className={styles.domainAddBtn}
              onClick={handleAdd}
              disabled={!domainInput.trim()}
            >
              添加域名
            </button>
          </div>

          {/* 已绑定域名列表 */}
          <div className={styles.domainListSection}>
            <div className={styles.domainListHeader}>
              <span className={styles.domainListTitle}>已绑定域名</span>
              <span className={styles.domainListCount}>{domains.length} 个</span>
            </div>

            {domains.length === 0 ? (
              <div className={styles.domainListEmpty}>
                暂无绑定域名，该平台将在所有网站生效
              </div>
            ) : (
              <div className={styles.domainListItems}>
                {domains.map((domain) => (
                  <div key={domain} className={styles.domainListItem}>
                    <span className={styles.domainListItemText}>{domain}</span>
                    <button
                      className={styles.domainListItemDelete}
                      onClick={() => handleRemove(domain)}
                      title="删除域名"
                    >
                      删除
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 提示信息 */}
          <div className={styles.domainTips}>
            <p>💡 提示：</p>
            <ul>
              <li>使用 * 作为通配符，如 *.example.com 可匹配所有子域名</li>
              <li>绑定域名后，该平台只在匹配的域名下生效</li>
              <li>未绑定域名的平台将在所有网站生效</li>
            </ul>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button className={styles.modalCloseBtn2} onClick={handleClose}>
            关闭
          </button>
        </div>
      </div>
    </div>
  )
}
