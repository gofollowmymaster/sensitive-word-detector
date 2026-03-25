# 多平台分别同步云端词库实施计划

## 需求概述

1. 初始化同步和手动同步都需要依次分别请求预设平台的敏感词
2. 请求云端词库时将平台 key 作为接口的服务商编码参数（supplierCode）传递
3. 预设平台：aplus, cloudboat, yurex, 袋鼠云

## 当前问题

当前 `fetchCloudWords()` 方法一次性获取所有平台的敏感词，没有按平台分别请求。

## 实施步骤

### Phase 1: 更新 CloudSyncService

**文件**: `services/cloud-sync.ts`

修改 `fetchCloudWords()` 方法，添加 `supplierCode` 参数：

```typescript
/**
 * 从云端获取指定平台的敏感词列表
 * @param supplierCode 服务商编码（平台key）
 */
async fetchCloudWordsByPlatform(supplierCode: string): Promise<CloudWord[]> {
  if (!this.apiBaseUrl) {
    throw new Error('API 基础 URL 未配置');
  }

  if (!this.authKey) {
    throw new Error('API 认证密钥未配置');
  }

  const url = `${this.apiBaseUrl}/wiki/blacklist`;
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), SYNC_TIMEOUT);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': this.authKey
      },
      body: JSON.stringify({
        type: ['文本', '链接'],
        supplierCode: supplierCode  // 传递平台key作为服务商编码
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`API 请求失败: ${response.status} ${response.statusText}`);
    }

    const data: AplusResponseWikiBlackListList = await response.json();

    if (data.code !== 0 && data.code !== 200) {
      throw new Error(`API 返回错误: ${data.message}`);
    }

    // 转换云端数据格式
    const cloudWords: CloudWord[] = data.body.list.map(item => ({
      id: item.id,
      keyword: item.keyword,
      supplierCode: item.supplierCode,
      type: item.type
    }));

    return cloudWords;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error('同步超时，请检查网络连接');
      }
      throw error;
    }
    throw new Error('未知错误');
  }
}

/**
 * 同步所有预设平台的敏感词
 * 依次请求每个平台的敏感词并合并结果
 */
async syncAllPlatforms(): Promise<{
  success: boolean;
  totalAdded: number;
  platformResults: Array<{
    platform: string;
    added: number;
    success: boolean;
    error?: string;
  }>;
  message: string;
}> {
  const platforms = ['aplus', 'cloudboat', 'yurex', '袋鼠云'];
  const platformResults: Array<{
    platform: string;
    added: number;
    success: boolean;
    error?: string;
  }> = [];
  
  let totalAdded = 0;
  let hasError = false;

  // 依次请求每个平台的敏感词
  for (const platform of platforms) {
    try {
      const words = await this.fetchCloudWordsByPlatform(platform);
      platformResults.push({
        platform,
        added: words.length,
        success: true
      });
      totalAdded += words.length;
    } catch (error) {
      hasError = true;
      platformResults.push({
        platform,
        added: 0,
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      });
    }
  }

  return {
    success: !hasError,
    totalAdded,
    platformResults,
    message: hasError 
      ? `部分平台同步失败，共成功 ${totalAdded} 个词`
      : `成功同步 ${totalAdded} 个敏感词`
  };
}
```

### Phase 2: 更新 WordStorage

**文件**: `storage/word-storage.ts`

修改 `syncCloudWords()` 方法，支持分别同步各平台：

```typescript
/**
 * 执行云端同步（分别同步各平台）
 * 依次请求每个平台的敏感词，清空旧数据后保存新数据
 */
async syncCloudWords(): Promise<SyncResult> {
  try {
    // 1. 依次同步所有平台
    const result = await cloudSyncService.syncAllPlatforms();
    
    if (!result.success && result.totalAdded === 0) {
      return {
        success: false,
        added: 0,
        deleted: 0,
        message: result.message
      };
    }

    // 2. 收集所有平台的敏感词
    const allCloudWords: CloudWord[] = [];
    for (const platformResult of result.platformResults) {
      if (platformResult.success) {
        const words = await cloudSyncService.fetchCloudWordsByPlatform(platformResult.platform);
        allCloudWords.push(...words);
      }
    }

    // 3. 清空旧的云端数据
    await this.clearCloudWords();

    // 4. 保存新的云端数据
    await this.saveCloudWords(allCloudWords);

    // 5. 更新同步时间
    await this.setLastSyncTime(Date.now());

    return {
      success: result.success,
      added: result.totalAdded,
      deleted: 0,
      message: result.message
    };
  } catch (error) {
    return {
      success: false,
      added: 0,
      deleted: 0,
      message: error instanceof Error ? error.message : '同步失败'
    };
  }
}
```

### Phase 3: 优化同步逻辑避免重复请求

由于 `syncAllPlatforms` 和 `syncCloudWords` 都会调用 API，需要优化避免重复请求：

**方案**：修改 `syncAllPlatforms` 返回词数据，而不是只返回数量

