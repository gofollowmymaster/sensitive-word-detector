# 修复 Popup 平台选择不生效问题计划

## 问题描述
在 popup 中选择检测平台不生效。

## 问题分析

### 根本原因
`togglePlatform()` 方法只操作本地词库 (`getLibrary()`)，但云端平台（ID 以 `cloud-` 开头）的数据是通过 `getMergedLibrary()` 合并生成的，不在本地词库中。

### 代码分析

**popup/index.tsx 中的选择逻辑：**
```typescript
const handleSelectChange = async (platformId: string) => {
  // 先禁用所有平台
  for (const p of platforms) {
    if (p.enabled) {
      await wordStorage.togglePlatform(p.id)  // 这里调用 togglePlatform
    }
  }
  // 如果选择了新平台，启用它
  if (platformId) {
    await wordStorage.togglePlatform(platformId)  // 这里调用 togglePlatform
  }
}
```

**storage/word-storage.ts 中的 togglePlatform：**
```typescript
async togglePlatform(platformId: string): Promise<boolean> {
  const library = await this.getLibrary()  // 只获取本地词库！
  const platform = library.platforms.find((p) => p.id === platformId)
  if (!platform) {
    throw new Error("Platform not found")  // 云端平台会在这里报错
  }
  platform.enabled = !platform.enabled
  await this.saveLibrary(library)
  return platform.enabled
}
```

### 问题点
1. 云端平台的 ID 格式为 `cloud-{supplierCode}`（如 `cloud-aplus`）
2. 云端平台数据存储在 `CLOUD_WORDS` 和 `CLOUD_PLATFORM_LOCAL_WORDS` 中
3. `getLibrary()` 只返回本地词库，不包含云端平台
4. 所以 `togglePlatform('cloud-aplus')` 会抛出 "Platform not found" 错误

## 解决方案

### 方案：修改 togglePlatform 方法支持云端平台

修改 `togglePlatform()` 方法，使其能够处理云端平台的启用状态：

1. **判断平台类型**：检查 platformId 是否以 `cloud-` 开头
2. **云端平台处理**：
   - 从 `cloud-{supplierCode}` 中提取 supplierCode
   - 在本地词库中查找或创建对应的平台记录（用于存储 enabled 状态）
   - 或者使用单独的存储键存储云端平台的启用状态
3. **本地平台处理**：保持原有逻辑

### 具体实现

**修改 storage/word-storage.ts：**

```typescript
async togglePlatform(platformId: string): Promise<boolean> {
  // 判断是否为云端平台
  if (platformId.startsWith('cloud-')) {
    return this.toggleCloudPlatform(platformId)
  }
  
  // 本地平台保持原有逻辑
  const library = await this.getLibrary()
  const platform = library.platforms.find((p) => p.id === platformId)
  if (!platform) {
    throw new Error("Platform not found")
  }
  platform.enabled = !platform.enabled
  await this.saveLibrary(library)
  return platform.enabled
}

/**
 * 切换云端平台的启用状态
 * 云端平台的启用状态存储在本地词库中，使用对应的本地平台记录
 */
private async toggleCloudPlatform(platformId: string): Promise<boolean> {
  const supplierCode = platformId.replace('cloud-', '')
  const library = await this.getLibrary()
  
  // 查找是否已有对应的本地平台记录
  let localPlatform = library.platforms.find(
    (p) => p.name.toLowerCase() === supplierCode.toLowerCase()
  )
  
  if (!localPlatform) {
    // 创建本地平台记录用于存储启用状态
    localPlatform = {
      id: Date.now().toString(),
      name: this.getSupplierDisplayName(supplierCode),
      enabled: false,
      words: []
    }
    library.platforms.push(localPlatform)
  }
  
  // 切换启用状态
  localPlatform.enabled = !localPlatform.enabled
  await this.saveLibrary(library)
  return localPlatform.enabled
}
```

## 修改步骤

### 步骤 1: 修改 storage/word-storage.ts
- 修改 `togglePlatform()` 方法，支持云端平台
- 添加 `toggleCloudPlatform()` 私有方法

### 步骤 2: 验证修复
- 构建项目
- 测试 popup 中选择云端平台是否正常启用/禁用

## 预期结果
1. 在 popup 中选择云端平台（如 Aplus、云舟）能够正常启用
2. 选择本地平台也能正常启用
3. 切换平台时，之前的平台会被禁用，新平台被启用
