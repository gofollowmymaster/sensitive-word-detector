# 平台域名绑定功能实施计划

## 需求概述

实现平台与域名的绑定功能：
- 每个平台可以绑定多个域名
- 检测时只检测当前页面域名所绑定的平台的敏感词
- 在 Options 页面提供域名绑定管理界面

## 数据结构修改

### 1. 修改 Platform 类型

```typescript
// types/index.ts
export interface Platform {
  id: string
  name: string
  words: SensitiveWord[]
  enabled: boolean
  domains?: string[]  // 绑定的域名列表，如 ["example.com", "*.example.com"]
}
```

### 2. 添加域名匹配工具函数

```typescript
// utils/domain-matcher.ts
export class DomainMatcher {
  // 检查域名是否匹配（支持通配符 *）
  static matches(domain: string, pattern: string): boolean
  
  // 获取当前页面域名
  static getCurrentDomain(): string
  
  // 查找匹配当前域名的平台
  static findMatchingPlatforms(platforms: Platform[], currentDomain: string): Platform[]
}
```

## 实施步骤

### 步骤 1: 修改类型定义
**文件**: `types/index.ts`
- 在 Platform 接口中添加 domains 字段

### 步骤 2: 创建域名匹配工具
**文件**: `utils/domain-matcher.ts`
- 实现域名匹配逻辑
- 支持通配符匹配（如 `*.example.com` 匹配 `sub.example.com`）

### 步骤 3: 修改存储层
**文件**: `storage/word-storage.ts`
- 添加更新平台域名的方法 `updatePlatformDomains`
- 添加获取匹配当前域名平台的方法 `getPlatformsForDomain`

### 步骤 4: 修改检测引擎
**文件**: `contents/detection-engine.ts`
- 修改 `getAllWordsFromEnabledPlatforms` 逻辑
- 只获取匹配当前域名的平台的敏感词

### 步骤 5: 添加域名管理 UI 组件
**文件**: 
- `options/components/DomainManager.tsx` - 域名管理组件
- 支持添加、删除域名
- 显示已绑定域名列表

### 步骤 6: 修改 PlatformSidebar 组件
**文件**: `options/components/PlatformSidebar.tsx`
- 在平台列表项中显示已绑定域名数量
- 点击平台时显示域名管理区域

### 步骤 7: 更新默认词库
**文件**: `constants/index.ts`
- 为默认平台添加常用域名绑定

## 界面设计

### Options 页面新增区域

```
┌─────────────────────────────────────────────────────┐
│ 平台列表                                             │
│ ┌─────────────────────────────────────────────────┐ │
│ │ 📁 淘宝 (2个域名)          12个词        ×      │ │
│ │ ☁️ 云端平台-Aplus          50个词             │ │
│ └─────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────┤
│ 域名管理                                             │
│ ┌─────────────────────────────────────────────────┐ │
│ │ 当前平台: 淘宝                                    │ │
│ │                                                 │ │
│ │ 已绑定域名:                                      │ │
│ │ • taobao.com                                [删除]│ │
│ │ • *.taobao.com                              [删除]│ │
│ │                                                 │ │
│ │ [输入域名] [添加域名]                            │ │
│ │                                                 │ │
│ │ 💡 提示: 使用 * 作为通配符，如 *.example.com    │ │
│ └─────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

## 关键代码逻辑

### 域名匹配示例

```typescript
// 匹配逻辑
const patterns = ["taobao.com", "*.taobao.com"]
const currentDomain = "item.taobao.com"

// *.taobao.com 应该匹配 item.taobao.com
patterns.some(pattern => DomainMatcher.matches(currentDomain, pattern))
// => true
```

### 检测时过滤逻辑

```typescript
// detection-engine.ts
async function initializeDetection() {
  const currentDomain = DomainMatcher.getCurrentDomain()
  const words = await wordStorage.getWordsForDomain(currentDomain)
  // ... 使用过滤后的词进行检测
}
```

## 预期效果

1. **精准检测**: 只在绑定的域名下检测对应平台的敏感词
2. **灵活配置**: 支持通配符，一个平台可绑定多个域名
3. **向后兼容**: 未绑定域名的平台保持原有行为（全局检测）
4. **用户体验**: 在 Options 页面直观管理域名绑定

## 文件变更清单

| 文件 | 变更类型 | 说明 |
|------|----------|------|
| types/index.ts | 修改 | Platform 添加 domains 字段 |
| utils/domain-matcher.ts | 新增 | 域名匹配工具类 |
| storage/word-storage.ts | 修改 | 添加域名相关方法 |
| contents/detection-engine.ts | 修改 | 按域名过滤平台 |
| options/components/DomainManager.tsx | 新增 | 域名管理组件 |
| options/components/PlatformSidebar.tsx | 修改 | 集成域名管理 |
| constants/index.ts | 修改 | 更新默认词库 |
