import { STORAGE_KEYS } from "~constants"
import { wordStorage } from "~storage/word-storage"
import type { Platform } from "~types"
import { DomainMatcher } from "~utils/domain-matcher"

let currentMatchingPlatform: Platform | null = null

async function getCurrentPlatformId(): Promise<string | null> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.CURRENT_PLATFORM)
  return result[STORAGE_KEYS.CURRENT_PLATFORM] || null
}

async function setCurrentPlatformId(platformId: string | null): Promise<void> {
  if (platformId) {
    await chrome.storage.local.set({
      [STORAGE_KEYS.CURRENT_PLATFORM]: platformId
    })
  } else {
    await chrome.storage.local.remove(STORAGE_KEYS.CURRENT_PLATFORM)
  }
}

async function findPlatformByDomain(domain: string): Promise<Platform | null> {
  const platforms = await wordStorage.getPlatforms()
  const matchingPlatforms = DomainMatcher.findMatchingPlatforms(platforms, domain)
  return matchingPlatforms[0] || null
}

async function updateCurrentPlatformByDomain(domain: string): Promise<void> {
  const platform = await findPlatformByDomain(domain)
  const previousPlatformId = await getCurrentPlatformId()

  if (platform) {
    if (previousPlatformId !== platform.id) {
      await setCurrentPlatformId(platform.id)
      currentMatchingPlatform = platform
      await broadcastPlatformChange(platform, domain)
    } else {
      currentMatchingPlatform = platform
    }
  } else {
    if (previousPlatformId !== null) {
      await setCurrentPlatformId(null)
      currentMatchingPlatform = null
      await broadcastPlatformClear(domain)
    }
  }
}

async function broadcastPlatformChange(platform: Platform, domain: string): Promise<void> {
  const message = { type: "PLATFORM_CHANGED", platformId: platform.id, platformName: platform.name, domain }
  const tabs = await chrome.tabs.query({})
  for (const tab of tabs) {
    if (tab.id) {
      try { await chrome.tabs.sendMessage(tab.id, message) } catch {}
    }
  }
}

async function broadcastPlatformClear(domain: string): Promise<void> {
  const message = { type: "PLATFORM_CLEARED", domain }
  const tabs = await chrome.tabs.query({})
  for (const tab of tabs) {
    if (tab.id) {
      try { await chrome.tabs.sendMessage(tab.id, message) } catch {}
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
    const library = await wordStorage.getLibrary()
    if (library.platforms.length === 0) {
      await wordStorage.resetToDefault()
    }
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
        chrome.tabs.sendMessage(tabId, {
          type: "REFRESH_WORDS",
          platformId: currentMatchingPlatform?.id,
          platformName: currentMatchingPlatform?.name
        }).catch(() => {})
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
      try { await notifyTabPlatformChange(activeInfo.tabId) } catch {}
    }, 100)
  } catch {}
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const msg = message as { type: string }

  if (msg.type === "GET_CURRENT_PLATFORM") {
    (async () => {
      const platformId = await getCurrentPlatformId()
      const platforms = await wordStorage.getPlatforms()
      const platform = platforms.find((p) => p.id === platformId)
      sendResponse({ platformId, platformName: platform?.name || null, platform: platform || null })
    })()
    return true
  }

  if (msg.type === "SET_CURRENT_PLATFORM") {
    (async () => {
      const { platformId } = message as { platformId: string }
      const platforms = await wordStorage.getPlatforms()
      const platform = platforms.find((p) => p.id === platformId)
      if (platform) {
        await setCurrentPlatformId(platformId)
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
    (async () => {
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
    wordStorage.syncCloudWords()
      .then((result) => sendResponse(result))
      .catch((error) => sendResponse({
        success: false, added: 0, deleted: 0,
        message: error instanceof Error ? error.message : "同步失败"
      }))
    return true
  }

  return true
})
