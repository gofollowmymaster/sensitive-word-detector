import type { PlasmoCSConfig, PlasmoGetShadowHostId } from "plasmo"
import { useCallback, useEffect, useRef, useState } from "react"

import {
  DEFAULT_HIGHLIGHT_COLOR,
  HIGHLIGHT_CLASS_NAME,
  PANEL_DEFAULT_POSITION,
  STORAGE_KEYS
} from "~constants"
import { wordStorage } from "~storage/word-storage"
import type { DetectionResult, DetectionStats } from "~types"
import { debounce, getTextNodesInElement } from "~utils/dom-utils"
import { WordMatcher } from "~utils/word-matcher"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"]
}

export const getShadowHostId: PlasmoGetShadowHostId = () =>
  "sensitive-word-panel"

// 高亮类
class Highlighter {
  private color: string
  private className: string

  constructor(
    color: string = DEFAULT_HIGHLIGHT_COLOR,
    className: string = HIGHLIGHT_CLASS_NAME
  ) {
    this.color = color
    this.className = className
  }

  highlightTextNode(textNode: Text, pattern: RegExp): number {
    if (!textNode.parentElement) {
      return 0
    }

    const text = textNode.textContent || ""
    const matches: Array<{ start: number; end: number; text: string }> = []

    let match
    const tempPattern = new RegExp(pattern.source, pattern.flags)

    while ((match = tempPattern.exec(text)) !== null) {
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        text: match[0]
      })

      if (match.index === tempPattern.lastIndex) {
        tempPattern.lastIndex++
      }
    }

    if (matches.length === 0) {
      return 0
    }

    const parent = textNode.parentElement
    const fragments: Array<string | Node> = []
    let lastIndex = 0

    for (const m of matches) {
      if (m.start > lastIndex) {
        fragments.push(text.slice(lastIndex, m.start))
      }
      fragments.push(this.createHighlightElement(m.text))
      lastIndex = m.end
    }

    if (lastIndex < text.length) {
      fragments.push(text.slice(lastIndex))
    }

    const fragment = document.createDocumentFragment()
    for (const f of fragments) {
      fragment.appendChild(
        typeof f === "string" ? document.createTextNode(f) : f
      )
    }

    parent.insertBefore(fragment, textNode)
    parent.removeChild(textNode)

    return matches.length
  }

  private createHighlightElement(text: string): HTMLElement {
    const mark = document.createElement("mark")
    mark.textContent = text
    mark.className = this.className
    mark.style.backgroundColor = this.color
    mark.style.color = "#fff"
    mark.style.padding = "1px 2px"
    mark.style.borderRadius = "2px"
    mark.style.fontWeight = "bold"
    mark.setAttribute("data-sensitive-highlight", "true")
    return mark
  }

  clearHighlights(container: Element = document.body): void {
    const highlights = container.querySelectorAll(
      `[data-sensitive-highlight="true"]`
    )
    highlights.forEach((highlight) => {
      const parent = highlight.parentElement
      if (parent) {
        parent.replaceChild(
          document.createTextNode(highlight.textContent || ""),
          highlight
        )
        parent.normalize()
      }
    })
  }
}

// 检测和高亮逻辑
let wordMatcher: WordMatcher | null = null
let highlighter: Highlighter | null = null
let isEnabled = false

async function initializeDetection() {
  try {
    // 先检查检测开关状态
    const detectionEnabled = await wordStorage.isDetectionEnabled()
    if (!detectionEnabled) {
      isEnabled = false
      return
    }

    const words = await wordStorage.getAllWordsFromEnabledPlatforms()
    wordMatcher = new WordMatcher(words)
    highlighter = new Highlighter()
    isEnabled = words.length > 0

    if (isEnabled) {
      scanAndHighlight()
    }
  } catch (error) {
    console.error("[敏感词检测器] 初始化失败:", error)
  }
}

function scanAndHighlight() {
  if (!wordMatcher || !highlighter || !wordMatcher.hasWords()) {
    return
  }

  const pattern = wordMatcher.getHighlightPattern()
  if (!pattern) {
    return
  }

  const textNodes = getTextNodesInElement(document.body)

  for (const textNode of textNodes) {
    highlighter.highlightTextNode(textNode, pattern)
  }

  const pageText = document.body.innerText || ""
  const stats = wordMatcher.detect(pageText)

  // 触发自定义事件来更新浮窗
  window.dispatchEvent(
    new CustomEvent("SENSITIVE_WORDS_DETECTED", { detail: stats })
  )
}

