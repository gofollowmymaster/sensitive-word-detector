import { STORAGE_KEYS } from "~constants"
import { wordStorage } from "~storage/word-storage"
import type { Platform } from "~types"
import { DomainMatcher } from "~utils/domain-matcher"

let currentMatchingPlatform: Platform | null = null

async function syncCurrentPlatformCache(): Promise<Platform | null> {
  currentMatchingPlatform = await wordStorage.getCurrentPlatform()
  return currentMatchingPlatform
}

async function findPlatformByDomain(domain: string): Promise<Platform | null> {
  return wordStorage.findMatchingPlatformByDomain(domain)
}

async function updateCurrentPlatformByDomain(domain: string): Promise<void> {
  const autoSwitchByDomain = await wordStorage.isAutoSwitchByDomainEnabled()
  if (!autoSwitchByDomain) {
    await syncCurrentPlatformCache()
    return
  }

  const platform = await findPlatformByDomain(domain)
  const previousPlatformId = await wordStorage.getCurrentPlatformId()

  if (platform) {
    if (previousPlatformId !== platform.id) {
      await wordStorage.setCurrentPlatformId(platform.id)
      currentMatchingPlatform = platform
      await broadcastPlatformChange(platform, domain)
    } else {
      currentMatchingPlatform = platform
    }
  } else {
    if (previousPlatformId !== null) {
      await wordStorage.setCurrentPlatformId(null)
      currentMatchingPlatform = null
      await broadcastPlatformClear(domain)
    } else {
      currentMatchingPlatform = null
    }
  }
}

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
  const tabs = await chrome.tabs.query({})
  for (const tab of tabs) {
    if (tab.id) {
      try {
        await chrome.tabs.sendMessage(tab.id, message)
      } catch {}
    }
  }
}

async function broadcastPlatformClear(domain: string): Promise<void> {
  const message = { type: "PLATFORM_CLEARED", domain }
  const tabs = await chrome.tabs.query({})
  for (const tab of tabs) {
    if (tab.id) {
      try {
        await chrome.tabs.sendMessage(tab.id, message)
      } catch {}
    }
  }
}

async function notifyTabPlatformChange(tabId: number): Promise<void> {
  try {
    if (currentMatchingPlatform) {
      await chrome.tabs.sendMessage(tabId, {
        type: "PLATFORM_CHANGED",
        platformId: currentMatchingPlatform.id,
        platformName: currentMatchingPlatform.name
      })
    } else {
      await chrome.tabs.sendMessage(tabId, { type: "PLATFORM_CLEARED" })
    }
  } catch {}
}

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "install") {
    await wordStorage.setCurrentPlatformId(null)
    currentMatchingPlatform = null
    await wordStorage.resetToDefault()
    await wordStorage.syncCloudWords()
  }
  if (details.reason === "update") {
    await wordStorage.syncCloudWords()
  }
})

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url) {
    const domain = DomainMatcher.extractDomain(tab.url)
    if (domain) {
      updateCurrentPlatformByDomain(domain).then(() => {
        chrome.tabs
          .sendMessage(tabId, {
            type: "REFRESH_WORDS",
            platformId: currentMatchingPlatform?.id,
            platformName: currentMatchingPlatform?.name
          })
          .catch(() => {})
      })
    }
  }
})

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId)
    if (tab.url) {
      const domain = DomainMatcher.extractDomain(tab.url)
      if (domain) {
        await updateCurrentPlatformByDomain(domain)
      }
    }
    setTimeout(async () => {
      try {
        await notifyTabPlatformChange(activeInfo.tabId)
      } catch {}
    }, 100)
  } catch {}
})

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") {
    return
  }

  if (changes[STORAGE_KEYS.CURRENT_PLATFORM]) {
    void syncCurrentPlatformCache()
  }

  if (changes[STORAGE_KEYS.AUTO_SWITCH_BY_DOMAIN]) {
    void (async () => {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
      })

      if (!tab?.id) {
        return
      }

      const autoSwitchByDomain =
        changes[STORAGE_KEYS.AUTO_SWITCH_BY_DOMAIN].newValue ?? false

      if (autoSwitchByDomain && tab.url) {
        const domain = DomainMatcher.extractDomain(tab.url)
        if (domain) {
          await updateCurrentPlatformByDomain(domain)
        }
      } else {
        await syncCurrentPlatformCache()
      }

      await notifyTabPlatformChange(tab.id)
    })()
  }
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const msg = message as { type: string }

  if (msg.type === "GET_CURRENT_PLATFORM") {
    ;(async () => {
      const platform = await wordStorage.getCurrentPlatform()
      sendResponse({
        platformId: platform?.id || null,
        platformName: platform?.name || null,
        platform: platform || null
      })
    })()
    return true
  }

  if (msg.type === "SET_CURRENT_PLATFORM") {
    ;(async () => {
      const { platformId } = message as { platformId: string }
      if (!platformId) {
        await wordStorage.setCurrentPlatformId(null)
        currentMatchingPlatform = null
        await broadcastPlatformClear("manual")
        sendResponse({ success: true, platform: null })
        return
      }

      const platform = await wordStorage.getPlatformById(platformId)
      if (platform) {
        await wordStorage.setCurrentPlatformId(platformId)
        currentMatchingPlatform = platform
        await broadcastPlatformChange(platform, "manual")
        sendResponse({ success: true, platform })
      } else {
        sendResponse({ success: false, error: "平台不存在" })
      }
    })()
    return true
  }

  if (msg.type === "UPDATE_PLATFORM_BY_DOMAIN") {
    ;(async () => {
      const { domain } = message as { domain: string }
      await updateCurrentPlatformByDomain(domain)
      sendResponse({
        success: true,
        platformId: currentMatchingPlatform?.id || null,
        platformName: currentMatchingPlatform?.name || null
      })
    })()
    return true
  }

  if (msg.type === "UPDATE_STATS") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, message).catch(() => {})
      }
    })
  }

  if (msg.type === "MANUAL_SYNC_CLOUD") {
    wordStorage
      .syncCloudWords()
      .then((result) => sendResponse(result))
      .catch((error) =>
        sendResponse({
          success: false,
          added: 0,
          deleted: 0,
          message: error instanceof Error ? error.message : "同步失败"
        })
      )
    return true
  }

  return true
})
