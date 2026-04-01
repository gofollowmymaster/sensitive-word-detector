# Options 页面结构重构规范

## Why
优化 Options 管理页面的代码组织结构，使其更清晰、可维护性更高，同时遵循单一职责原则和项目命名规范。

## What Changes

### 目录结构重构
- 采用左菜单、右页面的布局结构
- 每个菜单模板使用独立目录组织代码
- 公共组件统一存放在 `components/` 目录
- 文件命名遵循 kebab-case 规范
- 菜单配置数据维护在 JSON 数组中

### 重构后的目录结构
```
options/
├── index.tsx                      # 入口文件
├── menu-config.ts                 # 菜单配置（JSON 数组）
├── menus/                         # 各菜单页面
│   └── sensitive-words/           # 敏感词管理菜单
│       ├── sensitive-words-page.tsx      # 页面主组件
│       ├── sensitive-words-page.module.css
│       ├── components/                   # 业务组件
│       │   ├── word-management-tab.tsx
│       │   ├── platform-management-tab.tsx
│       │   ├── word-modal.tsx
│       │   └── domain-modal.tsx
│       └── hooks/                         # 业务 hooks
│           ├── use-sensitive-words-page.ts
│           ├── use-sensitive-words-data.ts
│           ├── use-word-actions.ts
│           └── use-platform-actions.ts
├── styles/                        # 全局样式
│   └── *.module.css
components/                       # 公共组件（位于项目根目录）
├── loading-state.tsx
├── options-shell.tsx
├── menu-nav.types.ts
└── ...
```

### 组件职责划分

#### 公共组件 (`components/`)
- **OptionsShell**: 提供左右布局框架，包含侧边栏菜单和内容区域
- **LoadingState**: 通用加载状态组件
- **MenuNavItem**: 菜单导航类型定义

#### 菜单组件 (`options/menus/<menu-name>/`)
- **入口组件** (`*-page.tsx`): 组合子组件，协调页面逻辑
- **业务组件** (`components/`): 具体功能组件
- **业务 Hooks** (`hooks/`): 封装业务逻辑，保持组件纯 UI

### 菜单配置规范
```typescript
interface OptionsMenuConfigItem extends MenuNavItem {
  component: ComponentType
}

export const optionsMenuConfig: OptionsMenuConfigItem[] = [
  {
    key: "sensitive-words",
    label: "敏感词管理",
    description: "平台、词库、域名与云端同步",
    hash: "#/sensitive-words",
    icon: "🧭",
    component: SensitiveWordsPage
  }
]
```

### 路由与导航
- 使用 URL hash 实现页面路由 (`#/sensitive-words`)
- 通过 `OptionsShell` 组件的 `onSelect` 回调更新 hash
- `OptionsPage` 组件监听 hash 变化，动态渲染对应页面组件

## Impact

### Affected specs
- 敏感词管理功能

### Affected code
- `options/index.tsx` - 入口文件
- `options/menu-config.ts` - 菜单配置
- `components/options-shell.tsx` - 布局组件
- `components/menu-nav.types.ts` - 类型定义
- `options/menus/sensitive-words/*` - 敏感词菜单模块

## ADDED Requirements

### Requirement: 菜单配置数组化
系统 SHALL 提供菜单配置数组 `optionsMenuConfig`，用于动态渲染菜单和路由

#### Scenario: 菜单配置加载
- **WHEN** OptionsPage 组件挂载
- **THEN** 从 `menu-config.ts` 导入 `optionsMenuConfig` 数组
- **AND** 渲染 `OptionsShell` 组件，传入菜单项列表

### Requirement: 路由导航
系统 SHALL 支持基于 URL hash 的页面导航

#### Scenario: 菜单切换
- **WHEN** 用户点击左侧菜单项
- **THEN** 更新 URL hash 为对应菜单的 hash 值
- **AND** `OptionsPage` 监听到 hash 变化
- **AND** 渲染对应菜单的页面组件

### Requirement: 单一职责组件拆分
系统 SHALL 按功能将页面组件拆分为独立的子组件和 hooks

#### Scenario: 敏感词页面组件结构
- **WHEN** 渲染敏感词管理页面
- **THEN** `SensitiveWordsPage` 作为容器组件
- **AND** `WordManagementTab` 负责敏感词列表展示
- **AND** `PlatformManagementTab` 负责平台管理
- **AND** `useSensitiveWordsPage` 等 hooks 封装业务逻辑

## MODIFIED Requirements

### Requirement: OptionsShell 布局组件
扩展 `OptionsShell` 组件以支持动态菜单渲染

#### Scenario: 菜单渲染
- **WHEN** 传入 `items` 数组和 `activeKey`
- **THEN** 渲染 Ant Design Menu 组件
- **AND** 根据 `activeKey` 高亮当前选中项
- **AND** 点击菜单项触发 `onSelect` 回调

## REMOVED Requirements

### Requirement: 旧的散文件结构
**Reason**: 之前的组件分散在 `options/components/` 下，缺乏清晰的组织结构
**Migration**: 重构到 `options/menus/<menu-name>/` 目录下，每个菜单独立组织