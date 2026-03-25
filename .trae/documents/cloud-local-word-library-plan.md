# 云端+本地敏感词库功能实施计划

## 需求概述

1. 敏感词来源于云端 API (`/wiki/blacklist`)，同时支持本地新增、修改、删除
2. 每次初始化插件时，自动同步云端敏感词库
3. 用户可以在本地修改同步下来的云端数据
4. 在敏感词库管理界面添加手动同步按钮，点击后清空本地云端数据，添加最新数据
5. **注意**：云端词库的 `supplierCode` 字段对应本地的平台字段

## API 规范

### 接口信息
- **URL**: `/wiki/blacklist`
- **方法**: POST
- **Content-Type**: application/json

### 请求参数 (WikiBlackListDto)
```typescript
{
  type: string[];        // 类型，枚举值："文本", "链接"
  supplierCode?: string; // 服务商，可选，枚举值："aplus", "boat", "yurex"
  status?: number;       // 是否启用，可选
}
```

### 响应结构 (AplusResponseWikiBlackListList)
```typescript
{
  code: number;
  message: string;
  body: {
    total: number;
    hasMore: boolean;
    list: WikiBlackListResponseDto[];
  }
}
```

### 黑名单条目 (WikiBlackListResponseDto)
```typescript
{
  id: string;           // ID
  type: string[];       // 类型
  supplierCode: string; // 服务商 (aplus/boat/yurex)
  keyword: string;      // 关键字（敏感词）
}
```

## 数据结构变更

### 1. 云端敏感词类型 (types/index.ts 新增)
```typescript
export interface CloudWord {
  id: string;
  keyword: string;
  supplierCode: string;
  type: string[];
  isCloud: true;  // 标记为云端词
}

export interface LocalWord extends SensitiveWord {
  isCloud?: false;  // 标记为本地词
  cloudId?: string; // 如果是从云端同步的，记录云端ID
}

export interface MergedWord extends SensitiveWord {
  source: 'cloud' | 'local';
  cloudId?: string;
  supplierCode?: string;
}
```

### 2. 存储键值和 API 配置 (constants/index.ts 新增)
```typescript
CLOUD_WORDS: 'cloud_words',        // 云端同步的敏感词
LAST_SYNC_TIME: 'last_sync_time',  // 上次同步时间

// API 配置（从环境变量读取）
export const API_CONFIG = {
  BASE_URL: process.env.PLASMO_PUBLIC_API_BASE_URL || '',
  AUTH_KEY: process.env.PLASMO_PUBLIC_API_AUTH_KEY || '',
  ENDPOINTS: {
    BLACKLIST: '/wiki/blacklist'
  }
} as const;
```

## 实施步骤

### Phase 1: 类型定义和常量更新

**文件**: `types/index.ts`
- 添加 `CloudWord` 接口
- 添加 `CloudWordLibrary` 接口
- 扩展 `SensitiveWord` 接口添加 `source` 和 `cloudId` 字段

**文件**: `constants/index.ts`
- 添加 `CLOUD_WORDS` 存储键
- 添加 `LAST_SYNC_TIME` 存储键
- 添加 `API_CONFIG` 配置对象（从环境变量读取 `PLASMO_PUBLIC_API_BASE_URL` 和 `PLASMO_PUBLIC_API_AUTH_KEY`）

### Phase 2: 云端同步服务

**新建文件**: `services/cloud-sync.ts`
- 创建 `CloudSyncService` 类
- 实现 `fetchCloudWords()` 方法调用 `/wiki/blacklist` API
- 实现 `syncWords()` 方法处理同步逻辑
- 处理分页逻辑（如果 API 支持分页）

