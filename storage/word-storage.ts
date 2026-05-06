import { DEFAULT_WORD_LIBRARY, STORAGE_KEYS } from "~constants"
import { cloudSyncService } from "~services/cloud-sync"
import type {
  CloudPlatformLocalWords,
  CloudWord,
  CloudWordsBySupplier,
  DetectionSettings,
  Platform,
  SensitiveWord,
  SensitiveWordSeverity,
  SyncResult,
  WordLibrary
} from "~types"
import { DomainMatcher } from "~utils/domain-matcher"

class WordStorage {
  // ==================== 原有方法 ====================

  private normalizeSeverity(
    word: Partial<SensitiveWord> & {
      keyword?: string
      severity?: SensitiveWordSeverity
    }
  ): SensitiveWordSeverity {
    if (word.severity === "high" || word.severity === "normal") {
      return word.severity
    }

    if (word.source === "cloud" || word.cloudId) {
      return "high"
    }

    return "normal"
  }

  private normalizeSensitiveWord(
    word: Partial<SensitiveWord> & { keyword?: string }
  ): SensitiveWord {
    return {
      ...word,
      id: word.id || `migrated-${Date.now()}`,
      word: word.word || word.keyword || "",
      enabled: word.enabled ?? true,
      severity: this.normalizeSeverity(word)
    }
  }

  private isWordEnabled(word: SensitiveWord): boolean {
    return word.enabled ?? true
  }

  private normalizePlatform(
    platform: Omit<Platform, "words"> & {
      words?: Array<Partial<SensitiveWord> & { keyword?: string }>
    }
  ): Platform {
    return {
      ...platform,
      words: (platform.words || []).map((word) =>
        this.normalizeSensitiveWord(word)
      )
    }
  }

  private normalizeCloudWord(
    word: Partial<CloudWord> & {
      word?: string
      text?: string
      name?: string
    }
  ): CloudWord {
    return {
      ...word,
      id: word.id || `cloud-${Date.now()}`,
      keyword: word.keyword || word.word || word.text || word.name || "",
      supplierCode: word.supplierCode || "unknown",
      type: word.type || [],
      severity: word.severity === "normal" ? "normal" : "high"
    }
  }

