import { PAGE_ALERT_DEBOUNCE_MS, STORAGE_KEYS } from "~constants"
import { sendPageSensitiveAlert } from "~services/page-alert"
import { wordStorage } from "~storage/word-storage"
import type { Platform } from "~types"
import { debounce, getTextNodesInElement } from "~utils/dom-utils"
import { DomainMatcher } from "~utils/domain-matcher"
import { WordMatcher } from "~utils/word-matcher"

import { Highlighter } from "./highlighter"

let wordMatcher: WordMatcher | null = null
let highlighter: Highlighter | null = null
let isEnabled = false
let currentMatchingPlatform: Platform | null = null
let isInitializing = false // 防止循环的锁
const lastPageAlertAt = new Map<string, number>()

function dispatchNavigationState(detail: {
  word: string | null
  index: number
  total: number
}) {
  window.dispatchEvent(
    new CustomEvent("SENSITIVE_WORD_NAVIGATION_CHANGED", { detail })
  )
}

function handleNavigateToSensitiveWord(event: Event): void {
  const customEvent = event as CustomEvent<{ direction?: "prev" | "next" }>
  const direction = customEvent.detail?.direction

  if (!direction || !highlighter) {
    return
  }

  const navigationState = highlighter.navigateHighlights(direction)
  if (navigationState) {
    dispatchNavigationState(navigationState)
  }
}

function handleClearSensitiveWordNavigation(): void {
  if (!highlighter) {
    return
  }

  dispatchNavigationState(highlighter.resetNavigation())
}

window.addEventListener(
  "NAVIGATE_TO_SENSITIVE_WORD",
  handleNavigateToSensitiveWord
)
window.addEventListener(
  "CLEAR_SENSITIVE_WORD_NAVIGATION",
  handleClearSensitiveWordNavigation
)

/**
 * 通知 background 根据当前域名更新平台
 * 仅在初始化时调用一次，避免循环
 */
async function notifyBackgroundUpdatePlatform() {
  const currentDomain = DomainMatcher.getCurrentDomain()
  if (currentDomain) {
    console.log("[敏感词检测器] 通知 background 更新平台:", currentDomain)
    try {
      const response = await chrome.runtime.sendMessage({
        type: "UPDATE_PLATFORM_BY_DOMAIN",
        domain: currentDomain
      })
      console.log("[敏感词检测器] background 响应:", response)
      return response
    } catch (e) {
      console.log("[敏感词检测器] 通知 background 失败:", e)
    }
  }
  return null
}

async function initializeDetection(skipBackgroundUpdate = false) {
  // 防止循环调用
  if (isInitializing) {
    console.log("[敏感词检测器] 正在初始化中，跳过")
    return
  }

  isInitializing = true

  try {
    const [detectionEnabled, caseSensitive, autoSwitchByDomain] =
      await Promise.all([
        wordStorage.isDetectionEnabled(),
        wordStorage.isCaseSensitive(),
        wordStorage.isAutoSwitchByDomainEnabled()
      ])

    if (!detectionEnabled) {
      isEnabled = false
      currentMatchingPlatform = null
      lastPageAlertAt.delete(window.location.href)
      return
    }

    // 获取当前页面域名
    const currentDomain = DomainMatcher.getCurrentDomain()
    console.log("[敏感词检测器] 当前域名:", currentDomain)

    // 仅在首次初始化时通知 background 更新平台
    // 避免循环：background 广播 -> content script 接收 -> 初始化 -> 通知 background -> ...
    if (autoSwitchByDomain && !skipBackgroundUpdate) {
      await notifyBackgroundUpdatePlatform()
    }

    currentMatchingPlatform =
      await wordStorage.resolveActivePlatform(currentDomain)

    console.log(
      "[敏感词检测器] 当前匹配平台:",
      currentMatchingPlatform?.name || "无"
    )

    // 发送当前平台变化事件
    window.dispatchEvent(
      new CustomEvent("CURRENT_PLATFORM_CHANGED", {
        detail: { platform: currentMatchingPlatform }
      })
    )

    // 如果没有匹配到平台，不进行检测
    if (!currentMatchingPlatform) {
      console.log("[敏感词检测器] 未匹配到平台，跳过检测")
      isEnabled = false
      lastPageAlertAt.delete(window.location.href)
      if (highlighter) {
        highlighter.clearHighlights()
        dispatchNavigationState(highlighter.resetNavigation())
      }
      return
    }

    const words = currentMatchingPlatform.words
      .filter((word) => word.enabled !== false)
      .map((word) => ({
        word: word.word,
        severity: word.severity,
        platformId: currentMatchingPlatform?.id || "",
        platformName: currentMatchingPlatform?.name || ""
      }))
    console.log("[敏感词检测器] 当前平台敏感词数量:", words.length)

    wordMatcher = new WordMatcher(words, { caseSensitive })
    highlighter = new Highlighter()
    isEnabled = words.length > 0

    if (isEnabled) {
      scanAndHighlight()
    }
  } catch (error) {
    console.error("[敏感词检测器] 初始化失败:", error)
  } finally {
    isInitializing = false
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
  dispatchNavigationState(highlighter.resetNavigation())
  void maybeSendPageAlert(stats)

  window.dispatchEvent(
    new CustomEvent("SENSITIVE_WORDS_DETECTED", { detail: stats })
  )
}

async function maybeSendPageAlert(stats: {
  results: Array<{ word: string; severity: "high" | "normal" }>
}) {
  if (!currentMatchingPlatform) {
    return
  }

  const highRiskWords = Array.from(
    new Set(
      stats.results
        .filter((result) => result.severity === "high")
        .map((result) => result.word)
    )
  )

  if (highRiskWords.length === 0) {
    return
  }

  const pageUrl = window.location.href
  const lastSentAt = lastPageAlertAt.get(pageUrl) || 0
  const now = Date.now()

  if (now - lastSentAt < PAGE_ALERT_DEBOUNCE_MS) {
    return
  }

  lastPageAlertAt.set(pageUrl, now)

  try {
    const result = await sendPageSensitiveAlert({
      platformName: currentMatchingPlatform.name,
      pageUrl,
      sensitiveWords: highRiskWords
    })

    if (!result.success) {
      lastPageAlertAt.delete(pageUrl)
    }
  } catch (error) {
    lastPageAlertAt.delete(pageUrl)
    console.error("[敏感词检测器] 页面告警发送失败:", error)
  }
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

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") {
    return
  }

  if (
    changes[STORAGE_KEYS.DETECTION_ENABLED] ||
    changes[STORAGE_KEYS.CASE_SENSITIVE] ||
    changes[STORAGE_KEYS.AUTO_SWITCH_BY_DOMAIN] ||
    changes[STORAGE_KEYS.CURRENT_PLATFORM]
  ) {
    if (highlighter) {
      highlighter.clearHighlights()
    }

    void initializeDetection(true)
  }
})

