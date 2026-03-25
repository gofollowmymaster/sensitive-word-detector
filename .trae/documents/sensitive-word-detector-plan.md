# 敏感词检测浏览器插件开发计划

## 项目概述

使用 Plasmo 框架开发一个浏览器扩展，用于检测网页内容中的敏感词，并提供高亮和统计功能。

## 功能需求

### 1. 敏感词库管理

* 按平台分组存储敏感词（如：微博、知乎、B站等）

* 支持添加、删除、编辑敏感词

* 支持添加、删除、编辑平台分组

* 数据持久化存储

### 2. Popup 弹窗

* 显示平台列表供用户选择

* 支持选择/取消选择平台

* 显示当前检测状态

* 快捷跳转到词库管理页面

### 3. 内容脚本 (Content Script)

* 监听页面内容变化

* 根据选择的平台检测对应敏感词

* 高亮显示敏感词

* 统计敏感词出现次数和类型

### 4. 浮窗展示

* 在页面右侧显示统计浮窗

* 显示检测到的敏感词列表

* 显示各类敏感词数量统计

* 支持展开/收起

* 支持拖拽位置

## 技术架构

### 目录结构

```
├── background/
│   └── index.ts              # 后台脚本，处理消息通信
├── content/
│   ├── index.ts              # 内容脚本入口
│   ├── detector.ts           # 敏感词检测逻辑
│   ├── highlighter.ts        # 高亮处理
│   └── floating-panel.tsx    # 统计浮窗组件
├── popup/
│   ├── index.tsx             # Popup 入口
│   ├── components/
│   │   ├── PlatformList.tsx  # 平台列表组件
│   │   └── WordManager.tsx   # 词库管理组件
│   └── styles.module.css     # Popup 样式
├── storage/
│   └── word-storage.ts       # 敏感词存储管理
├── types/
│   └── index.ts              # TypeScript 类型定义
├── utils/
│   ├── word-matcher.ts       # 敏感词匹配算法
│   └── dom-utils.ts          # DOM 操作工具
├── constants/
│   └── index.ts              # 常量定义
└── assets/
    └── icon.png              # 扩展图标
```

### 组件设计

#### 1. 数据存储层 (storage/word-storage.ts)

```typescript
interface WordLibrary {
  platforms: Platform[];
  version: string;
}

interface Platform {
  id: string;
  name: string;
  words: SensitiveWord[];
  enabled: boolean;
}

interface SensitiveWord {
  id: string;
  word: string;
  level: 'low' | 'medium' | 'high';
  description?: string;
}
```

#### 2. 检测引擎 (content/detector.ts)

* 使用 Tree 算法或 Aho-Corasick 算法进行多模式匹配

* 支持忽略大小写

* 支持部分匹配和全词匹配

#### 3. 高亮组件 (content/highlighter.ts)

* 使用 mark 标签包裹敏感词

* 根据敏感等级设置不同颜色

* 避免重复高亮

#### 4. 浮窗组件 (content/floating-panel.tsx)

* React 组件

* 实时显示统计数据

* 可拖拽、可收起

## 开发步骤

### 阶段一：基础架构搭建

1. 创建目录结构
2. 定义 TypeScript 类型
3. 实现存储层 API
4. 配置 manifest 权限

### 阶段二：词库管理功能

1. 实现默认敏感词数据
2. 实现词库的 CRUD 操作
3. 实现平台分组的 CRUD 操作
4. 在 Popup 中添加词库管理界面

### 阶段三：检测与高亮

1. 实现敏感词检测算法
2. 实现页面内容扫描
3. 实现高亮渲染
4. 监听页面变化（MutationObserver）

### 阶段四：浮窗与统计

1. 实现统计浮窗组件
2. 实现数据统计逻辑
3. 实现浮窗交互（拖拽、收起）

### 阶段五：Popup 界面

1. 实现平台选择列表
2. 实现状态同步
3. 实现快捷操作

### 阶段六：优化与测试

1. 性能优化（节流、防抖）
2. 错误处理
3. 边界情况处理

## 关键技术点

### 1. 消息通信

* Background 与 Content Script 通信

* Popup 与 Background 通信

* 使用 Plasmo 的 Messaging API

### 2. 存储方案

* 使用 chrome.storage.local 存储词库

* 使用 chrome.storage.sync 同步用户设置

### 3. 性能优化

* 使用 requestIdleCallback 进行非关键检测

* 使用防抖处理频繁 DOM 变化

* 限制单次检测的节点数量

### 4. 样式隔离

* 使用 Shadow DOM 隔离浮窗样式

* 使用 CSS Modules 管理组件样式

## 默认敏感词数据示例

```typescript
const defaultWordLibrary: WordLibrary = {
  version: "1.0.0",
  platforms: [
    {
      id: "general",
      name: "通用",
      enabled: true,
      words: [
        { id: "1", word: "敏感词1", level: "high" },
        { id: "2", word: "敏感词2", level: "medium" }
      ]
    },
    {
      id: "weibo",
      name: "微博",
      enabled: false,
      words: [
        { id: "3", word: "微博敏感词1", level: "high" }
      ]
    }
  ]
};
```

## 颜色方案

* 高风险 (high): #ff4d4f (红色)

* 中风险 (medium): #faad14 (橙色)

* 低风险 (low): #52c41a (绿色)

## 权限需求

* storage: 数据存储

* activeTab: 获取当前标签页

* scripting: 内容脚本注入

* host\_permissions: \<all\_urls> 检测所有页面

