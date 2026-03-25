# 修复重置默认词库未清空本地存储敏感词问题计划

## 问题描述
重置默认词库没有清空本地 stage 存储的敏感词。

## 问题分析

### 当前 resetToDefault 实现
```typescript
async resetToDefault(): Promise<void> {
  await this.saveLibrary(DEFAULT_WORD_LIBRARY)
  await this.clearCloudWords()
  await this.setDetectionEnabled(true)
}
```

### 存储的数据类型
目前存储层管理以下几类数据：
1. **本地词库** (`WORD_LIBRARY`) - 通过 `saveLibrary(DEFAULT_WORD_LIBRARY)` 重置 ✓
2. **云端词库** (`CLOUD_WORDS`) - 通过 `clearCloudWords()` 清空 ✓
3. **检测开关** (`DETECTION_ENABLED`) - 通过 `setDetectionEnabled(true)` 重置 ✓
4. **云端平台的本地扩展词** (`CLOUD_PLATFORM_LOCAL_WORDS`) - **未清空** ✗
5. **上次同步时间** (`LAST_SYNC_TIME`) - **未清空** ✗

### 问题点
`resetToDefault()` 方法没有调用 `clearAllCloudPlatformLocalWords()` 方法来清空云端平台的本地扩展词。

## 解决方案

修改 `resetToDefault()` 方法，添加对以下存储的清空：
1. 云端平台的本地扩展词 (`CLOUD_PLATFORM_LOCAL_WORDS`)
2. 上次同步时间 (`LAST_SYNC_TIME`)

## 修改步骤

### 步骤 1: 修改 storage/word-storage.ts
修改 `resetToDefault()` 方法：

```typescript
async resetToDefault(): Promise<void> {
  await this.saveLibrary(DEFAULT_WORD_LIBRARY)
  await this.clearCloudWords()
  await this.clearAllCloudPlatformLocalWords()  // 新增：清空云端平台的本地扩展词
  await this.setLastSyncTime(null)  // 新增：清空上次同步时间
  await this.setDetectionEnabled(true)
}
```

### 步骤 2: 验证修复
- 构建项目
- 测试重置功能：
  1. 向云端平台添加本地敏感词
  2. 执行同步获取云端词库
  3. 点击"重置默认词库"
  4. 验证云端平台的本地扩展词已被清空
  5. 验证上次同步时间已被清空

## 预期结果
1. 重置默认词库后，所有本地存储的敏感词（包括云端平台的本地扩展词）都被清空
2. 云端词库和同步时间也被清空
3. 词库恢复到初始默认状态
