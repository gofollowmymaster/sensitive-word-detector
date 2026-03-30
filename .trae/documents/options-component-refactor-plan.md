# Options 页面组件化重构计划

## 当前问题分析

当前 `options/index.tsx` 文件包含 504 行代码，包含以下多个职责：
1. **云端词库管理** - 同步、统计展示 (约 100 行)
2. **平台管理** - 添加、删除、列表展示 (约 80 行)
3. **敏感词管理** - 添加、编辑、删除、列表 (约 200 行)
4. **状态管理** - 多个 useState 和 handler 函数 (约 120 行)

## 重构目标

- 单文件代码量不超过 300 行
- 组件职责单一，便于维护
- 提高代码复用性

## 重构方案

### 1. 目录结构调整

```
options/
├── index.tsx                      # 入口文件 (约 80 行)
├── styles.module.css              # 样式文件 (已有)
├── hooks/
│   └── useWordManager.ts          # 状态管理 Hook (约 120 行)
└── components/
    ├── CloudSyncSection.tsx       # 云端同步区域 (约 80 行)
    ├── PlatformSidebar.tsx        # 平台侧边栏 (约 70 行)
    ├── WordManager.tsx            # 敏感词管理主组件 (约 90 行)
    ├── WordList.tsx               # 敏感词列表 (约 80 行)
    ├── WordEditForm.tsx           # 编辑表单 (约 50 行)
    └── AddWordForm.tsx            # 添加敏感词表单 (约 50 行)
```

### 2. 文件拆分详情

#### 2.1 `options/hooks/useWordManager.ts`
自定义 Hook，集中管理所有状态和操作函数
- 平台列表、选中平台状态
- 云端数据状态
- 编辑状态
- 所有 CRUD 操作函数
- 约 120 行

#### 2.2 `options/components/CloudSyncSection.tsx`
云端词库管理区域组件
- 同步按钮和状态
- 云端统计展示
- 上次同步时间
- 约 80 行

#### 2.3 `options/components/PlatformSidebar.tsx`
平台侧边栏组件
- 添加平台表单
- 平台列表
- 平台选择和删除
- 约 70 行

#### 2.4 `options/components/AddWordForm.tsx`
添加敏感词表单组件
- 敏感词输入
- 描述输入
- 添加按钮
- 约 50 行

#### 2.5 `options/components/WordEditForm.tsx`
编辑敏感词表单组件
- 编辑输入框
- 保存/取消按钮
- 约 50 行

#### 2.6 `options/components/WordList.tsx`
敏感词列表组件
- 列表展示
- 编辑/删除操作
- 空状态
- 约 80 行

#### 2.7 `options/components/WordManager.tsx`
敏感词管理主组件
- 整合 AddWordForm、WordList
- 当前平台信息展示
- 约 90 行

#### 2.8 `options/index.tsx`
入口文件
- 使用 useWordManager Hook
- 组合各组件
- 加载状态处理
- 约 80 行

### 3. 预期效果

| 文件 | 当前行数 | 预期行数 |
|------|----------|----------|
| options/index.tsx | 504 | ~80 |
| hooks/useWordManager.ts | - | ~120 |
| components/CloudSyncSection.tsx | - | ~80 |
| components/PlatformSidebar.tsx | - | ~70 |
| components/WordManager.tsx | - | ~90 |
| components/WordList.tsx | - | ~80 |
| components/WordEditForm.tsx | - | ~50 |
| components/AddWordForm.tsx | - | ~50 |

**总计**: 504 行 → 分散到 7 个文件，单文件最大不超过 120 行

## 注意事项

1. 保持原有功能不变
2. 保持 TypeScript 类型安全
3. 组件间通过 props 传递数据和回调函数
4. 样式继续使用 CSS Modules
