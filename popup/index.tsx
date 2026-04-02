import "../styles/uno.css"

import { useEffect, useState } from "react"

import { wordStorage } from "~storage/word-storage"
import type { Platform } from "~types"

export default function Popup() {
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [selectedPlatform, setSelectedPlatform] = useState<string>("")
  const [detectionEnabled, setDetectionEnabled] = useState<boolean>(true)
  const [caseSensitive, setCaseSensitive] = useState<boolean>(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()

    // 监听窗口获得焦点事件，当用户打开popup时重新加载数据
    const handleFocus = () => {
      loadData()
    }

    window.addEventListener("focus", handleFocus)

    // 监听来自 background 的平台变化消息
    const messageListener = (message: any) => {
      if (message.type === "PLATFORM_CHANGED") {
        console.log("[Popup] 收到平台变化消息:", message)
        setSelectedPlatform(message.platformId)
      } else if (message.type === "PLATFORM_CLEARED") {
        console.log("[Popup] 收到平台清除消息")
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
    const [data, enabled, nextCaseSensitive] = await Promise.all([
      wordStorage.getPlatforms(),
      wordStorage.isDetectionEnabled(),
      wordStorage.isCaseSensitive()
    ])
    setPlatforms(data)
    setDetectionEnabled(enabled)
    setCaseSensitive(nextCaseSensitive)

    // 从 background 获取当前平台
    try {
      const response = await chrome.runtime.sendMessage({
        type: "GET_CURRENT_PLATFORM"
      })
      console.log("[Popup] 当前平台:", response)
      if (response?.platformId) {
        setSelectedPlatform(response.platformId)
      }
    } catch (e) {
      console.log("[Popup] 获取当前平台失败:", e)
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

  const handleToggleCaseSensitive = async () => {
    const nextCaseSensitive = !caseSensitive
    await wordStorage.setCaseSensitive(nextCaseSensitive)
    setCaseSensitive(nextCaseSensitive)

    const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tabs[0]?.id) {
      chrome.tabs.sendMessage(tabs[0].id, {
        type: "CASE_SENSITIVE_CHANGED",
        caseSensitive: nextCaseSensitive
      })
    }
  }

  const handleSelectChange = async (platformId: string) => {
    console.log("[Popup] 手动切换平台:", platformId)

    // 通过 background 设置当前平台
    try {
      const response = await chrome.runtime.sendMessage({
        type: "SET_CURRENT_PLATFORM",
        platformId
      })
      console.log("[Popup] 设置平台结果:", response)

      if (response?.success) {
        setSelectedPlatform(platformId)

        // 启用选中的平台，禁用其他平台
        for (const p of platforms) {
          const shouldBeEnabled = p.id === platformId
          if (p.enabled !== shouldBeEnabled) {
            await wordStorage.togglePlatform(p.id)
          }
        }

        // 重新加载平台数据
        const data = await wordStorage.getPlatforms()
        setPlatforms(data)

        // 通知 content script 更新
        const tabs = await chrome.tabs.query({
          active: true,
          currentWindow: true
        })
        if (tabs[0]?.id) {
          if (platformId) {
            chrome.tabs.sendMessage(tabs[0].id, { type: "REFRESH_WORDS" })
          } else {
            chrome.tabs.sendMessage(tabs[0].id, { type: "CLEAR_HIGHLIGHTS" })
          }
        }
      }
    } catch (e) {
      console.error("[Popup] 设置平台失败:", e)
    }
  }

  const openOptionsPage = () => {
    chrome.runtime.openOptionsPage()
  }

  const currentPlatform = platforms.find((p) => p.id === selectedPlatform)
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
        {/* 检测开关 */}
        <div
          className="mb-5 flex items-center justify-between rounded-[8px] border p-3"
          style={{ backgroundColor: "#fff", borderColor: "#e8e8e8" }}>
          <span className="text-[14px] font-500" style={{ color: "#262626" }}>
            启用检测
          </span>
          <label className="relative inline-block h-[24px] w-[44px]">
            <input
              type="checkbox"
              checked={detectionEnabled}
              onChange={handleToggleDetection}
              className="h-0 w-0 opacity-0"
            />
            <span
              className={`absolute inset-0 cursor-pointer rounded-[24px] transition-all duration-300 after:absolute after:bottom-[3px] after:left-[3px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-white after:shadow-[0_1px_3px_rgba(0,0,0,0.2)] after:transition-transform after:duration-300 after:content-[''] ${
                detectionEnabled ? "after:translate-x-[20px]" : ""
              }`}
              style={{
                backgroundColor: detectionEnabled ? "#1890ff" : "#d9d9d9"
              }}></span>
          </label>
        </div>

        <div
          className="mb-5 flex items-center justify-between rounded-[8px] border p-3"
          style={{ backgroundColor: "#fff", borderColor: "#e8e8e8" }}>
          <div className="flex flex-col gap-1">
            <span
              className="text-[14px] font-500"
              style={{ color: "#262626" }}>
              大小写敏感
            </span>
            <span className="text-[12px]" style={{ color: "#8c8c8c" }}>
              开启后仅匹配大小写完全一致的敏感词
            </span>
          </div>
          <label className="relative inline-block h-[24px] w-[44px]">
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={handleToggleCaseSensitive}
              className="h-0 w-0 opacity-0"
            />
            <span
              className={`absolute inset-0 cursor-pointer rounded-[24px] transition-all duration-300 after:absolute after:bottom-[3px] after:left-[3px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-white after:shadow-[0_1px_3px_rgba(0,0,0,0.2)] after:transition-transform after:duration-300 after:content-[''] ${
                caseSensitive ? "after:translate-x-[20px]" : ""
              }`}
              style={{
                backgroundColor: caseSensitive ? "#1890ff" : "#d9d9d9"
              }}></span>
          </label>
        </div>

        {/* 平台选择 */}
        <div
          className={`transition-opacity duration-300 ${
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
      </div>

      <div
        className="border-t bg-white px-4 py-3"
        style={{ backgroundColor: "#fff", borderColor: "#e8e8e8" }}>
        <p className="m-0 text-center text-[12px]" style={{ color: "#8c8c8c" }}>
          {detectionEnabled
            ? "选择平台后，插件会自动检测页面中的敏感词并高亮显示"
            : "检测已暂停，开启后将继续检测"}
        </p>
      </div>
    </div>
  )
}
