import { STORAGE_KEYS } from "~constants"
import { wordStorage } from "~storage/word-storage"
import type { Platform } from "~types"
import { DomainMatcher } from "~utils/domain-matcher"

// 当前匹配的平台信息
let currentMatchingPlatform: Platform | null = null

// ==================== 平台状态管理 ====================

/**
 * 获取当前选择的平台ID
 */
async function getCurrentPlatformId(): Promise<string | null> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.CURRENT_PLATFORM)
  return result[STORAGE_KEYS.CURRENT_PLATFORM] || null
}

/**
 * 设置当前选择的平台ID
 */
async function setCurrentPlatformId(platformId: string | null): Promise<void> {
  if (platformId) {
    await chrome.storage.local.set({
      [STORAGE_KEYS.CURRENT_PLATFORM]: platformId
    })
  } else {
    await chrome.storage.local.remove(STORAGE_KEYS.CURRENT_PLATFORM)
  }
}

/**
 * 根据域名查找匹配的平台
 * 优先返回配置了域名的平台
 */
async function findPlatformByDomain(domain: string): Promise<Platform | null> {
  const platforms = await wordStorage.getPlatforms()
  const matchingPlatforms = DomainMatcher.findMatchingPlatforms(
    platforms,
    domain
  )

  // 只取第一个匹配的平台（一个域名只匹配一个平台）
  return matchingPlatforms[0] || null
}

/**
 * 更新当前平台状态
 * 根据域名自动匹配平台，并通知所有相关组件
 */
async function updateCurrentPlatformByDomain(domain: string): Promise<void> {
  console.log("[Background] 根据域名更新平台:", domain)

  const platform = await findPlatformByDomain(domain)
  const previousPlatformId = await getCurrentPlatformId()

  if (platform) {
    // 找到匹配的平台
    if (previousPlatformId !== platform.id) {
      // 平台发生变化
      console.log(
        "[Background] 平台切换:",
        previousPlatformId,
        "->",
        platform.id
      )
      await setCurrentPlatformId(platform.id)
      currentMatchingPlatform = platform

      // 广播平台变化消息
      await broadcastPlatformChange(platform, domain)
    } else {
      console.log("[Background] 平台未变化:", platform.id)
      currentMatchingPlatform = platform
    }
  } else {
    // 没有匹配的平台
    if (previousPlatformId !== null) {
      console.log("[Background] 清除当前平台，无匹配域名")
      await setCurrentPlatformId(null)
      currentMatchingPlatform = null

      // 广播平台清除消息
      await broadcastPlatformClear(domain)
    }
  }
}

/**
 * 广播平台变化消息给所有标签页和popup
 */
async function broadcastPlatformChange(
  platform: Platform,
  domain: string
): Promise<void> {
  const message = {
    type: "PLATFORM_CHANGED",
    platformId: platform.id,
    platformName: platform.name,
    domain
  }

  console.log("[Background] 广播平台变化:", message)

  // 发送给所有标签页的 content script
  const tabs = await chrome.tabs.query({})
  for (const tab of tabs) {
    if (tab.id) {
      try {
        await chrome.tabs.sendMessage(tab.id, message)
      } catch (e) {
        // 忽略错误，页面可能没有 content script
      }
    }
  }
}

/**
 * 广播平台清除消息
 */
async function broadcastPlatformClear(domain: string): Promise<void> {
  const message = {
    type: "PLATFORM_CLEARED",
    domain
  }

  console.log("[Background] 广播平台清除:", message)

  // 发送给所有标签页的 content script
  const tabs = await chrome.tabs.query({})
  for (const tab of tabs) {
    if (tab.id) {
      try {
        await chrome.tabs.sendMessage(tab.id, message)
      } catch (e) {
        // 忽略错误
      }
    }
  }
}

/**
 * 广播平台变化给特定标签页
 */
async function notifyTabPlatformChange(tabId: number): Promise<void> {
  try {
    const platform = currentMatchingPlatform
    if (platform) {
      await chrome.tabs.sendMessage(tabId, {
        type: "PLATFORM_CHANGED",
        platformId: platform.id,
        platformName: platform.name
      })
    } else {
      await chrome.tabs.sendMessage(tabId, {
        type: "PLATFORM_CLEARED"
      })
    }
  } catch (e) {
    // 忽略错误
  }
}

// ==================== 事件监听 ====================

