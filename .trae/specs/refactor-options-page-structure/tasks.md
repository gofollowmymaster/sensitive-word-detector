# Tasks

## 已完成的任务

- [x] Task 1: 分析现有代码结构
  - 分析 `options/index.tsx` 当前实现
  - 分析 `menu-config.ts` 菜单配置
  - 分析 `components/options-shell.tsx` 布局组件
  - 分析 `options/menus/sensitive-words/` 目录结构

- [x] Task 2: 创建规格文档
  - 创建 `spec.md` 记录重构规范
  - 定义目录结构
  - 定义组件职责
  - 定义菜单配置规范

- [x] Task 3: 验证目录结构是否符合规范
  - [x] 检查 `options/` 目录下是否有 `menus/` 子目录
  - [x] 检查每个菜单是否有独立目录
  - [x] 检查公共组件是否在 `components/` 目录
  - [x] 检查文件命名是否遵循 kebab-case

- [x] Task 4: 验证菜单配置
  - [x] 检查 `menu-config.ts` 是否维护在 JSON 数组中
  - [x] 检查菜单配置包含 key, label, hash, icon, component 字段

- [x] Task 5: 验证组件职责划分
  - [x] 检查 `OptionsShell` 只负责布局
  - [x] 检查各菜单页面独立组织代码
  - [x] 检查业务逻辑通过 hooks 封装

- [x] Task 6: 验证构建和功能
  - [x] 运行 `pnpm build` 确保无错误
  - [x] 验证页面加载正常

## 新增菜单页面的任务（如需要）

- [ ] Task 7: 添加新菜单页面（如设置页面）
  - [ ] 在 `options/menus/` 下创建新目录
  - [ ] 创建页面组件和 hooks
  - [ ] 在 `menu-config.ts` 中注册菜单项