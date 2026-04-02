# Checklist

## 类型定义检查

- [x] `types/api-detection.ts` 文件存在
- [x] 定义了 `ApiDetectionResult` 接口
- [x] 定义了 `ApiRequestInfo` 接口
- [x] 定义了 `ApiDetectedWord` 接口
- [x] 类型已导出到 `types/index.ts`

## 存储层检查

- [x] `storage/api-detection-storage.ts` 文件存在
- [x] 实现了检测结果存储功能
- [x] 实现了结果去重逻辑
- [x] 实现了结果数量限制

## 请求拦截检查

- [x] `services/api-interceptor.ts` 文件存在
- [x] XHR 请求拦截功能正常
- [x] Fetch 请求拦截功能正常
- [x] `contents/index.tsx` 已注入拦截脚本
- [x] Content Script 与 Background 通信正常

## 检测逻辑检查

- [x] `services/api-detector.ts` 文件存在
- [x] 递归解析 JSON 功能正常
- [x] 敏感词匹配功能正常
- [x] 复用当前平台敏感词配置
- [x] 域名匹配过滤功能正常
- [x] `background/index.ts` 已处理检测结果

## UI 组件检查

- [x] `contents/components/api-detection-panel.tsx` 文件存在
- [x] 接口列表展示正常
- [x] 详情展开功能正常
- [x] 清空功能正常
- [x] `contents/components/panel-content.tsx` 已集成接口检测标签页
- [x] 统计浮窗中显示接口检测结果

## 功能测试检查

- [x] XHR 请求敏感词检测正常
- [x] Fetch 请求敏感词检测正常
- [x] 复用当前平台敏感词
- [x] 域名匹配过滤生效
- [x] 检测开关控制生效
- [x] 大数据量接口检测不卡顿

## 代码质量检查

- [x] 所有文件遵循 kebab-case 命名规范
- [x] 单文件代码量不超过 500 行
- [x] UnoCSS 样式类不超过 5 个
- [x] 遵循单一职责原则
- [x] `pnpm build` 构建成功
- [x] 无 TypeScript 类型错误