const debouncedScan = debounce(() => {
  if (isEnabled) {
    scanAndHighlight()
  }
}, 500)

const observer = new MutationObserver((mutations) => {
  let shouldScan = false
  for (const mutation of mutations) {
    if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const element = node as Element
          if (!element.hasAttribute("data-sensitive-highlight")) {
            shouldScan = true
            break
          }
        }
      }
    }
    if (shouldScan) break
  }

  if (shouldScan) {
    debouncedScan()
  }
})

chrome.runtime.onMessage.addListener((message) => {
  const msg = message as { type: string; enabled?: boolean }

  if (msg.type === "REFRESH_WORDS") {
    if (highlighter) {
      highlighter.clearHighlights()
    }
    initializeDetection()
  } else if (msg.type === "CLEAR_HIGHLIGHTS") {
    if (highlighter) {
      highlighter.clearHighlights()
    }
    window.dispatchEvent(new CustomEvent("HIDE_SENSITIVE_PANEL"))
  } else if (msg.type === "TOGGLE_DETECTION") {
    if (msg.enabled) {
      // 启用检测
      isEnabled = true
      initializeDetection()
      observer.observe(document.body, {
        childList: true,
        subtree: true
      })
    } else {
      // 禁用检测
      isEnabled = false
      if (highlighter) {
        highlighter.clearHighlights()
      }
      observer.disconnect()
      window.dispatchEvent(new CustomEvent("HIDE_SENSITIVE_PANEL"))
    }
  }
})

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    initializeDetection()
    observer.observe(document.body, {
      childList: true,
      subtree: true
    })
  })
} else {
  initializeDetection()
  observer.observe(document.body, {
    childList: true,
    subtree: true
  })
}

// 浮窗组件
interface PanelPosition {
  right: string
  top: string
}