```typescript
class CloudSyncService {
  private apiBaseUrl: string;
  private authKey: string;
  
  constructor() {
    this.apiBaseUrl = process.env.PLASMO_PUBLIC_API_BASE_URL || '';
    this.authKey = process.env.PLASMO_PUBLIC_API_AUTH_KEY || '';
  }
  
  async fetchCloudWords(): Promise<CloudWord[]> {
    // POST /wiki/blacklist
    // Header: Authorization: this.authKey
    // 请求体: { type: ["文本", "链接"] }
    // 返回云端词列表
  }
  
  async syncWords(): Promise<{
    success: boolean;
    added: number;
    updated: number;
    deleted: number;
    message: string;
  }> {
    // 1. 获取云端数据
    // 2. 清空本地云端数据（保留本地新增的词）
    // 3. 将云端数据转换为本地格式存储
    // 4. 更新同步时间
  }
}
```

### Phase 3: 存储层扩展

**文件**: `storage/word-storage.ts`

新增方法：
```typescript
// 云端词库管理
async getCloudWords(): Promise<CloudWord[]> 
async saveCloudWords(words: CloudWord[]): Promise<void>
async clearCloudWords(): Promise<void>

// 获取上次同步时间
async getLastSyncTime(): Promise<number | null>
async setLastSyncTime(timestamp: number): Promise<void>

// 合并后的词库获取（云端 + 本地）
async getMergedLibrary(): Promise<WordLibrary>

// 判断一个词是否来自云端
async isCloudWord(wordId: string): Promise<boolean>

// 修改本地词（即使是云端同步的词也可以修改）
async updateWordWithSource(platformId: string, wordId: string, updates: Partial<SensitiveWord>): Promise<void>
```

修改现有方法：
- `getLibrary()` → 改为 `getMergedLibrary()`，合并云端和本地数据
- `getPlatforms()` → 支持按 supplierCode 分组

### Phase 4: 后台脚本自动同步

**文件**: `background/index.ts`

```typescript
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "install") {
    // 首次安装时同步云端词库
    await cloudSyncService.syncWords();
  }
  
  if (details.reason === "update") {
    // 更新时也可以同步
    await cloudSyncService.syncWords();
  }
});

// 添加手动同步的消息处理
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (msg.type === "MANUAL_SYNC_CLOUD") {
    cloudSyncService.syncWords().then(result => {
      sendResponse(result);
    });
    return true;
  }
});
```

### Phase 5: 选项页面更新

**文件**: `options/index.tsx`

新增 UI 组件：
1. **云端词库区域**：
   - 显示上次同步时间
   - 显示云端词库统计（按服务商分组）
   - 手动同步按钮
   - 同步状态提示

2. **本地词库区域**：
   - 保持现有功能
   - 区分显示云端同步的词和本地新增的词
   - 云端词可以编辑（编辑后变为本地词）

新增状态：
```typescript
const [cloudWords, setCloudWords] = useState<CloudWord[]>([]);
const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);
const [isSyncing, setIsSyncing] = useState(false);
const [syncStatus, setSyncStatus] = useState<string>("");
```

新增方法：
```typescript
const handleManualSync = async () => {
  setIsSyncing(true);
  setSyncStatus("正在同步...");
  
  try {
    const result = await chrome.runtime.sendMessage({ type: "MANUAL_SYNC_CLOUD" });
    if (result.success) {
      setSyncStatus(`同步成功！新增 ${result.added} 个词`);
      await loadCloudWords();
    } else {
      setSyncStatus(`同步失败：${result.message}`);
    }
  } catch (error) {
    setSyncStatus("同步出错，请检查网络");
  } finally {
    setIsSyncing(false);
  }
};
```

### Phase 6: Popup 更新

**文件**: `popup/index.tsx`

- 保持现有平台选择逻辑
- 平台列表现在包含云端同步的平台（按 supplierCode 分组）
- 显示词库来源信息（云端/本地）

### Phase 7: 内容脚本适配

**文件**: `contents/index.tsx`

- 使用 `getMergedLibrary()` 获取合并后的词库
- 无需其他修改，检测逻辑保持不变

