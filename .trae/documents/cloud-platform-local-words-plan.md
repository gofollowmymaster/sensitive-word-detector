# 云端平台支持本地添加敏感词功能计划

## 需求描述
云端平台词库也需要支持在本地添加敏感词，但需要有字段标识其是本地的。

## 现状分析

### 当前数据结构
1. **SensitiveWord** 接口已有 `source` 字段：
   - `source: "cloud" | "local"` - 标识词的来源
   - `cloudId?: string` - 云端词的原始ID
   - `supplierCode?: string` - 供应商代码

2. **Platform** 结构：
   - 云端平台 ID 格式：`cloud-{supplierCode}`（如 `cloud-aplus`）
   - 本地平台 ID 格式：普通字符串（如时间戳）

3. **当前逻辑**：
   - `getMergedLibrary()` 合并云端和本地词库
   - 云端平台只显示从云端同步的词
   - 本地添加的词只能添加到本地平台

## 问题点

当前云端平台的词存储在 `CloudWordsBySupplier` 结构中，与本地词库是分开存储的。要实现云端平台支持本地添加词，需要：

1. 区分云端平台中的"云端词"和"本地添加词"
2. 本地添加的词需要持久化存储，不能只在内存中
3. 同步云端数据时，不能覆盖本地添加的词

## 解决方案

### 方案：扩展本地词库结构，支持按平台存储本地添加的词

#### 1. 修改类型定义

**新增类型**（`types/index.ts`）：
```typescript
// 云端平台的本地扩展词库
export interface CloudPlatformLocalWords {
  [platformId: string]: SensitiveWord[]  // key: cloud-{supplierCode}
}
```

#### 2. 修改存储层（`storage/word-storage.ts`）

**新增常量**：
```typescript
export const STORAGE_KEYS = {
  // ... 原有常量
  CLOUD_PLATFORM_LOCAL_WORDS: "cloudPlatformLocalWords"  // 云端平台的本地词
}
```

**新增方法**：
- `getCloudPlatformLocalWords(platformId: string): Promise<SensitiveWord[]>` - 获取指定云端平台的本地词
- `addWordToCloudPlatform(platformId: string, word: string, description?: string): Promise<SensitiveWord>` - 向云端平台添加本地词
- `updateWordInCloudPlatform(platformId: string, wordId: string, updates: Partial<SensitiveWord>): Promise<void>` - 更新云端平台的本地词
- `deleteWordFromCloudPlatform(platformId: string, wordId: string): Promise<void>` - 删除云端平台的本地词

**修改 `getMergedLibrary()`**：
- 合并云端平台的词时，同时加载该平台的本地添加词
- 本地添加的词 `source` 标记为 `"local"`

#### 3. 修改界面层（`options/index.tsx`）

**修改添加敏感词逻辑**：
- 移除"云端平台不支持直接添加敏感词"的限制
- 向云端平台添加词时，调用 `addWordToCloudPlatform` 方法
- 本地添加的词显示来源标识

**修改敏感词列表显示**：
- 云端平台的敏感词列表显示所有词（云端同步的 + 本地添加的）
- 通过 `source` 字段区分来源
- 云端同步的词显示 ☁️，本地添加的词显示 📝

#### 4. 修改同步逻辑

**修改 `syncCloudWords()`**：
- 同步云端数据时，只更新云端词，不删除本地添加的词
- 需要识别哪些词是本地添加的（通过 `source !== "cloud"`）

## 具体修改步骤

### 步骤 1: 修改类型定义
- 文件：`types/index.ts`
- 添加 `CloudPlatformLocalWords` 接口

### 步骤 2: 修改常量定义
- 文件：`constants/index.ts`
- 添加 `CLOUD_PLATFORM_LOCAL_WORDS` 存储键

### 步骤 3: 修改存储层
- 文件：`storage/word-storage.ts`
- 添加云端平台本地词的相关方法
- 修改 `getMergedLibrary()` 合并逻辑
- 修改 `syncCloudWords()` 同步逻辑

### 步骤 4: 修改界面层
- 文件：`options/index.tsx`
- 移除云端平台添加限制
- 更新添加词逻辑
- 优化敏感词列表显示

### 步骤 5: 构建验证
- 运行 `pnpm build` 确保无错误
- 测试功能：
  1. 同步云端词库
  2. 向云端平台添加本地词
  3. 编辑/删除云端平台的本地词
  4. 重新同步云端词库，验证本地词不被覆盖

## 数据结构示例

### 同步后云端平台的数据结构

```typescript
// 云端存储 (STORAGE_KEYS.CLOUD_WORDS)
{
  "aplus": [
    { id: "1", keyword: "敏感词1", supplierCode: "aplus", type: ["文本"] },
    { id: "2", keyword: "敏感词2", supplierCode: "aplus", type: ["链接"] }
  ]
}

// 本地扩展存储 (STORAGE_KEYS.CLOUD_PLATFORM_LOCAL_WORDS)
{
  "cloud-aplus": [
    { id: "local-123", word: "本地添加词1", source: "local", description: "测试" },
    { id: "local-456", word: "本地添加词2", source: "local" }
  ]
}

// 合并后的平台数据
{
  id: "cloud-aplus",
  name: "Aplus",
  words: [
    { id: "cloud-1", word: "敏感词1", source: "cloud", cloudId: "1", supplierCode: "aplus" },
    { id: "cloud-2", word: "敏感词2", source: "cloud", cloudId: "2", supplierCode: "aplus" },
    { id: "local-123", word: "本地添加词1", source: "local", description: "测试" },
    { id: "local-456", word: "本地添加词2", source: "local" }
  ]
}
```

## 预期结果

1. 云端平台（如 Aplus、云舟等）可以添加本地敏感词
2. 本地添加的词有明确的 `source: "local"` 标识
3. 重新同步云端词库时，本地添加的词不会被覆盖
4. 界面清晰区分云端词（☁️）和本地词（📝）