// 插件安装或更新时自动同步云端词库
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "install") {
    console.log("敏感词检测器已安装")

    const library = await wordStorage.getLibrary()
    if (library.platforms.length === 0) {
      await wordStorage.resetToDefault()
    }

    // 首次安装时同步云端词库
    console.log("首次安装，开始同步云端词库...")
    const result = await wordStorage.syncCloudWords()
    if (result.success) {
      console.log("云端词库同步成功:", result.message)
    } else {
      console.error("云端词库同步失败:", result.message)
    }
  }

  if (details.reason === "update") {
    console.log("敏感词检测器已更新")

    // 更新时也同步云端词库
    console.log("插件更新，开始同步云端词库...")
    const result = await wordStorage.syncCloudWords()
    if (result.success) {
      console.log("云端词库同步成功:", result.message)
    } else {
      console.error("云端词库同步失败:", result.message)
    }
  }
})

// 标签页更新时通知 content script
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url) {
    // 页面加载完成，根据URL更新平台
    const domain = DomainMatcher.extractDomain(tab.url)
    if (domain) {
      updateCurrentPlatformByDomain(domain).then(() => {
        // 通知 content script 刷新
        chrome.tabs
          .sendMessage(tabId, {
            type: "REFRESH_WORDS",
            platformId: currentMatchingPlatform?.id,
            platformName: currentMatchingPlatform?.name
          })
          .catch(() => {
            // 忽略错误
          })
      })
    }
  }
})

// 监听标签页切换
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  console.log("[Background] 标签页切换事件:", activeInfo)
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId)
    console.log("[Background] 切换到标签页:", tab.url)

    if (tab.url) {
      const domain = DomainMatcher.extractDomain(tab.url)
      if (domain) {
        // 根据新标签页的域名更新平台
        await updateCurrentPlatformByDomain(domain)
      }
    }

    // 延迟发送消息，确保 content script 已加载
    setTimeout(async () => {
      try {
        await notifyTabPlatformChange(activeInfo.tabId)
      } catch (error) {
        console.log("[Background] 通知标签页失败:", error)
      }
    }, 100)
  } catch (error) {
    console.log("[Background] 获取标签页失败:", error)
  }
})

// 处理消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const msg = message as { type: string }

  // 处理获取当前平台请求
  if (msg.type === "GET_CURRENT_PLATFORM") {
    ;(async () => {
      const platformId = await getCurrentPlatformId()
      const platforms = await wordStorage.getPlatforms()
      const platform = platforms.find((p) => p.id === platformId)

      sendResponse({
        platformId,
        platformName: platform?.name || null,
        platform: platform || null
      })
    })()
    return true // 保持消息通道开放
  }

  // 处理手动设置平台请求（用户手动切换）
  if (msg.type === "SET_CURRENT_PLATFORM") {
    ;(async () => {
      const { platformId } = message as { platformId: string }
      console.log("[Background] 手动设置平台:", platformId)

      const platforms = await wordStorage.getPlatforms()
      const platform = platforms.find((p) => p.id === platformId)

      if (platform) {
        await setCurrentPlatformId(platformId)
        currentMatchingPlatform = platform

        // 广播平台变化
        await broadcastPlatformChange(platform, "manual")

        sendResponse({ success: true, platform })
      } else {
        sendResponse({ success: false, error: "平台不存在" })
      }
    })()
    return true
  }

  // 处理根据域名更新平台请求
  if (msg.type === "UPDATE_PLATFORM_BY_DOMAIN") {
    ;(async () => {
      const { domain } = message as { domain: string }
      console.log("[Background] 根据域名更新平台:", domain)

      await updateCurrentPlatformByDomain(domain)

      sendResponse({
        success: true,
        platformId: currentMatchingPlatform?.id || null,
        platformName: currentMatchingPlatform?.name || null
      })
    })()
    return true
  }

  // 处理更新统计信息
  if (msg.type === "UPDATE_STATS") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, message).catch(() => {
          // 忽略错误
        })
      }
    })
  }

  // 处理手动同步云端词库请求
  if (msg.type === "MANUAL_SYNC_CLOUD") {
    wordStorage
      .syncCloudWords()
      .then((result) => {
        sendResponse(result)
      })
      .catch((error) => {
        sendResponse({
          success: false,
          added: 0,
          deleted: 0,
          message: error instanceof Error ? error.message : "同步失败"
        })
      })
    return true
  }

  return true
})