  async getLibrary(): Promise<WordLibrary> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.WORD_LIBRARY)
    const storedLibrary = result[STORAGE_KEYS.WORD_LIBRARY] as
      | WordLibrary
      | undefined

    if (!storedLibrary) {
      return DEFAULT_WORD_LIBRARY
    }

    const mergedPlatforms = storedLibrary.platforms.map((platform) => {
      const normalizedPlatform = this.normalizePlatform(platform)
      const defaultPlatform = DEFAULT_WORD_LIBRARY.platforms.find(
        (p) => p.id === platform.id
      )

      if (defaultPlatform?.domains && !normalizedPlatform.domains) {
        return { ...normalizedPlatform, domains: defaultPlatform.domains }
      }

      return normalizedPlatform
    })

    const missingDefaultPlatforms = DEFAULT_WORD_LIBRARY.platforms
      .filter(
        (defaultPlatform) =>
          !mergedPlatforms.some(
            (platform) => platform.id === defaultPlatform.id
          )
      )
      .map((platform) => this.normalizePlatform(platform))

    return {
      ...storedLibrary,
      platforms: [...mergedPlatforms, ...missingDefaultPlatforms]
    }
  }

  async saveLibrary(library: WordLibrary): Promise<void> {
    await chrome.storage.local.set({
      [STORAGE_KEYS.WORD_LIBRARY]: library
    })
  }

  async getPlatforms(): Promise<Platform[]> {
    const library = await this.getMergedLibrary()
    return library.platforms
  }

  async getPlatformById(platformId: string): Promise<Platform | null> {
    if (!platformId) {
      return null
    }

    const platforms = await this.getPlatforms()
    return platforms.find((platform) => platform.id === platformId) || null
  }

  async getCurrentPlatformId(): Promise<string | null> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.CURRENT_PLATFORM)
    return result[STORAGE_KEYS.CURRENT_PLATFORM] || null
  }

  async setCurrentPlatformId(platformId: string | null): Promise<void> {
    if (platformId) {
      await chrome.storage.local.set({
        [STORAGE_KEYS.CURRENT_PLATFORM]: platformId
      })
      return
    }

    await chrome.storage.local.remove(STORAGE_KEYS.CURRENT_PLATFORM)
  }

  async getCurrentPlatform(): Promise<Platform | null> {
    const platformId = await this.getCurrentPlatformId()
    return this.getPlatformById(platformId || "")
  }

  async findMatchingPlatformByDomain(domain: string): Promise<Platform | null> {
    const platforms = await this.getPlatforms()
    const [platform] = DomainMatcher.findMatchingPlatforms(platforms, domain)
    return platform || null
  }

  async resolveActivePlatform(currentDomain: string): Promise<Platform | null> {
    const autoSwitchByDomain = await this.isAutoSwitchByDomainEnabled()

    if (autoSwitchByDomain) {
      return this.findMatchingPlatformByDomain(currentDomain)
    }

    return this.getCurrentPlatform()
  }

  async getEnabledPlatforms(): Promise<Platform[]> {
    const platforms = await this.getPlatforms()
    return platforms.filter((p) => p.enabled)
  }

  async addPlatform(name: string): Promise<Platform> {
    const library = await this.getLibrary()
    const newPlatform: Platform = {
      id: Date.now().toString(),
      name,
      words: [],
      enabled: false
    }
    library.platforms.push(newPlatform)
    await this.saveLibrary(library)
    return newPlatform
  }

  async updatePlatform(
    platformId: string,
    updates: Partial<Platform>
  ): Promise<void> {
    const library = await this.getLibrary()
    const index = library.platforms.findIndex((p) => p.id === platformId)
    if (index !== -1) {
      library.platforms[index] = { ...library.platforms[index], ...updates }
      await this.saveLibrary(library)
    }
  }

  async deletePlatform(platformId: string): Promise<void> {
    const library = await this.getLibrary()
    library.platforms = library.platforms.filter((p) => p.id !== platformId)
    await this.saveLibrary(library)
  }

  async addWord(
    platformId: string,
    word: string,
    severity: SensitiveWordSeverity = "normal"
  ): Promise<SensitiveWord> {
    const library = await this.getLibrary()
    const platform = library.platforms.find((p) => p.id === platformId)
    if (!platform) {
      throw new Error("Platform not found")
    }
    const newWord: SensitiveWord = {
      id: Date.now().toString(),
      word,
      enabled: true,
      source: "local",
      severity
    }
    platform.words.push(newWord)
    await this.saveLibrary(library)
    return newWord
  }

  async updateWord(
    platformId: string,
    wordId: string,
    updates: Partial<SensitiveWord>
  ): Promise<void> {
    const library = await this.getLibrary()
    const platform = library.platforms.find((p) => p.id === platformId)
    if (!platform) {
      throw new Error("Platform not found")
    }
    const index = platform.words.findIndex((w) => w.id === wordId)
    if (index !== -1) {
      // 如果原本是云端词，编辑后变为本地词
      const updatedWord = {
        ...platform.words[index],
        ...updates,
        source: "local" as const
      }
      platform.words[index] = updatedWord
      await this.saveLibrary(library)
    }
  }

  async deleteWord(platformId: string, wordId: string): Promise<void> {
    const library = await this.getLibrary()
    const platform = library.platforms.find((p) => p.id === platformId)
    if (!platform) {
      throw new Error("Platform not found")
    }
    platform.words = platform.words.filter((w) => w.id !== wordId)
    await this.saveLibrary(library)
  }

  async toggleWordEnabled(
    platformId: string,
    wordId: string,
    enabled: boolean
  ): Promise<void> {
    const library = await this.getLibrary()
    const platform = library.platforms.find((p) => p.id === platformId)
    if (!platform) {
      throw new Error("Platform not found")
    }

    const index = platform.words.findIndex((word) => word.id === wordId)
    if (index === -1) {
      throw new Error("Word not found")
    }

    platform.words[index] = {
      ...platform.words[index],
      enabled
    }

    await this.saveLibrary(library)
  }

  async togglePlatform(platformId: string): Promise<boolean> {
    // 判断是否为云端平台
    if (platformId.startsWith("cloud-")) {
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
    const supplierCode = platformId.replace("cloud-", "")
    const library = await this.getLibrary()

    // 查找是否已有对应的本地平台记录
    let localPlatform = library.platforms.find(
      (p) =>
        p.name.toLowerCase() === supplierCode.toLowerCase() ||
        p.name === this.getSupplierDisplayName(supplierCode)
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

  async getAllWordsFromEnabledPlatforms(): Promise<
    { word: string; platformId: string; platformName: string }[]
  > {
    const detectionEnabled = await this.isDetectionEnabled()
    if (!detectionEnabled) {
      return []
    }
    const platforms = await this.getEnabledPlatforms()
    const words: { word: string; platformId: string; platformName: string }[] =
      []
    for (const platform of platforms) {
      for (const word of platform.words) {
        if (!this.isWordEnabled(word)) {
          continue
        }

        words.push({
          word: word.word,
          platformId: platform.id,
          platformName: platform.name
        })
      }
    }
    return words
  }

  /**
   * 获取匹配指定域名的平台的敏感词
   * 只返回第一个匹配平台的词（一个域名只匹配一个平台）
   * 注意：从所有平台中查找，不限于已启用的平台（域名匹配优先级高于手动启用）
   * @param domain 域名
   */
  async getWordsForDomain(
    domain: string
  ): Promise<{ word: string; platformId: string; platformName: string }[]> {
    const detectionEnabled = await this.isDetectionEnabled()
    if (!detectionEnabled) {
      return []
    }

    // 从所有平台中查找匹配域名的平台（不限于已启用的）
    const platforms = await this.getPlatforms()
    const matchingPlatforms = DomainMatcher.findMatchingPlatforms(
      platforms,
      domain
    )

    // 只取第一个匹配的平台
    const firstMatchingPlatform = matchingPlatforms[0]
    if (!firstMatchingPlatform) {
      return []
    }

    const words: { word: string; platformId: string; platformName: string }[] =
      []
    for (const word of firstMatchingPlatform.words) {
      if (!this.isWordEnabled(word)) {
        continue
      }

      words.push({
        word: word.word,
        platformId: firstMatchingPlatform.id,
        platformName: firstMatchingPlatform.name
      })
    }
    return words
  }

  /**
   * 更新平台的域名绑定
   * @param platformId 平台ID
   * @param domains 域名列表
   */
  async updatePlatformDomains(
    platformId: string,
    domains: string[]
  ): Promise<void> {
    const library = await this.getLibrary()
    const index = library.platforms.findIndex((p) => p.id === platformId)
    if (index !== -1) {
      // 标准化并去重域名
      const normalizedDomains = [
        ...new Set(
          domains
            .map((d) => DomainMatcher.formatDomain(d))
            .filter((d) => d && DomainMatcher.isValidDomain(d))
        )
      ]
      library.platforms[index].domains = normalizedDomains
      await this.saveLibrary(library)
    }
  }

  /**
   * 向平台添加域名
   * @param platformId 平台ID
   * @param domain 域名
   */
  async addDomainToPlatform(
    platformId: string,
    domain: string
  ): Promise<boolean> {
    if (!DomainMatcher.isValidDomain(domain)) {
      return false
    }

    const library = await this.getLibrary()
    const platform = library.platforms.find((p) => p.id === platformId)
    if (!platform) return false

    const normalizedDomain = DomainMatcher.formatDomain(domain)
    const currentDomains = platform.domains || []

    // 检查是否已存在
    if (currentDomains.includes(normalizedDomain)) {
      return false
    }

    platform.domains = [...currentDomains, normalizedDomain]
    await this.saveLibrary(library)
    return true
  }

  /**
   * 从平台移除域名
   * @param platformId 平台ID
   * @param domain 域名
   */
  async removeDomainFromPlatform(
    platformId: string,
    domain: string
  ): Promise<void> {
    const library = await this.getLibrary()
    const platform = library.platforms.find((p) => p.id === platformId)
    if (!platform || !platform.domains) return

    const normalizedDomain = DomainMatcher.formatDomain(domain)
    platform.domains = platform.domains.filter((d) => d !== normalizedDomain)
    await this.saveLibrary(library)
  }

  async isDetectionEnabled(): Promise<boolean> {
    const result = await chrome.storage.local.get(
      STORAGE_KEYS.DETECTION_ENABLED
    )
    return result[STORAGE_KEYS.DETECTION_ENABLED] ?? true
  }

  async setDetectionEnabled(enabled: boolean): Promise<void> {
    await chrome.storage.local.set({
      [STORAGE_KEYS.DETECTION_ENABLED]: enabled
    })
  }

  async isApiDetectionEnabled(): Promise<boolean> {
    const result = await chrome.storage.local.get(
      STORAGE_KEYS.API_DETECTION_ENABLED
    )
    return result[STORAGE_KEYS.API_DETECTION_ENABLED] ?? false
  }

  async setApiDetectionEnabled(enabled: boolean): Promise<void> {
    await chrome.storage.local.set({
      [STORAGE_KEYS.API_DETECTION_ENABLED]: enabled
    })
  }

  async isAutoSwitchByDomainEnabled(): Promise<boolean> {
    const result = await chrome.storage.local.get(
      STORAGE_KEYS.AUTO_SWITCH_BY_DOMAIN
    )
    return result[STORAGE_KEYS.AUTO_SWITCH_BY_DOMAIN] ?? false
  }

  async setAutoSwitchByDomainEnabled(enabled: boolean): Promise<void> {
    await chrome.storage.local.set({
      [STORAGE_KEYS.AUTO_SWITCH_BY_DOMAIN]: enabled
    })
  }

  async getDetectionSettings(): Promise<DetectionSettings> {
    const [apiDetectionEnabled, autoSwitchByDomain, caseSensitive] =
      await Promise.all([
        this.isApiDetectionEnabled(),
        this.isAutoSwitchByDomainEnabled(),
        this.isCaseSensitive()
      ])

    return {
      apiDetectionEnabled,
      autoSwitchByDomain,
      caseSensitive
    }
  }

  async isCaseSensitive(): Promise<boolean> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.CASE_SENSITIVE)
    return result[STORAGE_KEYS.CASE_SENSITIVE] ?? false
  }

  async setCaseSensitive(enabled: boolean): Promise<void> {
    await chrome.storage.local.set({
      [STORAGE_KEYS.CASE_SENSITIVE]: enabled
    })
  }

  async resetToDefault(): Promise<void> {
    await this.saveLibrary(DEFAULT_WORD_LIBRARY)
    await this.clearCloudWords()
    await this.clearAllCloudPlatformLocalWords()
    await this.setLastSyncTime(null)
    await this.setCurrentPlatformId(null)
    await this.setDetectionEnabled(true)
    await this.setApiDetectionEnabled(false)
    await this.setAutoSwitchByDomainEnabled(false)
    await this.setCaseSensitive(false)
  }

  // ==================== 云端词库管理 ====================

  /**
   * 获取云端同步的敏感词（按供应商分组）
   */
  async getCloudWordsBySupplier(): Promise<CloudWordsBySupplier> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.CLOUD_WORDS)
    const wordsBySupplier = result[STORAGE_KEYS.CLOUD_WORDS] || {}

    return Object.fromEntries(
      Object.entries(wordsBySupplier).map(([supplierCode, words]) => [
        supplierCode,
        (words as Array<Partial<CloudWord> & { word?: string }>).map((word) =>
          this.normalizeCloudWord(word)
        )
      ])
    )
  }

  /**
   * 获取所有云端敏感词（平铺数组）
   */
  async getCloudWords(): Promise<CloudWord[]> {
    const wordsBySupplier = await this.getCloudWordsBySupplier()
    return Object.values(wordsBySupplier).flat()
  }

  /**
   * 保存云端敏感词（按供应商分组）
   */
  async saveCloudWordsBySupplier(
    wordsBySupplier: CloudWordsBySupplier
  ): Promise<void> {
    await chrome.storage.local.set({
      [STORAGE_KEYS.CLOUD_WORDS]: wordsBySupplier
    })
  }

  /**
   * 保存云端敏感词（平铺数组，自动按供应商分组）
   */
  async saveCloudWords(words: CloudWord[]): Promise<void> {
    const wordsBySupplier: CloudWordsBySupplier = {}
    for (const word of words) {
      const supplier = word.supplierCode || "unknown"
      if (!wordsBySupplier[supplier]) {
        wordsBySupplier[supplier] = []
      }
      wordsBySupplier[supplier].push(word)
    }
    await this.saveCloudWordsBySupplier(wordsBySupplier)
  }

  /**
   * 清空云端敏感词
   */
  async clearCloudWords(): Promise<void> {
    await chrome.storage.local.remove(STORAGE_KEYS.CLOUD_WORDS)
  }

  /**
   * 获取上次同步时间
   */
  async getLastSyncTime(): Promise<number | null> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.LAST_SYNC_TIME)
    return result[STORAGE_KEYS.LAST_SYNC_TIME] || null
  }

  /**
   * 设置上次同步时间
   */
  async setLastSyncTime(timestamp: number): Promise<void> {
    await chrome.storage.local.set({
      [STORAGE_KEYS.LAST_SYNC_TIME]: timestamp
    })
  }

  /**
   * 供应商代码到显示名称的映射
   */
  private getSupplierDisplayName(supplierCode: string): string {
    const nameMap: Record<string, string> = {
      aplus: "Aplus",
      boat: "云舟",
      yurex: "Yurex",
      袋鼠云: "袋鼠云"
    }
    return nameMap[supplierCode] || supplierCode
  }

  /**
   * 获取合并后的词库（本地 + 云端）
   * 云端词已按供应商分组存储，直接转换为平台
   */
  async getMergedLibrary(): Promise<WordLibrary> {
    const localLibrary = await this.getLibrary()
    const wordsBySupplier = await this.getCloudWordsBySupplier()
    const cloudPlatformLocalWords = await this.getAllCloudPlatformLocalWords()
    const suppliers = Object.keys(wordsBySupplier)

    // 创建新的平台列表
    const mergedPlatforms: Platform[] = []

    // 1. 添加云端平台
    for (const supplierCode of suppliers) {
      const words = wordsBySupplier[supplierCode]
      if (!words || words.length === 0) continue

      // 查找是否已有对应的本地平台
      const existingLocalPlatform = localLibrary.platforms.find(
        (p) =>
          p.name.toLowerCase() === supplierCode.toLowerCase() ||
          p.name === this.getSupplierDisplayName(supplierCode)
      )

      const platformId = `cloud-${supplierCode}`
      const localEntries = cloudPlatformLocalWords[platformId] || []
      const cloudWordOverrides = new Map(
        localEntries
          .filter((word) => word.cloudId)
          .map((word) => [
            word.cloudId as string,
            this.normalizeSensitiveWord(word)
          ])
      )

      const cloudPlatform: Platform = {
        id: platformId,
        name: this.getSupplierDisplayName(supplierCode),
        enabled: existingLocalPlatform?.enabled || false,
        words: words.map((w) => {
          const override = cloudWordOverrides.get(w.id)

          return {
            id: `cloud-${w.id}`,
            word:
              w.keyword ||
              (w as CloudWord & { word?: string; text?: string; name?: string })
                .word ||
              (w as CloudWord & { text?: string }).text ||
              (w as CloudWord & { name?: string }).name ||
              "",
            source: "cloud" as const,
            cloudId: w.id,
            supplierCode: w.supplierCode || supplierCode,
            enabled: override?.enabled ?? true,
            severity: w.severity === "normal" ? "normal" : "high"
          }
        }),
        // 添加云端平台的域名绑定（从本地平台的 domains 字段读取）
        domains: existingLocalPlatform?.domains || []
      }

      // 合并该云端平台的本地扩展词
      const localExtendedWords = localEntries.filter((word) => !word.cloudId)
      cloudPlatform.words.push(...localExtendedWords)

      // 合并本地该平台的词（如果有）
      if (existingLocalPlatform) {
        // 添加本地特有的词（非云端同步的词，也不是云端平台的本地扩展词）
        const localOnlyWords = existingLocalPlatform.words
          .map((word) => this.normalizeSensitiveWord(word))
          .filter(
            (lw) => !lw.cloudId || !words.some((cw) => cw.id === lw.cloudId)
          )
        cloudPlatform.words.push(...localOnlyWords)
      }

      mergedPlatforms.push(cloudPlatform)
    }
    // 2. 添加纯本地平台（没有云端词的平台）
    for (const localPlatform of localLibrary.platforms) {
      const hasCloudWords = mergedPlatforms.some(
        (mp) => mp.name.toLowerCase() === localPlatform.name.toLowerCase()
      )
      if (!hasCloudWords) {
        mergedPlatforms.push(this.normalizePlatform(localPlatform))
      }
    }

    return {
      platforms: mergedPlatforms,
      version: localLibrary.version
    }
  }

  /**
   * 判断一个词是否来自云端
   */
  async isCloudWord(wordId: string): Promise<boolean> {
    return wordId.startsWith("cloud-")
  }

  /**
   * 执行云端同步（分别同步各平台）
   * 依次请求每个平台的敏感词，按供应商分组存储
   */
  async syncCloudWords(): Promise<
    SyncResult & {
      platformResults?: Array<{
        platform: string
        added: number
        success: boolean
        error?: string
      }>
    }
  > {
    try {
      // 1. 依次同步所有平台
      const result = await cloudSyncService.syncAllPlatforms()
      console.log("[ result ] >", result)
      if (!result.success && result.totalAdded === 0) {
        return {
          success: false,
          added: 0,
          deleted: 0,
          message: result.message,
          platformResults: result.platformResults.map((p) => ({
            platform: p.platform,
            added: p.words.length,
            success: p.success,
            error: p.error
          }))
        }
      }

      // 2. 按供应商分组存储云端词
      const wordsBySupplier: CloudWordsBySupplier = {}
      for (const platformResult of result.platformResults) {
        if (platformResult.success && platformResult.words.length > 0) {
          // 使用平台名称作为供应商编码
          wordsBySupplier[platformResult.platform] = platformResult.words
        }
      }

      // 3. 清空旧的云端数据
      await this.clearCloudWords()
      console.log("[ wordsBySupplier ] >", wordsBySupplier)
      // 4. 保存新的云端数据（按供应商分组）
      await this.saveCloudWordsBySupplier(wordsBySupplier)

      // 5. 更新同步时间
      await this.setLastSyncTime(Date.now())

      return {
        success: result.success,
        added: result.totalAdded,
        deleted: 0,
        message: result.message,
        platformResults: result.platformResults.map((p) => ({
          platform: p.platform,
          added: p.words.length,
          success: p.success,
          error: p.error
        }))
      }
    } catch (error) {
      return {
        success: false,
        added: 0,
        deleted: 0,
        message: error instanceof Error ? error.message : "同步失败"
      }
    }
  }

  /**
   * 获取云端词库统计（按服务商分组）
   */
  async getCloudWordsStats(): Promise<Map<string, number>> {
    const cloudWords = await this.getCloudWords()
    const stats = new Map<string, number>()

    for (const word of cloudWords) {
      const supplierCode = word.supplierCode || "unknown"
      stats.set(supplierCode, (stats.get(supplierCode) || 0) + 1)
    }

    return stats
  }

  // ==================== 云端平台本地词管理 ====================

  /**
   * 获取所有云端平台的本地扩展词库
   */
  async getAllCloudPlatformLocalWords(): Promise<CloudPlatformLocalWords> {
    const result = await chrome.storage.local.get(
      STORAGE_KEYS.CLOUD_PLATFORM_LOCAL_WORDS
    )
    const localWords = result[STORAGE_KEYS.CLOUD_PLATFORM_LOCAL_WORDS] || {}

    return Object.fromEntries(
      Object.entries(localWords).map(([platformId, words]) => [
        platformId,
        (words as Array<Partial<SensitiveWord> & { keyword?: string }>).map(
          (word) => this.normalizeSensitiveWord(word)
        )
      ])
    )
  }

  /**
   * 获取指定云端平台的本地扩展词
   * @param platformId 平台ID（格式：cloud-{supplierCode}）
   */
  async getCloudPlatformLocalWords(
    platformId: string
  ): Promise<SensitiveWord[]> {
    const allLocalWords = await this.getAllCloudPlatformLocalWords()
    return allLocalWords[platformId] || []
  }

  /**
   * 保存指定云端平台的本地扩展词
   * @param platformId 平台ID（格式：cloud-{supplierCode}）
   * @param words 敏感词列表
   */
  async saveCloudPlatformLocalWords(
    platformId: string,
    words: SensitiveWord[]
  ): Promise<void> {
    const allLocalWords = await this.getAllCloudPlatformLocalWords()
    allLocalWords[platformId] = words
    await chrome.storage.local.set({
      [STORAGE_KEYS.CLOUD_PLATFORM_LOCAL_WORDS]: allLocalWords
    })
  }

  /**
   * 向云端平台添加本地敏感词
   * @param platformId 平台ID（格式：cloud-{supplierCode}）
   * @param word 敏感词内容
   */
  async addWordToCloudPlatform(
    platformId: string,
    word: string,
    severity: SensitiveWordSeverity = "normal"
  ): Promise<SensitiveWord> {
    const localWords = await this.getCloudPlatformLocalWords(platformId)
    const newWord: SensitiveWord = {
      id: `local-${Date.now()}`,
      word: word.trim(),
      enabled: true,
      source: "local",
      severity
    }
    localWords.push(newWord)
    await this.saveCloudPlatformLocalWords(platformId, localWords)
    return newWord
  }

  /**
   * 更新云端平台的本地敏感词
   * @param platformId 平台ID（格式：cloud-{supplierCode}）
   * @param wordId 词ID
   * @param updates 更新内容
   */
  async updateWordInCloudPlatform(
    platformId: string,
    wordId: string,
    updates: Partial<SensitiveWord>
  ): Promise<void> {
    const localWords = await this.getCloudPlatformLocalWords(platformId)
    const index = localWords.findIndex((w) => w.id === wordId)
    if (index !== -1) {
      localWords[index] = { ...localWords[index], ...updates }
      await this.saveCloudPlatformLocalWords(platformId, localWords)
    }
  }

  /**
   * 删除云端平台的本地敏感词
   * @param platformId 平台ID（格式：cloud-{supplierCode}）
   * @param wordId 词ID
   */
  async deleteWordFromCloudPlatform(
    platformId: string,
    wordId: string
  ): Promise<void> {
    const localWords = await this.getCloudPlatformLocalWords(platformId)
    const filteredWords = localWords.filter((w) => w.id !== wordId)
    await this.saveCloudPlatformLocalWords(platformId, filteredWords)
  }

  async toggleWordEnabledInCloudPlatform(
    platformId: string,
    wordId: string,
    enabled: boolean
  ): Promise<void> {
    const localWords = await this.getCloudPlatformLocalWords(platformId)
    const cloudId = wordId.replace(/^cloud-/, "")
    const index = localWords.findIndex(
      (word) => word.id === wordId || word.cloudId === cloudId
    )

    if (index !== -1) {
      localWords[index] = {
        ...localWords[index],
        enabled
      }

      await this.saveCloudPlatformLocalWords(platformId, localWords)
      return
    }

    if (!wordId.startsWith("cloud-")) {
      throw new Error("Word not found")
    }

    localWords.push({
      id: `override-${cloudId}`,
      word: "",
      cloudId,
      enabled,
      source: "cloud"
    })

    await this.saveCloudPlatformLocalWords(platformId, localWords)
  }

  /**
   * 清空所有云端平台的本地扩展词（用于重置）
   */
  async clearAllCloudPlatformLocalWords(): Promise<void> {
    await chrome.storage.local.remove(STORAGE_KEYS.CLOUD_PLATFORM_LOCAL_WORDS)
  }

  // ==================== 云端平台域名管理 ====================

  private getLocalPlatformIdForCloud(cloudPlatformId: string): string {
    return cloudPlatformId.replace(/^cloud-/, "")
  }

  async getCloudPlatformDomains(platformId: string): Promise<string[]> {
    const localPlatformId = this.getLocalPlatformIdForCloud(platformId)
    const library = await this.getLibrary()
    const localPlatform = library.platforms.find(
      (platform) => platform.id === localPlatformId
    )

    return localPlatform?.domains || []
  }

  async saveCloudPlatformDomains(
    platformId: string,
    domains: string[]
  ): Promise<void> {
    const localPlatformId = this.getLocalPlatformIdForCloud(platformId)
    const library = await this.getLibrary()
    const platformIndex = library.platforms.findIndex(
      (platform) => platform.id === localPlatformId
    )

    if (platformIndex !== -1) {
      library.platforms[platformIndex].domains = domains
      await this.saveLibrary(library)
    }
  }

  async addDomainToCloudPlatform(
    platformId: string,
    domain: string
  ): Promise<boolean> {
    if (!DomainMatcher.isValidDomain(domain)) {
      return false
    }

    const domains = await this.getCloudPlatformDomains(platformId)
    const normalizedDomain = DomainMatcher.formatDomain(domain)

    if (domains.includes(normalizedDomain)) {
      return false
    }

    domains.push(normalizedDomain)
    await this.saveCloudPlatformDomains(platformId, domains)
    return true
  }

  async removeDomainFromCloudPlatform(
    platformId: string,
    domain: string
  ): Promise<void> {
    const domains = await this.getCloudPlatformDomains(platformId)
    const normalizedDomain = DomainMatcher.formatDomain(domain)
    const filteredDomains = domains.filter(
      (currentDomain) => currentDomain !== normalizedDomain
    )

    await this.saveCloudPlatformDomains(platformId, filteredDomains)
  }
}

export const wordStorage = new WordStorage()
