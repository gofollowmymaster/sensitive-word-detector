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

async function initializeDetection() {
  try {
    const detectionEnabled = await wordStorage.isDetectionEnabled()
    if (!detectionEnabled) {
      isEnabled = false
      return
    }

    // 获取当前页面域名
    const currentDomain = DomainMatcher.getCurrentDomain()
    console.log("[敏感词检测器] 当前域名:", currentDomain)

    // 获取匹配当前域名的平台（只取第一个）
    const platforms = await wordStorage.getEnabledPlatforms()
    console.log(
      "[敏感词检测器] 启用的平台:",
      platforms.map((p) => ({ id: p.id, name: p.name, domains: p.domains }))
    )

    const matchingPlatforms = DomainMatcher.findMatchingPlatforms(
      platforms,
      currentDomain
    )
    console.log(
      "[敏感词检测器] 匹配的平台:",
      matchingPlatforms.map((p) => p.name)
    )

    currentMatchingPlatform =
      matchingPlatforms.length > 0 ? matchingPlatforms[0] : null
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
      if (highlighter) {
        highlighter.clearHighlights()
      }
      return
    }

    // 获取匹配平台的敏感词
    const words = await wordStorage.getWordsForDomain(currentDomain)
    console.log("[敏感词检测器] 敏感词数量:", words.length)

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
  const msg = message as { type: string; enabled?: boolean; url?: string }

  console.log("[内容脚本] 收到消息:", msg.type, msg)

  if (msg.type === "REFRESH_WORDS" || msg.type === "TAB_ACTIVATED") {
    console.log("[内容脚本] 处理刷新/切换消息")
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
      isEnabled = true
      initializeDetection()
      observer.observe(document.body, {
        childList: true,
        subtree: true
      })
    } else {
      isEnabled = false
      if (highlighter) {
        highlighter.clearHighlights()
      }
      observer.disconnect()
      window.dispatchEvent(new CustomEvent("HIDE_SENSITIVE_PANEL"))
    }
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
