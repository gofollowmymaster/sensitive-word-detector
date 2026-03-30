import { useEffect, useState } from "react"

import { wordStorage } from "~storage/word-storage"
import type { Platform } from "~types"
import { DomainMatcher } from "~utils/domain-matcher"

import styles from "./styles.module.css"

export default function Popup() {
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [selectedPlatform, setSelectedPlatform] = useState<string>("")
  const [detectionEnabled, setDetectionEnabled] = useState<boolean>(true)
  const [loading, setLoading] = useState(true)
  const [currentDomain, setCurrentDomain] = useState<string>("")

  useEffect(() => {
    loadData()

    // 监听窗口获得焦点事件，当用户打开popup时重新加载数据
    const handleFocus = () => {
      loadData()
    }

    window.addEventListener("focus", handleFocus)

    return () => {
      window.removeEventListener("focus", handleFocus)
    }
  }, [])

  const loadData = async () => {
    setLoading(true)
    const [data, enabled] = await Promise.all([
      wordStorage.getPlatforms(),
      wordStorage.isDetectionEnabled()
    ])
    setPlatforms(data)
    setDetectionEnabled(enabled)

    // 获取当前标签页的域名
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tabs[0]?.url) {
      const domain = DomainMatcher.normalizeDomain(tabs[0].url)
      setCurrentDomain(domain)

      // 根据域名自动选择匹配的平台（只取第一个匹配的）
      const matchingPlatforms = DomainMatcher.findMatchingPlatforms(
        data,
        domain
      )
      const matchingPlatform = matchingPlatforms.find((p) => p.enabled)

      console.log("[ matchingPlatform ] >", matchingPlatform)
      if (matchingPlatform) {
        setSelectedPlatform(matchingPlatform.id)
      } else {
        // 如果没有匹配的平台，选择第一个启用的平台
        const enabledPlatform = data.find((p) => p.enabled)
        if (enabledPlatform) {
          setSelectedPlatform(enabledPlatform.id)
        }
      }
    } else {
      // 无法获取域名时，选择第一个启用的平台
      const enabledPlatform = data.find((p) => p.enabled)
      if (enabledPlatform) {
        setSelectedPlatform(enabledPlatform.id)
      }
    }
    setLoading(false)
  }

  const handleToggleDetection = async () => {
    const newEnabled = !detectionEnabled
    await wordStorage.setDetectionEnabled(newEnabled)
    setDetectionEnabled(newEnabled)

    // 通知 content script
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tabs[0]?.id) {
      chrome.tabs.sendMessage(tabs[0].id, {
        type: "TOGGLE_DETECTION",
        enabled: newEnabled
      })
    }
  }

  const handleSelectChange = async (platformId: string) => {
    // 先禁用所有平台
    for (const p of platforms) {
      if (p.enabled) {
        await wordStorage.togglePlatform(p.id)
      }
    }

    // 如果选择了新平台，启用它
    if (platformId) {
      await wordStorage.togglePlatform(platformId)
    }

    // 重新加载平台数据
    const data = await wordStorage.getPlatforms()
    setPlatforms(data)
    setSelectedPlatform(platformId)

    // 通知 content script 更新
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tabs[0]?.id) {
      if (platformId) {
        chrome.tabs.sendMessage(tabs[0].id, { type: "REFRESH_WORDS" })
      } else {
        chrome.tabs.sendMessage(tabs[0].id, { type: "CLEAR_HIGHLIGHTS" })
      }
    }
  }

  const openOptionsPage = () => {
    chrome.runtime.openOptionsPage()
  }

  const currentPlatform = platforms.find((p) => p.id === selectedPlatform)
  const wordCount = currentPlatform?.words.length || 0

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
        <h2 className={styles.title}>敏感词检测器</h2>
        <button
          className={styles.settingsIcon}
          onClick={openOptionsPage}
          title="词库管理">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round">
            <circle cx="12" cy="12" r="3"></circle>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
          </svg>
        </button>
      </div>

      <div className={styles.section}>
        {/* 当前域名 */}
        {currentDomain && (
          <div className={styles.domainInfo}>
            <span className={styles.domainLabel}>当前域名:</span>
            <span className={styles.domainValue}>{currentDomain}</span>
          </div>
        )}

        {/* 检测开关 */}
        <div className={styles.switchWrapper}>
          <span className={styles.switchLabel}>启用检测</span>
          <label className={styles.switch}>
            <input
              type="checkbox"
              checked={detectionEnabled}
              onChange={handleToggleDetection}
              className={styles.switchInput}
            />
            <span
              className={`${styles.switchSlider} ${detectionEnabled ? styles.switchChecked : ""}`}></span>
          </label>
        </div>

        {/* 平台选择 */}
        <div
          className={`${styles.platformSection} ${!detectionEnabled ? styles.disabled : ""}`}>
          <h3 className={styles.sectionTitle}>选择检测平台</h3>
          {platforms.length === 0 ? (
            <div className={styles.empty}>
              <p>暂无平台</p>
              <button className={styles.linkBtn} onClick={openOptionsPage}>
                前往后台页面添加平台
              </button>
            </div>
          ) : (
            <div className={styles.selectWrapper}>
              <select
                className={styles.select}
                value={selectedPlatform}
                onChange={(e) => handleSelectChange(e.target.value)}
                disabled={!detectionEnabled}>
                <option value="">-- 请选择平台 --</option>
                {platforms.map((platform) => (
                  <option key={platform.id} value={platform.id}>
                    {platform.id.startsWith("cloud-") ? "☁️ " : ""}
                    {platform.name} ({platform.words.length} 个词)
                  </option>
                ))}
              </select>
              {selectedPlatform && detectionEnabled && (
                <div className={styles.platformInfo}>
                  <span className={styles.wordCount}>
                    当前平台共 {wordCount} 个敏感词
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={styles.footer}>
        <p className={styles.tip}>
          {detectionEnabled
            ? "选择平台后，插件会自动检测页面中的敏感词并高亮显示"
            : "检测已暂停，开启后将继续检测"}
        </p>
      </div>
    </div>
  )
}
