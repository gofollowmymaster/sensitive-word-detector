# 浏览器域名变化或页签切换时自动切换当前选择平台的实现计划

## 需求描述

当浏览器域名变化或者当前页签切换时，根据绑定的域名自动切换当前选择的平台。

**约束条件：一个域名只能匹配一个平台**

## 当前架构分析

### 1. 现有监听机制

* **background/index.ts**: 已监听 `chrome.tabs.onUpdated`，当标签页更新时发送 `REFRESH_WORDS` 消息

* **detection-engine.ts**: 接收 `REFRESH_WORDS` 消息，重新初始化检测

### 2. 现有域名过滤逻辑

* **word-storage.ts**: `getWordsForDomain(domain)` 方法已支持按域名过滤平台

* **DomainMatcher**: 提供域名匹配工具，支持通配符匹配

### 3. 当前平台选择逻辑

* **FloatingPanel**: 显示检测统计结果，按平台分组展示

* **PanelContent**: 接收 `DetectionStats`，按平台名称分组显示

## 实现方案

### 方案概述

在内容脚本中监听 URL 变化，当域名改变时：

1. 获取匹配当前域名的唯一平台
2. 更新检测逻辑，只检测该平台
3. 在浮动面板中显示当前匹配的平台名称

### 详细步骤

#### 1. 修改 background/index.ts

* 添加 `chrome.tabs.onActivated` 监听，处理页签切换

* 当切换页签时，向新激活的标签页发送消息触发重新检测

#### 2. 修改 detection-engine.ts

* 添加 `currentMatchingPlatform` 状态，记录当前匹配的唯一平台

* 在 `initializeDetection()` 中获取匹配当前域名的平台（只取第一个匹配的）

* 发送自定义事件通知面板更新当前平台显示

#### 3. 修改 PanelHeader 或新增 PlatformIndicator 组件

* 在浮动面板头部显示当前匹配的平台名称

* 如果没有匹配的平台，显示"未匹配"或"通用模式"

#### 4. 修改检测逻辑

* 只检测匹配当前域名的平台的敏感词

* 如果没有匹配的平台，可以检测所有启用的平台（保持向后兼容）

## 实现步骤

### 步骤 1: 修改 background/index.ts 添加页签切换监听

```typescript
// 监听标签页切换
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const tab = await chrome.tabs.get(activeInfo.tabId)
  if (tab.url) {
    chrome.tabs.sendMessage(activeInfo.tabId, { 
      type: "TAB_ACTIVATED",
      url: tab.url 
    }).catch(() => {
      // 忽略错误
    })
  }
})
```

### 步骤 2: 修改 detection-engine.ts 处理域名变化

* 记录上次检测的域名

* 当域名变化时，重新获取匹配的平台（只取第一个）

* 发送 `CURRENT_PLATFORM_CHANGED` 事件，携带当前平台信息

### 步骤 3: 修改 PanelHeader 组件

* 添加 `currentPlatform` 状态

* 监听 `CURRENT_PLATFORM_CHANGED` 事件

* 在面板标题旁显示当前平台名称

### 步骤 4: 修改检测逻辑

* 修改 `getWordsForDomain` 或添加新方法，只返回匹配平台的词

* 如果没有匹配的平台，可以返回所有启用的平台的词（保持兼容）

## 文件变更清单

1. **background/index.ts** - 添加页签切换监听
2. **contents/detection-engine.ts** - 添加域名变化检测和平台匹配逻辑
3. **contents/components/PanelHeader.tsx** - 添加当前平台显示
4. **types/index.ts** - 可能需要添加新类型定义

## 注意事项

1. **一个域名只匹配一个平台**: 当多个平台绑定相同域名时，只取第一个匹配的平台
2. **默认行为**: 当没有匹配的平台时，保持现有行为（检测所有启用的平台）
3. **性能考虑**: 避免频繁的存储读取，可以缓存匹配结果
4. **用户体验**: 平台切换应该有平滑的过渡效果

