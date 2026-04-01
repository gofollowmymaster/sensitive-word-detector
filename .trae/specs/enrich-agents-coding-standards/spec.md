# AGENTS.md 代码规范丰富 Spec

## Why
当前 AGENTS.md 已经包含了一些代码规范，但需要更明确地强调前端开发设计原则（单一职责原则、开闭原则）以及文件大小限制。同时需要明确 UnoCSS 和 Less 的使用场景和限制。

## What Changes

### 1. 设计原则强化
- 明确组件、Hook、方法需要遵循单一职责原则（SRP）
- 明确开闭原则（OCP）的应用场景
- **新增**: 单文件代码量限制（500行），超过需要拆分重构

### 2. UnoCSS 使用规范细化
- **新增**: 同一元素样式类数量限制（不超过5个）
- **新增**: 超过5个样式类时使用 Less 实现
- 明确 UnoCSS 和 Less 的使用场景

## Impact
- 影响文件: `AGENTS.md`
- 影响范围: 整个项目的代码规范

## ADDED Requirements

### Requirement: 文件大小限制
The system SHALL enforce a maximum file size limit of 500 lines per file.

#### Scenario: 文件超过500行
- **WHEN** 一个文件（组件、Hook、工具函数等）超过500行
- **THEN** 必须拆分或重构该文件

### Requirement: UnoCSS 样式类数量限制
The system SHALL limit the number of UnoCSS utility classes per element to a maximum of 5.

#### Scenario: 样式类超过5个
- **WHEN** 一个元素需要使用超过5个 UnoCSS 样式类
- **THEN** 使用 Less 替代 UnoCSS 实现该元素的样式

## MODIFIED Requirements

### Requirement: Coding Style & Naming Conventions
增强现有的代码规范章节，添加明确的设计原则和文件大小限制。

**当前内容**: 已有 SRP 和 OCP 的描述
**修改内容**: 
- 强化文件大小限制（500行）
- 强化 UnoCSS 类数量限制（5个）
- 调整段落结构使其更清晰
