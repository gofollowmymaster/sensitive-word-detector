import "../styles/uno.css"

import { useEffect, useState } from "react"

import { wordStorage } from "~storage/word-storage"
import type { DetectionSettings, Platform } from "~types"

const defaultSettings: DetectionSettings = {
  apiDetectionEnabled: false,
  autoSwitchByDomain: false,
  caseSensitive: false
}

export default function Popup() {
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [selectedPlatform, setSelectedPlatform] = useState<string>("")
  const [detectionEnabled, setDetectionEnabled] = useState<boolean>(true)
  const [settings, setSettings] = useState<DetectionSettings>(defaultSettings)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void loadData()

    const handleFocus = () => {
      void loadData()
    }

    window.addEventListener("focus", handleFocus)

    const messageListener = (message: any) => {
      if (message.type === "PLATFORM_CHANGED") {
        setSelectedPlatform(message.platformId)
      } else if (message.type === "PLATFORM_CLEARED") {
        setSelectedPlatform("")
      }
    }

    chrome.runtime.onMessage.addListener(messageListener)

    return () => {
      window.removeEventListener("focus", handleFocus)
      chrome.runtime.onMessage.removeListener(messageListener)
    }
  }, [])

  const loadData = async () => {
    setLoading(true)

    const [data, enabled, detectionSettings] = await Promise.all([
      wordStorage.getPlatforms(),
      wordStorage.isDetectionEnabled(),
      wordStorage.getDetectionSettings()
    ])

    setPlatforms(data)
    setDetectionEnabled(enabled)
    setSettings(detectionSettings)

    await refreshCurrentPlatform()
    setLoading(false)
  }

  const refreshCurrentPlatform = async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        type: "GET_CURRENT_PLATFORM"
      })
      setSelectedPlatform(response?.platformId || "")
    } catch {
      setSelectedPlatform("")
    }
  }

  const getActiveTabId = async () => {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
    return tabs[0]?.id
  }

  const sendMessageToActiveTab = async (
    message: Record<string, string | boolean>
  ) => {
    const tabId = await getActiveTabId()

    if (!tabId) {
      return
    }

    try {
      await chrome.tabs.sendMessage(tabId, message)
    } catch {}
  }

  const handleToggleDetection = async () => {
    const newEnabled = !detectionEnabled
    await wordStorage.setDetectionEnabled(newEnabled)
    setDetectionEnabled(newEnabled)

    await sendMessageToActiveTab({
      type: "TOGGLE_DETECTION",
      enabled: newEnabled
    })
  }

  const handleToggleApiDetection = async (enabled: boolean) => {
    await wordStorage.setApiDetectionEnabled(enabled)
    setSettings((current) => ({
      ...current,
      apiDetectionEnabled: enabled
    }))

    await sendMessageToActiveTab({
      type: "REFRESH_WORDS"
    })
  }

  const handleToggleAutoSwitchByDomain = async (enabled: boolean) => {
    await wordStorage.setAutoSwitchByDomainEnabled(enabled)
    setSettings((current) => ({
      ...current,
      autoSwitchByDomain: enabled
    }))

    await refreshCurrentPlatform()
    await sendMessageToActiveTab({
      type: "REFRESH_WORDS"
    })
  }

  const handleToggleCaseSensitive = async (enabled: boolean) => {
    await wordStorage.setCaseSensitive(enabled)
    setSettings((current) => ({
      ...current,
      caseSensitive: enabled
    }))

    await sendMessageToActiveTab({
      type: "CASE_SENSITIVE_CHANGED",
      caseSensitive: enabled
    })
  }

  const handleSelectChange = async (platformId: string) => {
    if (settings.autoSwitchByDomain) {
      return
    }

    try {
      const response = await chrome.runtime.sendMessage({
        type: "SET_CURRENT_PLATFORM",
        platformId
      })

      if (response?.success) {
        setSelectedPlatform(platformId)

        if (platformId) {
          for (const platform of platforms) {
            const shouldBeEnabled = platform.id === platformId
            if (platform.enabled !== shouldBeEnabled) {
              await wordStorage.togglePlatform(platform.id)
            }
          }
        }

        const data = await wordStorage.getPlatforms()
        setPlatforms(data)

        if (platformId) {
          await sendMessageToActiveTab({ type: "REFRESH_WORDS" })
        } else {
          await sendMessageToActiveTab({ type: "CLEAR_HIGHLIGHTS" })
        }
      }
    } catch (error) {
      console.error("[Popup] 设置平台失败:", error)
    }
  }

  const openOptionsPage = () => {
    chrome.runtime.openOptionsPage()
  }

  const currentPlatform = platforms.find(
    (platform) => platform.id === selectedPlatform
  )
  const wordCount = currentPlatform?.words.length || 0

  if (loading) {
    return (
      <div
        className="w-[320px] min-h-[180px] text-[14px] leading-[1.5] [font-family:-apple-system,BlinkMacSystemFont,'Segoe_UI',Roboto,sans-serif]"
        style={{ backgroundColor: "#fafafa", color: "#262626" }}>
        <div className="p-10 text-center" style={{ color: "#8c8c8c" }}>
          加载中...
        </div>
      </div>
    )
  }

  return (
    <div
      className="w-[320px] min-h-[180px] text-[14px] leading-[1.5] [font-family:-apple-system,BlinkMacSystemFont,'Segoe_UI',Roboto,sans-serif]"
      style={{ backgroundColor: "#fafafa", color: "#262626" }}>
      <div
        className="flex items-center justify-between border-b p-4"
        style={{ backgroundColor: "#fff", borderColor: "#e8e8e8" }}>
        <h2 className="m-0 text-[16px] font-600" style={{ color: "#262626" }}>
          文案检测器
        </h2>
        <button
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border-none bg-transparent transition-all duration-200 hover:bg-[#f0f0f0] hover:text-[#262626]"
          style={{ color: "#8c8c8c" }}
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

      <div className="p-4">
        <div
          className="mb-5 flex items-center justify-between rounded-[8px] border p-3"
          style={{ backgroundColor: "#fff", borderColor: "#e8e8e8" }}>
          <span className="text-[14px] font-500" style={{ color: "#262626" }}>
            启用检测
          </span>
          <ToggleSwitch
            checked={detectionEnabled}
            onChange={handleToggleDetection}
          />
        </div>

        <div
          className={`mb-4 rounded-[6px] border px-3 py-2 transition-opacity duration-300 ${
            !detectionEnabled ? "opacity-50" : ""
          }`}
          style={{ backgroundColor: "#fcfcfc", borderColor: "#f2f2f2" }}>
          <div
            className="mb-2 text-[12px] font-500"
            style={{ color: "#8c8c8c" }}>
            检测配置
          </div>
          <div className="flex flex-col gap-2">
            <ConfigSwitchRow
              title="是否检测接口"
              description="开启后仅在存在有效平台时注入接口拦截器"
              checked={settings.apiDetectionEnabled}
              onChange={handleToggleApiDetection}
            />
            <ConfigSwitchRow
              title="是否自动按域名切换词库"
              description="开启后按当前页面域名自动匹配平台"
              checked={settings.autoSwitchByDomain}
              onChange={handleToggleAutoSwitchByDomain}
            />
            <ConfigSwitchRow
              title="大小写敏感"
              description="开启后仅匹配大小写完全一致的敏感词"
              checked={settings.caseSensitive}
              onChange={handleToggleCaseSensitive}
            />
          </div>
        </div>

        {!settings.autoSwitchByDomain && (
          <div
            className={`mb-5 transition-opacity duration-300 ${
              !detectionEnabled ? "pointer-events-none opacity-50" : ""
            }`}>
            <h3
              className="mb-3 mt-0 text-[14px] font-600"
              style={{ color: "#262626" }}>
              选择检测平台
            </h3>
            {platforms.length === 0 ? (
              <div
                className="rounded-[6px] border border-dashed px-6 py-6 text-center"
                style={{
                  backgroundColor: "#fff",
                  borderColor: "#d9d9d9",
                  color: "#8c8c8c"
                }}>
                <p className="mb-3 mt-0">暂无平台</p>
                <button
                  className="cursor-pointer rounded-[4px] border bg-transparent px-4 py-2 text-[13px] transition-all duration-200 hover:bg-[#e6f7ff]"
                  style={{ borderColor: "#1890ff", color: "#1890ff" }}
                  onClick={openOptionsPage}>
                  前往后台页面添加平台
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <select
                  className="w-full appearance-none rounded-[6px] border bg-white bg-no-repeat px-3 py-[10px] pr-8 text-[14px] outline-none transition-colors duration-200 hover:border-[#40a9ff] focus:border-[#1890ff] disabled:cursor-not-allowed"
                  value={selectedPlatform}
                  onChange={(e) => handleSelectChange(e.target.value)}
                  disabled={!detectionEnabled}
                  style={{
                    borderColor: "#d9d9d9",
                    backgroundColor: "#fff",
                    backgroundImage:
                      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%238c8c8c' d='M6 8L1 3h10z'/%3E%3C/svg%3E\")",
                    backgroundPosition: "right 12px center"
                  }}>
                  <option value="">-- 请选择平台 --</option>
                  {platforms.map((platform) => (
                    <option key={platform.id} value={platform.id}>
                      {platform.id.startsWith("cloud-") ? "☁️ " : ""}
                      {platform.name} ({platform.words.length} 个词)
                    </option>
                  ))}
                </select>
                {selectedPlatform && detectionEnabled && (
                  <div
                    className="flex items-center rounded-[4px] border px-3 py-2"
                    style={{
                      backgroundColor: "#e6f7ff",
                      borderColor: "#91d5ff"
                    }}>
                    <span
                      className="text-[13px] font-500"
                      style={{ color: "#1890ff" }}>
                      当前平台共 {wordCount} 个敏感词
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div
        className="border-t bg-white px-4 py-3"
        style={{ backgroundColor: "#fff", borderColor: "#e8e8e8" }}>
        <p className="m-0 text-center text-[12px]" style={{ color: "#8c8c8c" }}>
          {detectionEnabled
            ? settings.autoSwitchByDomain
              ? "当前按页面域名自动匹配平台，配置切换会立即同步到当前页面"
              : "选择平台后，插件会自动检测页面中的敏感词并高亮显示"
            : "检测已暂停，开启后将继续检测"}
        </p>
      </div>
    </div>
  )
}

interface ToggleSwitchProps {
  checked: boolean
  onChange: () => void
}

function ToggleSwitch({ checked, onChange }: ToggleSwitchProps) {
  return (
    <label className="relative inline-block h-[16px] w-[30px]">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-0 w-0 opacity-0"
      />
      <span
        className={`absolute inset-0 cursor-pointer rounded-[16px] transition-all duration-300 after:absolute after:bottom-[2px] after:left-[2px] after:h-[12px] after:w-[12px] after:rounded-full after:bg-white after:shadow-[0_1px_2px_rgba(0,0,0,0.18)] after:transition-transform after:duration-300 after:content-[''] ${
          checked ? "after:translate-x-[14px]" : ""
        }`}
        style={{ backgroundColor: checked ? "#1890ff" : "#d9d9d9" }}></span>
    </label>
  )
}

interface ConfigSwitchRowProps {
  title: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void | Promise<void>
}

function ConfigSwitchRow({
  title,
  description,
  checked,
  onChange
}: ConfigSwitchRowProps) {
  return (
    <div
      className="flex items-center justify-between rounded-[6px] border px-2 py-[5px]"
      style={{
        borderColor: "#f5f5f5",
        backgroundColor: "#ffffff",
        gap: "10px",
        minHeight: "34px"
      }}>
      <div className="min-w-0 flex flex-1 items-center gap-2">
        <div className="text-[12px] font-500" style={{ color: "#595959" }}>
          {title}
        </div>
        <HelpTip content={description} />
      </div>
      <ToggleSwitch
        checked={checked}
        onChange={() => void onChange(!checked)}
      />
    </div>
  )
}

interface HelpTipProps {
  content: string
}

function HelpTip({ content }: HelpTipProps) {
  return (
    <span className="group relative flex shrink-0 items-center">
      <span
        aria-label={content}
        className="flex h-[14px] w-[14px] items-center justify-center rounded-full text-[10px] font-600"
        style={{
          border: "1px solid #e5e5e5",
          color: "#8c8c8c",
          backgroundColor: "#fafafa",
          cursor: "help",
          lineHeight: 1
        }}>
        ?
      </span>
      <span
        className="pointer-events-none absolute bottom-[18px] left-1/2 z-10 hidden w-[168px] -translate-x-1/2 rounded-[6px] px-2 py-[6px] text-[11px] leading-[1.4] text-white shadow-[0_6px_18px_rgba(0,0,0,0.18)] group-hover:block"
        style={{ backgroundColor: "rgba(38, 38, 38, 0.92)" }}>
        {content}
      </span>
    </span>
  )
}
