# API 敏感词检测功能 V2 Spec

## Why
当前插件只能检测页面 DOM 中的敏感词，但无法检测接口请求和响应数据中的敏感词。很多敏感信息可能通过 API 传输，需要在网络层面进行检测，帮助开发者及时发现潜在的敏感数据泄露风险。

## What Changes (简化版)

### 1. 新增 API 拦截功能
- 使用页面脚本注入方式拦截 XMLHttpRequest 和 fetch 请求
- 解析请求体和响应体中的 JSON 数据
- 递归检测嵌套对象中的所有字符串值

### 2. 复用现有配置
- **敏感词库**: 直接使用当前选中的平台的敏感词
- **域名绑定**: 复用平台绑定的域名配置，只在匹配的平台域名下启用检测
- **启用状态**: 跟随 popup 中的检测开关状态

### 3. 统计浮窗新增展示模块
- 在统计浮窗中添加"接口检测"独立标签页
- 展示检测到的敏感词列表（区分请求/响应）
- 显示接口 URL、请求方法、敏感词出现次数
- 支持点击展开查看详情

### 4. 无独立配置
- 不添加新的配置页面
- 不添加新的存储配置项
- 所有行为由现有逻辑控制

## Impact
- 新增文件:
  - `services/api-interceptor.ts` - 页面脚本拦截逻辑（将被注入）
  - `services/api-detector.ts` - API 数据检测服务
  - `types/api-detection.ts` - API 检测相关类型定义
  - `contents/components/api-detection-panel.tsx` - 接口检测结果展示组件
- 修改文件:
  - `contents/index.tsx` - 注入拦截脚本
  - `contents/components/PanelContent.tsx` - 添加接口检测展示标签页
  - `background/index.ts` - 处理检测结果存储

## ADDED Requirements

### Requirement: API 请求拦截
The system SHALL intercept XMLHttpRequest and fetch API calls to detect sensitive words in request and response data.

#### Scenario: 拦截 XHR/Fetch 请求
- **GIVEN** 用户访问一个网页且检测已启用
- **WHEN** 页面发起 XMLHttpRequest 或 fetch 请求
- **THEN** 插件拦截请求体和响应体
- **AND** 检测其中的敏感词

### Requirement: 复用现有敏感词配置
The system SHALL use the currently selected platform's sensitive words for API detection.

#### Scenario: 使用当前平台敏感词
- **GIVEN** 用户在 popup 中选择了某个平台
- **WHEN** 页面发起 API 请求
- **THEN** 使用该平台的敏感词库进行检测

### Requirement: 复用域名绑定
The system SHALL only detect API requests on domains that match the current platform's domain bindings.

#### Scenario: 域名匹配检测
- **GIVEN** 当前平台绑定了特定域名
- **WHEN** 页面在不匹配的域名下发起请求
- **THEN** 跳过该请求的敏感词检测

### Requirement: 跟随检测开关
The system SHALL respect the detection enabled/disabled state from the popup.

#### Scenario: 检测开关控制
- **GIVEN** 用户在 popup 中关闭了检测
- **WHEN** 页面发起 API 请求
- **THEN** 不进行检测

### Requirement: 接口检测结果展示
The system SHALL display API detection results in a separate tab within the statistics floating panel.

#### Scenario: 展示检测结果
- **GIVEN** 检测到接口数据包含敏感词
- **WHEN** 用户打开统计浮窗并切换到"接口检测"标签
- **THEN** 展示接口 URL、请求方法、敏感词列表

## Technical Considerations

### 1. 请求拦截方式
- 使用页面脚本注入方式拦截 XHR 和 fetch
- Content Script 通过 `chrome.runtime.sendMessage` 发送数据到 background
- Background 处理检测逻辑并存储结果

### 2. 数据流
```
页面 XHR/fetch -> 拦截脚本 -> Content Script -> Background -> 检测结果存储
                                                          -> 通知 Content Script 更新 UI
```

### 3. 性能考虑
- 限制检测的数据大小（如最大 1MB）
- 对高频接口进行去重（相同 URL + 方法只保留最新结果）
- 限制存储结果数量（最多 50 条）

### 4. 隐私考虑
- 默认不记录完整的请求/响应数据
- 只保存敏感词相关的上下文信息
- 提供清空历史记录的功能