```typescript
async syncAllPlatforms(): Promise<{
  success: boolean;
  totalAdded: number;
  platformResults: Array<{
    platform: string;
    words: CloudWord[];
    success: boolean;
    error?: string;
  }>;
  message: string;
}> {
  const platforms = ['aplus', 'cloudboat', 'yurex', '袋鼠云'];
  const platformResults: Array<{
    platform: string;
    words: CloudWord[];
    success: boolean;
    error?: string;
  }> = [];
  
  let totalAdded = 0;
  let hasError = false;

  // 依次请求每个平台的敏感词
  for (const platform of platforms) {
    try {
      const words = await this.fetchCloudWordsByPlatform(platform);
      platformResults.push({
        platform,
        words,
        success: true
      });
      totalAdded += words.length;
    } catch (error) {
      hasError = true;
      platformResults.push({
        platform,
        words: [],
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      });
    }
  }

  return {
    success: !hasError,
    totalAdded,
    platformResults,
    message: hasError 
      ? `部分平台同步失败，共成功 ${totalAdded} 个词`
      : `成功同步 ${totalAdded} 个敏感词`
  };
}
```

然后 `syncCloudWords` 直接使用返回的词数据：

```typescript
async syncCloudWords(): Promise<SyncResult> {
  try {
    // 1. 依次同步所有平台
    const result = await cloudSyncService.syncAllPlatforms();
    
    if (!result.success && result.totalAdded === 0) {
      return {
        success: false,
        added: 0,
        deleted: 0,
        message: result.message
      };
    }

    // 2. 收集所有平台的敏感词
    const allCloudWords: CloudWord[] = [];
    for (const platformResult of result.platformResults) {
      if (platformResult.success) {
        allCloudWords.push(...platformResult.words);
      }
    }

    // 3. 清空旧的云端数据
    await this.clearCloudWords();

    // 4. 保存新的云端数据
    await this.saveCloudWords(allCloudWords);

    // 5. 更新同步时间
    await this.setLastSyncTime(Date.now());

    return {
      success: result.success,
      added: result.totalAdded,
      deleted: 0,
      message: result.message
    };
  } catch (error) {
    return {
      success: false,
      added: 0,
      deleted: 0,
      message: error instanceof Error ? error.message : '同步失败'
    };
  }
}
```

### Phase 4: 更新选项页面显示各平台同步状态

**文件**: `options/index.tsx`

修改同步状态显示，展示每个平台的同步结果：

```typescript
const handleManualSync = async () => {
  setIsSyncing(true);
  setSyncStatus("正在同步云端词库...");

  try {
    const result = await chrome.runtime.sendMessage({ type: "MANUAL_SYNC_CLOUD" });
    if (result.success) {
      // 显示各平台的同步结果
      const platformDetails = result.platformResults
        ?.filter((p: { success: boolean }) => p.success)
        .map((p: { platform: string; added: number }) => `${p.platform}: ${p.added}个`)
        .join(', ');
      setSyncStatus(`同步成功！${platformDetails || `共 ${result.added} 个词`}`);
      await loadCloudData();
      await loadPlatforms();
      showSaveStatus("云端词库同步成功！");
    } else {
      setSyncStatus(`同步失败：${result.message}`);
    }
  } catch (error) {
    setSyncStatus("同步出错，请检查网络连接");
  } finally {
    setIsSyncing(false);
    setTimeout(() => setSyncStatus(""), 5000);
  }
};
```

### Phase 5: 更新后台脚本处理新的返回格式

**文件**: `background/index.ts`

确保后台脚本的消息处理支持新的返回格式：

```typescript
// 处理手动同步云端词库请求
if (msg.type === "MANUAL_SYNC_CLOUD") {
  wordStorage.syncCloudWords().then(result => {
    sendResponse(result);
  }).catch(error => {
    sendResponse({
      success: false,
      added: 0,
      deleted: 0,
      message: error instanceof Error ? error.message : '同步失败'
    });
  });
  return true;
}
```

## 数据流

```
1. 调用 syncCloudWords()
   ↓
2. 调用 cloudSyncService.syncAllPlatforms()
   ↓
3. 依次请求各平台：
   - POST /wiki/blacklist { supplierCode: "aplus" }
   - POST /wiki/blacklist { supplierCode: "cloudboat" }
   - POST /wiki/blacklist { supplierCode: "yurex" }
   - POST /wiki/blacklist { supplierCode: "袋鼠云" }
   ↓
4. 合并所有平台的词数据
   ↓
5. 清空本地旧云端数据
   ↓
6. 保存新数据到本地存储
   ↓
7. 更新同步时间
```

## 错误处理

- 单个平台同步失败不影响其他平台
- 所有平台都失败时返回失败状态
- 部分平台失败时在消息中提示

## 测试要点

1. 验证每个平台都能正确请求
2. 验证 supplierCode 参数正确传递
3. 验证各平台数据正确合并存储
4. 验证部分平台失败时的处理
5. 验证同步统计信息正确显示
