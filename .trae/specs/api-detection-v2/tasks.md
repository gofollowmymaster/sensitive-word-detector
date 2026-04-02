# Tasks

## Task 1: 基础架构搭建
- [x] 创建 API 检测相关类型定义
  - [x] 创建 `types/api-detection.ts` 定义 ApiDetectionResult、ApiRequestInfo 等类型
  - [x] 更新 `types/index.ts` 导出新类型
- [x] 创建 API 检测结果存储
  - [x] 创建 `storage/api-detection-storage.ts` 存储检测结果（临时存储，不持久化）
  - [x] 实现结果去重和限制数量功能

## Task 2: 请求拦截实现
- [x] 创建页面脚本拦截逻辑
  - [x] 创建 `services/api-interceptor.ts` 实现 XHR/fetch 拦截逻辑
  - [x] 通过 `chrome.runtime.sendMessage` 发送请求/响应数据
- [x] Content Script 集成
  - [x] 修改 `contents/index.tsx` 注入拦截脚本
  - [x] 监听来自页面的消息并转发到 background

## Task 3: 敏感词检测逻辑
- [x] 创建 API 数据检测服务
  - [x] 创建 `services/api-detector.ts` 实现 detectApiData 函数
  - [x] 实现递归解析 JSON 对象功能
  - [x] 集成现有的 word-matcher 进行敏感词匹配
  - [x] 复用当前平台的敏感词配置
- [x] Background 处理逻辑
  - [x] 修改 `background/index.ts` 处理拦截到的请求数据
  - [x] 调用检测服务并存储结果
  - [x] 通知 Content Script 更新 UI

## Task 4: 统计浮窗展示模块
- [x] 创建接口检测结果组件
  - [x] 创建 `contents/components/api-detection-panel.tsx`
  - [x] 实现接口列表展示（URL、方法、敏感词数量）
  - [x] 实现详情展开功能
  - [x] 实现清空功能
- [x] 集成到主浮窗
  - [x] 修改 `contents/components/panel-content.tsx`
  - [x] 添加"接口检测"标签页
  - [x] 实现数据联动和刷新

## Task 5: 测试和优化
- [x] 功能测试
  - [x] 测试 XHR 请求拦截
  - [x] 测试 fetch 请求拦截
  - [x] 测试 JSON 解析和敏感词检测
  - [x] 测试域名匹配逻辑
  - [x] 测试检测开关控制
- [x] 性能优化
  - [x] 测试大数据量检测性能
  - [x] 验证结果去重功能
  - [x] 验证结果数量限制

# Task Dependencies
- Task 2 依赖于 Task 1
- Task 3 依赖于 Task 2
- Task 4 依赖于 Task 3
- Task 5 依赖于所有其他任务
