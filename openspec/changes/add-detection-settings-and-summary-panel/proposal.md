## Why

当前扩展把全局检测开关、按域名切换平台、popup 手动切平台、接口拦截注入时机分散在 popup、background 和 content script 中处理，导致规则互相覆盖，用户也难以理解“当前到底由谁决定词库”。这次变更需要把平台来源和接口检测启用条件明确下来，避免页面检测、接口检测、平台切换三者各走各的逻辑。

## What Changes

- 在敏感词管理中新增“配置选项”标签页。
- 新增两个持久化配置项：
  - 是否检测接口，默认 `false`
  - 是否自动按域名切换词库，默认 `false`
- 调整平台选择行为，使系统只有两种明确模式：
  - 自动模式开启时，仅由当前页面域名决定当前平台
  - 自动模式关闭时，仅由 popup 的手动选择决定当前平台
- 调整接口检测启用条件，只有在检测真实激活且已解析出平台时，才允许注入并改写 `XMLHttpRequest` 和 `fetch`
- 调整浮动统计面板折叠态，将固定文案“敏感词检测”替换为“敏感词检测结果汇总提示”，并根据是否命中展示成功态或告警态及总数

## Capabilities

### New Capabilities
- `detection-settings`: 管理检测相关配置，并定义自动模式与手动模式下页面检测、接口检测、当前平台来源的行为规则
- `detection-summary-panel`: 在浮动面板折叠态展示与当前检测结果相关的状态摘要，而不是固定标题

### Modified Capabilities

None.

## Impact

- 影响配置页 UI：
  [options/menus/sensitive-words/sensitive-words-page.tsx](/Users/apple/Desktop/code/sensitive-word-detector/options/menus/sensitive-words/sensitive-words-page.tsx)
  及相关 hooks / components
- 影响存储模型与运行时平台决策逻辑：
  [storage/word-storage.ts](/Users/apple/Desktop/code/sensitive-word-detector/storage/word-storage.ts),
  [background/index.ts](/Users/apple/Desktop/code/sensitive-word-detector/background/index.ts),
  [contents/detection-engine.ts](/Users/apple/Desktop/code/sensitive-word-detector/contents/detection-engine.ts),
  [contents/api-detection-engine.ts](/Users/apple/Desktop/code/sensitive-word-detector/contents/api-detection-engine.ts)
- 影响接口拦截注入链路：
  [contents/index.tsx](/Users/apple/Desktop/code/sensitive-word-detector/contents/index.tsx),
  [contents/lib/api-interceptor-bridge.ts](/Users/apple/Desktop/code/sensitive-word-detector/contents/lib/api-interceptor-bridge.ts),
  [services/api-interceptor.ts](/Users/apple/Desktop/code/sensitive-word-detector/services/api-interceptor.ts)
- 影响浮动面板展示：
  [contents/components/FloatingPanel.tsx](/Users/apple/Desktop/code/sensitive-word-detector/contents/components/FloatingPanel.tsx),
  [contents/components/PanelHeader.tsx](/Users/apple/Desktop/code/sensitive-word-detector/contents/components/PanelHeader.tsx),
  [contents/components/PanelContent.tsx](/Users/apple/Desktop/code/sensitive-word-detector/contents/components/PanelContent.tsx)