chrome.runtime.onMessage.addListener((message) => {
  const msg = message as {
    type: string
    enabled?: boolean
    caseSensitive?: boolean
    url?: string
    platformId?: string
    platformName?: string
  }

  console.log("[内容脚本] 收到消息:", msg.type, msg)

  if (msg.type === "REFRESH_WORDS") {
    console.log("[内容脚本] 处理刷新消息")
    if (highlighter) {
      highlighter.clearHighlights()
    }
    // REFRESH_WORDS 时跳过 background 更新，直接获取当前平台
    initializeDetection(true)
  } else if (msg.type === "PLATFORM_CHANGED") {
    console.log("[内容脚本] 平台变化:", msg.platformName)
    // 平台变化时重新初始化检测，跳过 background 更新（因为 background 已经更新过了）
    if (highlighter) {
      highlighter.clearHighlights()
    }
    // 直接更新当前平台，不通知 background
    if (msg.platformId && msg.platformName) {
      // 创建一个临时平台对象
      currentMatchingPlatform = {
        id: msg.platformId,
        name: msg.platformName,
        words: [],
        enabled: true
      } as Platform
      // 发送平台变化事件
      window.dispatchEvent(
        new CustomEvent("CURRENT_PLATFORM_CHANGED", {
          detail: { platform: currentMatchingPlatform }
        })
      )
      // 重新初始化检测（跳过 background 更新）
      initializeDetection(true)
    }
  } else if (msg.type === "PLATFORM_CLEARED") {
    console.log("[内容脚本] 平台清除")
    // 平台清除时停止检测
    isEnabled = false
    currentMatchingPlatform = null
    lastPageAlertAt.delete(window.location.href)
    if (highlighter) {
      highlighter.clearHighlights()
    }
    window.dispatchEvent(
      new CustomEvent("CURRENT_PLATFORM_CHANGED", {
        detail: { platform: null }
      })
    )
    window.dispatchEvent(new CustomEvent("HIDE_SENSITIVE_PANEL"))
  } else if (msg.type === "CLEAR_HIGHLIGHTS") {
    if (highlighter) {
      highlighter.clearHighlights()
      dispatchNavigationState(highlighter.resetNavigation())
    }
    window.dispatchEvent(new CustomEvent("HIDE_SENSITIVE_PANEL"))
  } else if (msg.type === "TOGGLE_DETECTION") {
    if (msg.enabled) {
      isEnabled = true
      initializeDetection()
      observer.observe(document.body, {
        childList: true,
        subtree: true
      })
    } else {
      isEnabled = false
      lastPageAlertAt.delete(window.location.href)
      if (highlighter) {
        highlighter.clearHighlights()
        dispatchNavigationState(highlighter.resetNavigation())
      }
      observer.disconnect()
      window.dispatchEvent(new CustomEvent("HIDE_SENSITIVE_PANEL"))
    }
  } else if (msg.type === "CASE_SENSITIVE_CHANGED") {
    if (highlighter) {
      highlighter.clearHighlights()
    }
    initializeDetection(true)
  }
})

export function startDetection() {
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
}
