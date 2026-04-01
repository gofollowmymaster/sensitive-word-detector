# Checklist

## 目录结构检查

- [x] `options/menus/` 目录存在
- [x] `options/menus/sensitive-words/` 目录存在
- [x] `options/menus/sensitive-words/components/` 目录存在
- [x] `options/menus/sensitive-words/hooks/` 目录存在
- [x] `components/` 公共组件目录存在

## 文件命名规范检查

- [x] 页面组件使用 kebab-case：`sensitive-words-page.tsx`
- [x] 组件文件使用 kebab-case：`word-management-tab.tsx`
- [x] Hook 文件使用 kebab-case：`use-sensitive-words-data.ts`
- [x] 样式文件使用 kebab-case：`*.module.css`

## 菜单配置检查

- [x] `menu-config.ts` 导出 `optionsMenuConfig` 数组
- [x] `optionsMenuConfig` 包含 `key` 字段
- [x] `optionsMenuConfig` 包含 `label` 字段
- [x] `optionsMenuConfig` 包含 `hash` 字段
- [x] `optionsMenuConfig` 包含 `icon` 字段
- [x] `optionsMenuConfig` 包含 `component` 字段

## 组件职责检查

- [x] `OptionsShell` 只负责布局，不包含业务逻辑
- [x] 敏感词页面在 `options/menus/sensitive-words/` 下组织
- [x] 业务逻辑通过 hooks 封装（`hooks/` 目录）

## 路由与导航检查

- [x] 使用 URL hash 进行页面路由
- [x] 点击菜单更新 hash
- [x] hash 变化时渲染对应页面

## 构建检查

- [x] `pnpm build` 执行成功
- [x] 无 TypeScript 类型错误
- [x] 无 ESLint 错误