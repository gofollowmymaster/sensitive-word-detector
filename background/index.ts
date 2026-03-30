import { wordStorage } from "~storage/word-storage"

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
    chrome.tabs.sendMessage(tabId, { type: "REFRESH_WORDS" }).catch(() => {
      // 忽略错误，可能是页面没有 content script
    })
  }
})

// 监听标签页切换
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId)

    // 延迟发送消息，确保 content script 已加载
    setTimeout(async () => {
      try {
        const updatedTab = await chrome.tabs.get(activeInfo.tabId)
        if (updatedTab.url) {
          console.log("[背景脚本] 标签页切换，发送消息到:", updatedTab.url)
          await chrome.tabs.sendMessage(activeInfo.tabId, {
            type: "TAB_ACTIVATED",
            url: updatedTab.url
          })
          console.log("[背景脚本] 消息发送成功")
        }
      } catch (error) {
        console.log("[背景脚本] 发送消息失败:", error)
      }
    }, 100) // 延迟 100ms
  } catch {
    // 忽略错误
  }
})

// 处理消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const msg = message as { type: string }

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
    wordStorage.syncCloudWords().then(result => {
      sendResponse(result)
    }).catch(error => {
      sendResponse({
        success: false,
        added: 0,
        deleted: 0,
        message: error instanceof Error ? error.message : '同步失败'
      })
    })
    return true // 保持消息通道开放，等待异步响应
  }

  return true
})
