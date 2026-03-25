# 检测控制开关功能实现计划

## 需求描述
在 popup 中添加一个检测控制开关，用于启用/禁用敏感词检测功能。

## 实现方案

### 1. 数据层扩展
**文件**: `storage/word-storage.ts`

添加检测开关状态存储：
- 添加 `STORAGE_KEYS.DETECTION_ENABLED` 常量
- 添加 `isDetectionEnabled(): Promise<boolean>` 方法
- 添加 `setDetectionEnabled(enabled: boolean): Promise<void>` 方法
- 修改 `getAllWordsFromEnabledPlatforms()` 方法，当检测禁用时返回空数组

### 2. Popup UI 更新
**文件**: `popup/index.tsx`

- 添加 `detectionEnabled` 状态
- 在平台选择区域上方添加开关组件
- 开关样式：使用 toggle switch 样式
- 当开关关闭时，禁用平台选择下拉框
- 切换开关时发送消息给 content script

### 3. Popup 样式更新
**文件**: `popup/styles.module.css`

添加开关组件样式：
- `.switchWrapper` - 开关容器
- `.switchLabel` - 开关标签
- `.switch` - 开关轨道
- `.switchSlider` - 开关滑块
- `.switchInput` - 隐藏的 checkbox input
- `.switchChecked` - 开启状态的样式

### 4. Content Script 更新
**文件**: `contents/index.tsx`

- 添加 `TOGGLE_DETECTION` 消息处理
- 当检测禁用时：
  - 清除所有高亮
  - 隐藏统计面板
  - 停止 MutationObserver 监听
- 当检测启用时：
  - 重新初始化检测
  - 启动 MutationObserver

### 5. 默认状态
- 默认开启检测功能
- 首次安装时自动启用

## 界面设计

```
┌─────────────────────────┐
│ 敏感词检测器        [⚙️] │
├─────────────────────────┤
│                         │
│ 🔘 启用检测             │  <-- 新增开关
│                         │
│ 选择检测平台            │
│ ┌─────────────────────┐ │
│ │ -- 请选择平台 --   ▼ │ │  <-- 禁用时灰色
│ └─────────────────────┘ │
│                         │
├─────────────────────────┤
│ 选择平台后自动检测...   │
└─────────────────────────┘
```

## 实现步骤

1. **扩展存储层** - 添加检测开关状态管理
2. **更新 Popup** - 添加开关组件和逻辑
3. **更新样式** - 添加开关样式
4. **更新 Content Script** - 处理开关消息
5. **构建测试** - 验证功能正常

## 技术细节

### 开关交互逻辑
- 开关关闭 → 禁用平台选择 → 清除高亮 → 隐藏面板
- 开关开启 → 启用平台选择 → 重新检测 → 显示面板

### 状态同步
- 开关状态存储在 chrome.storage.local
- popup 和 content script 通过消息通信同步状态
