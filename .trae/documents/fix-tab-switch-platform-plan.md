# 修复切换浏览器标签页时平台状态不切换的问题

## 问题分析

当前实现中，切换标签页时平台状态没有正确切换，可能的原因：

1. **消息发送时机问题**：`chrome.tabs.onActivated` 触发时，目标页签的 content script 可能还没有完全激活
2. **URL 获取问题**：某些情况下 `tab.url` 可能为空或不可用
3. **消息接收问题**：content script 可能没有正确接收或处理 `TAB_ACTIVATED` 消息

## 解决方案

### 方案 1: 延迟发送消息
在 `onActivated` 触发后，延迟一段时间再发送消息，确保 content script 已经准备好。

### 方案 2: 使用更可靠的事件监听
结合 `onActivated` 和 `onUpdated` 事件，确保在页签完全加载后再发送消息。

### 方案 3: 添加重试机制
如果第一次发送消息失败，等待一段时间后重试。

## 实施步骤

### 步骤 1: 修改 background/index.ts
- 在 `onActivated` 中添加延迟发送逻辑
- 或者添加重试机制

### 步骤 2: 验证 content script 的消息接收
- 确保 `detection-engine.ts` 正确监听 `TAB_ACTIVATED` 消息
- 添加更多调试日志

### 步骤 3: 测试验证
- 测试不同场景下的标签页切换
- 验证平台状态是否正确更新

## 具体修改

#### background/index.ts 修改：
```typescript
// 监听标签页切换
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId)
    
    // 延迟发送消息，确保 content script 已加载
    setTimeout(async () => {
      try {
        const updatedTab = await chrome.tabs.get(activeInfo.tabId)
        if (updatedTab.url) {
          await chrome.tabs.sendMessage(activeInfo.tabId, {
            type: "TAB_ACTIVATED",
            url: updatedTab.url
          })
        }
      } catch (error) {
        console.log("[背景脚本] 发送消息失败:", error)
      }
    }, 100) // 延迟 100ms
  } catch {
    // 忽略错误
  }
})
```

#### detection-engine.ts 验证：
- 确认 `TAB_ACTIVATED` 消息处理逻辑正确
- 确保 `initializeDetection()` 被正确调用

## 备选方案

如果上述方案不奏效，可以考虑：
1. 在 content script 中主动轮询当前域名变化
2. 使用 `chrome.webNavigation` API 监听页面导航
3. 在 popup 打开时重新同步平台状态
