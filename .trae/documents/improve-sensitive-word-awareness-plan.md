# 提升敏感词感知度方案

## 问题描述
当前高亮方式无法让用户感知到未显示在界面上的敏感词（如隐藏在代码、属性、注释中的敏感词）。

## 解决方案

### 方案一：增强高亮视觉效果（推荐）

#### 1. 添加闪烁/脉动动画效果
让高亮的敏感词更加醒目：

```css
@keyframes pulse-highlight {
  0%, 100% { 
    background-color: #ff4d4f; 
    box-shadow: 0 0 0 0 rgba(255, 77, 79, 0.7);
  }
  50% { 
    background-color: #ff7875; 
    box-shadow: 0 0 0 4px rgba(255, 77, 79, 0);
  }
}

[data-sensitive-highlight] {
  animation: pulse-highlight 2s infinite;
  border-radius: 2px;
}
```

#### 2. 添加边框和阴影
```css
[data-sensitive-highlight] {
  border: 2px solid #ff4d4f;
  box-shadow: 0 0 8px rgba(255, 77, 79, 0.6);
}
```

### 方案二：添加页面滚动导航功能

#### 1. 在统计面板添加"跳转到敏感词"功能
- 在浮窗中列出所有检测到的敏感词
- 点击敏感词可以滚动到页面中对应位置
- 滚动时高亮当前查看的敏感词

#### 2. 添加迷你导航图
在浮窗侧面添加页面缩略图，标记敏感词位置：
```
┌─────────────────┐
│ 敏感词统计      │
│ ┌─────────────┐ │
│ │ ▓░░▓░░░▓░░ │ │  ← 迷你导航图
│ └─────────────┘ │
│                 │
│ 共 5 个敏感词   │
└─────────────────┘
```

### 方案三：添加浏览器通知

当检测到敏感词时，发送浏览器通知：
```typescript
chrome.notifications.create({
  type: 'basic',
  iconUrl: 'icon.png',
  title: '敏感词检测提醒',
  message: `检测到 ${stats.totalCount} 个敏感词，请检查页面内容`
})
```

### 方案四：添加控制台警告

在开发者控制台输出警告信息：
```typescript
console.warn('%c[敏感词检测]', 'color: #ff4d4f; font-weight: bold;', 
  `检测到 ${stats.totalCount} 个敏感词：`)
stats.results.forEach(r => {
  console.warn(`  - "${r.word}" 出现 ${r.count} 次`)
})
```

### 方案五：添加页面遮罩提示

当检测到敏感词时，在页面顶部显示固定提示条：
```
┌─────────────────────────────────────────┐
│ ⚠️ 检测到 5 个敏感词  [查看详情] [忽略]   │  ← 固定在顶部
└─────────────────────────────────────────┘
```

## 推荐实施方案

### 第一阶段：视觉增强（立即实施）
1. 添加脉动动画效果
2. 增强高亮边框和阴影
3. 添加控制台警告输出

### 第二阶段：导航功能
1. 在浮窗中添加敏感词列表
2. 实现点击跳转功能
3. 添加迷你导航图

### 第三阶段：通知系统
1. 添加浏览器通知
2. 添加页面顶部提示条

## 具体修改步骤

### 步骤 1: 修改高亮样式（contents/index.tsx）
修改 `createHighlightElement` 方法，添加动画和增强样式。

### 步骤 2: 添加控制台警告（contents/index.tsx）
在 `scanAndHighlight` 函数中添加 console.warn 输出。

### 步骤 3: 增强浮窗功能（contents/index.tsx）
修改 FloatingPanel 组件，添加敏感词列表和跳转功能。

### 步骤 4: 构建验证
运行 `pnpm build` 确保无错误。

## 预期效果
1. 敏感词高亮更加醒目，有脉动动画效果
2. 用户可以通过控制台查看详细的敏感词信息
3. 可以通过浮窗快速导航到敏感词位置
4. 即使敏感词在不可见区域，用户也能通过导航找到