## 数据流设计

### 云端同步流程
```
1. 调用 /wiki/blacklist API
2. 获取云端词列表
3. 清空本地存储的云端词（保留本地新增的词）
4. 将云端词转换为本地格式，标记 source='cloud'
5. 按 supplierCode 分组存储到对应平台
6. 更新同步时间
```

### 词库合并规则
```
获取词库时：
1. 读取云端同步的词（source='cloud'）
2. 读取本地新增的词（source='local' 或未标记）
3. 按 supplierCode 分组为平台
4. 同一平台下，本地词覆盖云端词（如果ID相同）
5. 返回合并后的词库
```

### 编辑云端词
```
1. 用户编辑云端同步的词
2. 修改内容保存到本地存储
3. 标记 source='local'，保留 cloudId
4. 下次同步时，该词不会被覆盖（因为已变为本地词）
```

## 界面设计

### 选项页面 - 云端词库区域
```
┌─────────────────────────────────────────────────────┐
│  云端词库管理                                        │
├─────────────────────────────────────────────────────┤
│  上次同步: 2024-01-15 10:30:00                      │
│                                                     │
│  云端词统计:                                         │
│  • Aplus: 150 个词                                  │
│  • Boat: 80 个词                                    │
│  • Yurex: 120 个词                                  │
│                                                     │
│  [🔄 手动同步云端词库]                               │
│  同步将清空本地云端数据并获取最新数据                  │
└─────────────────────────────────────────────────────┘
```

### 选项页面 - 本地词库区域（修改）
```
敏感词列表（显示来源标识）
┌─────────────────────────────────────────────────────┐
│  ☁️ 敏感词A                    [编辑] [删除]        │  ← 云端词
│     来源: 云端 (Aplus)                               │
├─────────────────────────────────────────────────────┤
│  📝 敏感词B (已编辑)           [编辑] [删除]        │  ← 本地编辑的云端词
│     来源: 本地 (原云端)                              │
├─────────────────────────────────────────────────────┤
│  📝 敏感词C                    [编辑] [删除]        │  ← 本地新增词
│     来源: 本地                                       │
└─────────────────────────────────────────────────────┘
```

## 错误处理

1. **API 调用失败**：
   - 显示错误提示
   - 保留现有本地数据
   - 记录错误日志

2. **网络超时**：
   - 设置 30 秒超时
   - 超时后提示用户检查网络

3. **数据格式错误**：
   - 验证 API 返回数据
   - 格式错误时提示同步失败

## 配置项

在 `.env` 文件中添加：
```
# API 基础 URL（用于云端敏感词同步）
PLASMO_PUBLIC_API_BASE_URL=https://api.example.com

# 云端 API 认证密钥（固定认证 key，通过 Authorization Header 传递）
PLASMO_PUBLIC_API_AUTH_KEY=your-auth-key-here
```

### 认证方式
- 认证信息通过 `Authorization` Header 字段传递
- 使用固定认证 key，配置在环境变量中
- 请求时自动添加到请求头：`Authorization: your-auth-key-here`

### 环境变量文件更新

**文件**: `.env`
```
# API 基础 URL（用于云端敏感词同步）
PLASMO_PUBLIC_API_BASE_URL=https://aplus.aplnk.com/aplus-sql-service

# 云端 API 认证密钥（固定认证 key）
PLASMO_PUBLIC_API_AUTH_KEY=your-auth-key-here

# 其他配置
PLASMO_PUBLIC_SHIP_NAME=ncc-1701
PLASMO_PUBLIC_SHIELD_FREQUENCY=147
PLASMO_PUBLIC_SITE_URL=https://www.plasmo.com
```

## 测试要点

1. 首次安装自动同步
2. 手动同步功能
3. 云端词编辑后变为本地词
4. 同步后本地新增词保留
5. 网络异常处理
6. 按 supplierCode 正确分组