export default function FloatingPanel() {
  const [stats, setStats] = useState<DetectionStats>({
    totalCount: 0,
    results: []
  })
  const [collapsed, setCollapsed] = useState(false)
  const [position, setPosition] = useState<PanelPosition>(
    PANEL_DEFAULT_POSITION
  )
  const [visible, setVisible] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const dragStartRef = useRef<{
    x: number
    y: number
    right: number
    top: number
  } | null>(null)

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const result = await chrome.storage.local.get([
          STORAGE_KEYS.PANEL_POSITION,
          STORAGE_KEYS.PANEL_COLLAPSED
        ])
        if (result[STORAGE_KEYS.PANEL_POSITION]) {
          setPosition(result[STORAGE_KEYS.PANEL_POSITION])
        }
        if (result[STORAGE_KEYS.PANEL_COLLAPSED] !== undefined) {
          setCollapsed(result[STORAGE_KEYS.PANEL_COLLAPSED])
        }
      } catch (error) {
        console.error("[敏感词检测器] 加载设置失败:", error)
      }
    }
    loadSettings()

    const handleDetection = (event: Event) => {
      const customEvent = event as CustomEvent<DetectionStats>
      setStats(customEvent.detail)
      setVisible(true)
    }

    const handleHide = () => {
      setVisible(false)
    }

    window.addEventListener("SENSITIVE_WORDS_DETECTED", handleDetection)
    window.addEventListener("HIDE_SENSITIVE_PANEL", handleHide)

    return () => {
      window.removeEventListener("SENSITIVE_WORDS_DETECTED", handleDetection)
      window.removeEventListener("HIDE_SENSITIVE_PANEL", handleHide)
    }
  }, [])

  useEffect(() => {
    try {
      chrome.storage.local.set({ [STORAGE_KEYS.PANEL_COLLAPSED]: collapsed })
    } catch (error) {
      console.error("[敏感词检测器] 保存折叠状态失败:", error)
    }
  }, [collapsed])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    if (panelRef.current) {
      setIsDragging(true)
      const rect = panelRef.current.getBoundingClientRect()
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        right: window.innerWidth - rect.right,
        top: rect.top
      }
    }
  }, [])

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (isDragging && dragStartRef.current) {
        const deltaX = dragStartRef.current.x - e.clientX
        const deltaY = e.clientY - dragStartRef.current.y
        const newPosition = {
          right: `${Math.max(0, dragStartRef.current.right + deltaX)}px`,
          top: `${Math.max(0, dragStartRef.current.top + deltaY)}px`
        }
        setPosition(newPosition)
      }
    },
    [isDragging]
  )

  const handleMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false)
      try {
        chrome.storage.local.set({ [STORAGE_KEYS.PANEL_POSITION]: position })
      } catch (error) {
        console.error("[敏感词检测器] 保存位置失败:", error)
      }
    }
  }, [isDragging, position])

  useEffect(() => {
    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
      return () => {
        document.removeEventListener("mousemove", handleMouseMove)
        document.removeEventListener("mouseup", handleMouseUp)
      }
    }
  }, [isDragging, handleMouseMove, handleMouseUp])

  if (!visible) return null

  const groupedByPlatform = stats.results.reduce(
    (acc, result) => {
      if (!acc[result.platformName]) {
        acc[result.platformName] = []
      }
      acc[result.platformName].push(result)
      return acc
    },
    {} as Record<string, DetectionResult[]>
  )

  return (
    <div
      ref={panelRef}
      style={{
        position: "fixed",
        right: position.right,
        top: position.top,
        zIndex: 2147483647,
        backgroundColor: "#fff",
        borderRadius: "8px",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
        border: "1px solid #e8e8e8",
        minWidth: collapsed ? "120px" : "280px",
        maxWidth: "320px",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        fontSize: "14px",
        lineHeight: "1.5",
        userSelect: "none",
        cursor: isDragging ? "grabbing" : "default"
      }}>
      <div
        onMouseDown={handleMouseDown}
        style={{
          padding: "12px 16px",
          borderBottom: collapsed ? "none" : "1px solid #e8e8e8",
          backgroundColor: "#fafafa",
          borderRadius: "8px 8px 0 0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          cursor: isDragging ? "grabbing" : "grab"
        }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontWeight: 600, color: "#262626" }}>敏感词检测</span>
          <span
            style={{
              backgroundColor: stats.totalCount > 0 ? "#ff4d4f" : "#52c41a",
              color: "#fff",
              padding: "2px 8px",
              borderRadius: "10px",
              fontSize: "12px",
              fontWeight: 600
            }}>
            {stats.totalCount}
          </span>
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "4px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#8c8c8c"
          }}>
          {collapsed ? "▼" : "▲"}
        </button>
      </div>

      {!collapsed && (
        <div style={{ maxHeight: "400px", overflow: "auto" }}>
          {stats.totalCount === 0 ? (
            <div
              style={{
                padding: "24px 16px",
                textAlign: "center",
                color: "#8c8c8c"
              }}>
              未检测到敏感词
            </div>
          ) : (
            <div style={{ padding: "12px" }}>
              {Object.entries(groupedByPlatform).map(
                ([platformName, results]) => (
                  <div key={platformName} style={{ marginBottom: "12px" }}>
                    <div
                      style={{
                        fontWeight: 600,
                        color: "#595959",
                        marginBottom: "8px",
                        padding: "4px 8px",
                        backgroundColor: "#f5f5f5",
                        borderRadius: "4px",
                        fontSize: "13px"
                      }}>
                      {platformName}
                      <span
                        style={{
                          marginLeft: "8px",
                          color: "#8c8c8c",
                          fontWeight: "normal"
                        }}>
                        ({results.reduce((sum, r) => sum + r.count, 0)})
                      </span>
                    </div>
                    <div>
                      {results.map((result, index) => (
                        <div
                          key={index}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "6px 8px",
                            borderRadius: "4px",
                            backgroundColor:
                              index % 2 === 0 ? "#fafafa" : "transparent"
                          }}>
                          <span
                            style={{
                              color: "#262626",
                              wordBreak: "break-all",
                              flex: 1
                            }}>
                            {result.word}
                          </span>
                          <span
                            style={{
                              color: "#ff4d4f",
                              fontWeight: 600,
                              marginLeft: "8px",
                              fontSize: "13px",
                              minWidth: "24px",
                              textAlign: "right"
                            }}>
                            ×{result.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}

      {!collapsed && stats.totalCount > 0 && (
        <div
          style={{
            padding: "12px 16px",
            borderTop: "1px solid #e8e8e8",
            backgroundColor: "#fafafa",
            borderRadius: "0 0 8px 8px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}>
          <span style={{ color: "#8c8c8c", fontSize: "13px" }}>总计</span>
          <span style={{ color: "#ff4d4f", fontWeight: 600, fontSize: "16px" }}>
            {stats.totalCount} 个敏感词
          </span>
        </div>
      )}
    </div>
  )
}
