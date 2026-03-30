# 敏感词检测器组件化重构计划

## 当前问题分析

当前 `contents/index.tsx` 文件包含 547 行代码，包含以下多个职责：
1. **Highlighter 类** - 文本高亮逻辑 (约 100 行)
2. **检测初始化逻辑** - 初始化、扫描、监听等 (约 120 行)
3. **FloatingPanel 组件** - 浮窗 UI 组件 (约 280 行)

## 重构目标

- 单文件代码量不超过 300 行
- 组件职责单一，便于维护
- 提高代码复用性

## 重构方案

### 1. 目录结构调整

```
contents/
├── index.tsx              # 入口文件 (约 50 行)
├── highlighter.ts         # 高亮器类 (约 80 行)
├── detection-engine.ts    # 检测引擎 (约 100 行)
└── components/
    ├── FloatingPanel.tsx      # 浮窗主组件 (约 80 行)
    ├── PanelHeader.tsx        # 面板头部 (约 50 行)
    ├── PanelContent.tsx       # 面板内容 (约 80 行)
    ├── PanelFooter.tsx        # 面板底部 (约 30 行)
    ├── WordList.tsx           # 词列表 (约 60 行)
    └── PlatformGroup.tsx      # 平台分组 (约 50 行)
```

### 2. 文件拆分详情

#### 2.1 `contents/highlighter.ts`
将 Highlighter 类独立成文件
- 负责文本高亮和清除高亮
- 约 80 行

#### 2.2 `contents/detection-engine.ts`
将检测逻辑独立成文件
- 包含 wordMatcher、highlighter 实例管理
- 初始化、扫描、MutationObserver 监听
- Chrome 消息监听
- 约 100 行

#### 2.3 `contents/components/PanelHeader.tsx`
浮窗头部组件
- 显示标题和敏感词数量
- 折叠/展开按钮
- 拖拽功能
- 约 50 行

#### 2.4 `contents/components/PanelContent.tsx`
浮窗内容区域
- 空状态显示
- 平台分组列表
- 约 80 行

#### 2.5 `contents/components/PlatformGroup.tsx`
单个平台分组组件
- 显示平台名称和词数
- 约 50 行

#### 2.6 `contents/components/WordList.tsx`
词列表组件
- 显示敏感词和出现次数
- 约 60 行

#### 2.7 `contents/components/PanelFooter.tsx`
浮窗底部组件
- 显示总计信息
- 约 30 行

#### 2.8 `contents/components/FloatingPanel.tsx`
浮窗主组件
- 整合 Header、Content、Footer
- 状态管理和事件处理
- 约 80 行

#### 2.9 `contents/index.tsx`
入口文件
- 导出 Plasmo 配置
- 导入并渲染 FloatingPanel
- 启动检测引擎
- 约 50 行

### 3. 重构步骤

1. **创建 `contents/highlighter.ts`**
   - 从 index.tsx 提取 Highlighter 类

2. **创建 `contents/detection-engine.ts`**
   - 从 index.tsx 提取检测相关逻辑
   - 导出初始化函数供入口调用

3. **创建 `contents/components/` 目录**
   - 依次创建各子组件
   - 从 FloatingPanel 中拆分逻辑

4. **重构 `contents/index.tsx`**
   - 简化为主入口文件
   - 导入并使用拆分后的模块

### 4. 预期效果

| 文件 | 当前行数 | 预期行数 |
|------|----------|----------|
| contents/index.tsx | 547 | ~50 |
| contents/highlighter.ts | - | ~80 |
| contents/detection-engine.ts | - | ~100 |
| components/FloatingPanel.tsx | - | ~80 |
| components/PanelHeader.tsx | - | ~50 |
| components/PanelContent.tsx | - | ~80 |
| components/PlatformGroup.tsx | - | ~50 |
| components/WordList.tsx | - | ~60 |
| components/PanelFooter.tsx | - | ~30 |

**总计**: 547 行 → 分散到 8 个文件，单文件最大不超过 100 行

## 注意事项

1. 保持原有功能不变
2. 保持 TypeScript 类型安全
3. 组件间通过 props 传递数据
4. 事件处理函数通过 props 传递
