# word-matcher.ts 简化计划

## 背景分析

当前是**单平台模式**（当前选择平台是单选），所以：

1. `wordCountMap` 中的 `platformId` 和 `platformName` 不是必须的
2. `DetectionResult` 类型中的 `platformId` 和 `platformName` 在 UI 层（`PanelContent.tsx`）也未被使用
3. 平台信息已经在 `FloatingPanel.tsx` 中通过 `currentPlatformRef.current` 持有

## 优化方案

### 步骤 1: 简化 `DetectionResult` 类型

**文件**: `types/index.ts`

移除 `platformId` 和 `platformName` 字段：

```typescript
// 修改前
export interface DetectionResult {
  word: string
  platformId: string
  platformName: string
  count: number
}

// 修改后
export interface DetectionResult {
  word: string
  count: number
}
```

### 步骤 2: 简化 `word-matcher.ts` 的 wordCountMap

**文件**: `utils/word-matcher.ts`

简化 `wordCountMap` 的 value 类型，移除 `platformId` 和 `platformName`：

```typescript
// 修改前
const wordCountMap = new Map<string, { count: number; platformId: string; platformName: string }>();

// 修改后
const wordCountMap = new Map<string, { count: number }>();
```

简化 `detect` 方法中的逻辑：

```typescript
// 修改前
const key = `${wordInfo.platformId}-${matchedWord}`;
wordCountMap.set(key, {
  count: 1,
  platformId: wordInfo.platformId,
  platformName: wordInfo.platformName
});

// 修改后
const key = matchedWord.toLowerCase();
wordCountMap.set(key, { count: 1 });
```

构建结果时直接使用 matchedWord：

```typescript
// 修改前
wordCountMap.forEach((value, key) => {
  const word = key.split('-').slice(1).join('-');
  results.push({
    word,
    platformId: value.platformId,
    platformName: value.platformName,
    count: value.count
  });
});

// 修改后
wordCountMap.forEach((value, key) => {
  results.push({
    word: key,
    count: value.count
  });
});
```

### 步骤 3: 简化 WordInfo 接口

**文件**: `utils/word-matcher.ts`

由于 `detect` 方法不再需要 `platformId` 和 `platformName`，可以移除 `WordInfo` 接口中的这两个字段：

```typescript
// 修改前
interface WordInfo {
  word: string;
  platformId: string;
  platformName: string;
}

// 修改后
interface WordInfo {
  word: string;
}
```

注意：如果 `platformId` 和 `platformName` 在其他地方没有被使用，可以一并移除。如果有其他地方使用，则保留 `WordInfo` 接口不变，只简化 `detect` 方法内部的 `wordCountMap`。

## 验证

1. 运行 `pnpm build` 确保构建成功
2. 运行 `pnpm prettier --check .` 确保格式正确
