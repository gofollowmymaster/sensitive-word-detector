import { STORAGE_KEYS } from "~constants"
import { cloudSyncService } from "~services/cloud-sync"
import type {
  CloudWord,
  CloudWordsBySupplier,
  Platform,
  SyncResult,
  WordLibrary
} from "~types"
import { DomainMatcher } from "~utils/domain-matcher"

import { getAllCloudPlatformLocalWords } from "./cloud-platform-local-word-storage"
import {
  normalizeCloudWord,
  normalizePlatform,
  normalizeSensitiveWord
} from "./helpers"

// ==================== 词库 CRUD ====================

export async function getLibrary(): Promise<WordLibrary> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.WORD_LIBRARY)
  const storedLibrary = result[STORAGE_KEYS.WORD_LIBRARY] as
    | WordLibrary
    | undefined

  if (!storedLibrary) {
    return { version: "1.0.0", platforms: [] }
  }

  const mergedPlatforms = storedLibrary.platforms.map((platform) =>
    normalizePlatform(platform)
  )

  return {
    ...storedLibrary,
    platforms: mergedPlatforms
  }
}

export async function saveLibrary(library: WordLibrary): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.WORD_LIBRARY]: library
  })
}

// ==================== 云端词库管理 ====================

export async function getCloudWordsBySupplier(): Promise<CloudWordsBySupplier> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.CLOUD_WORDS)
  const wordsBySupplier = result[STORAGE_KEYS.CLOUD_WORDS] || {}

  return Object.fromEntries(
    Object.entries(wordsBySupplier).map(([supplierCode, words]) => [
      supplierCode,
      (words as Array<Partial<CloudWord> & { word?: string }>).map((word) =>
        normalizeCloudWord(word)
      )
    ])
  )
}

export async function getCloudWords(): Promise<CloudWord[]> {
  const wordsBySupplier = await getCloudWordsBySupplier()
  return Object.values(wordsBySupplier).flat()
}

export async function saveCloudWordsBySupplier(
  wordsBySupplier: CloudWordsBySupplier
): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.CLOUD_WORDS]: wordsBySupplier
  })
}

export async function saveCloudWords(words: CloudWord[]): Promise<void> {
  const wordsBySupplier: CloudWordsBySupplier = {}
  for (const word of words) {
    const supplier = word.supplierCode || "unknown"
    if (!wordsBySupplier[supplier]) {
      wordsBySupplier[supplier] = []
    }
    wordsBySupplier[supplier].push(word)
  }
  await saveCloudWordsBySupplier(wordsBySupplier)
}

export async function clearCloudWords(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEYS.CLOUD_WORDS)
}

export async function getLastSyncTime(): Promise<number | null> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.LAST_SYNC_TIME)
  return result[STORAGE_KEYS.LAST_SYNC_TIME] || null
}

export async function setLastSyncTime(timestamp: number): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.LAST_SYNC_TIME]: timestamp
  })
}

// ==================== 词库合并 ====================

export async function getMergedLibrary(): Promise<WordLibrary> {
  const localLibrary = await getLibrary()
  const wordsBySupplier = await getCloudWordsBySupplier()
  const cloudPlatformLocalWords = await getAllCloudPlatformLocalWords()
  const cloudDomains = await getAllCloudPlatformDomains()
  const cloudNames = await getAllCloudPlatformNames()
  const suppliers = Object.keys(wordsBySupplier)

  const mergedPlatforms: Platform[] = []

  // 1. 添加云端平台
  for (const supplierCode of suppliers) {
    const words = wordsBySupplier[supplierCode]
    if (!words || words.length === 0) continue

    const cloudName = cloudNames[supplierCode] || supplierCode

    const existingLocalPlatform = localLibrary.platforms.find(
      (p) =>
        p.name.toLowerCase() === supplierCode.toLowerCase() ||
        p.name === cloudName
    )

    const platformId = `cloud-${supplierCode}`
    const localEntries = cloudPlatformLocalWords[platformId] || []
    const cloudWordOverrides = new Map(
      localEntries
        .filter((word) => word.cloudId)
        .map((word) => [word.cloudId as string, normalizeSensitiveWord(word)])
    )

    const cloudPlatform: Platform = {
      id: platformId,
      name: cloudName,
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
      domains: cloudDomains[supplierCode] || []
    }

    const localExtendedWords = localEntries.filter((word) => !word.cloudId)
    cloudPlatform.words.push(...localExtendedWords)

    if (existingLocalPlatform) {
      const localOnlyWords = existingLocalPlatform.words
        .map((word) => normalizeSensitiveWord(word))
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
      mergedPlatforms.push(normalizePlatform(localPlatform))
    }
  }

  return {
    platforms: mergedPlatforms,
    version: localLibrary.version
  }
}

export async function isCloudWord(wordId: string): Promise<boolean> {
  return wordId.startsWith("cloud-")
}

// ==================== 云端同步 ====================

export async function syncCloudWords(): Promise<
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

    const wordsBySupplier: CloudWordsBySupplier = {}
    const domainsByPlatform: Record<string, string[]> = {}
    const namesByPlatform: Record<string, string> = {}
    for (const platformResult of result.platformResults) {
      if (platformResult.success && platformResult.words.length > 0) {
        wordsBySupplier[platformResult.platform] = platformResult.words
      }
      if (platformResult.domains.length > 0) {
        domainsByPlatform[platformResult.platform] = platformResult.domains
      }
      if (platformResult.name) {
        namesByPlatform[platformResult.platform] = platformResult.name
      }
    }

    await clearCloudWords()
    console.log("[ wordsBySupplier ] >", wordsBySupplier)
    await saveCloudWordsBySupplier(wordsBySupplier)
    await saveAllCloudPlatformDomains(domainsByPlatform)
    await saveAllCloudPlatformNames(namesByPlatform)
    await setLastSyncTime(Date.now())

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

export async function getCloudWordsStats(): Promise<Map<string, number>> {
  const cloudWords = await getCloudWords()
  const stats = new Map<string, number>()

  for (const word of cloudWords) {
    const supplierCode = word.supplierCode || "unknown"
    stats.set(supplierCode, (stats.get(supplierCode) || 0) + 1)
  }

  return stats
}

// ==================== 云端平台名称管理 ====================

export async function saveAllCloudPlatformNames(
  namesByPlatform: Record<string, string>
): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.CLOUD_PLATFORM_NAMES]: namesByPlatform
  })
}

export async function getAllCloudPlatformNames(): Promise<
  Record<string, string>
> {
  const result = await chrome.storage.local.get(
    STORAGE_KEYS.CLOUD_PLATFORM_NAMES
  )
  return result[STORAGE_KEYS.CLOUD_PLATFORM_NAMES] || {}
}

// ==================== 云端平台域名管理 ====================

export async function saveAllCloudPlatformDomains(
  domainsByPlatform: Record<string, string[]>
): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.CLOUD_PLATFORM_DOMAINS]: domainsByPlatform
  })
}

export async function getAllCloudPlatformDomains(): Promise<
  Record<string, string[]>
> {
  const result = await chrome.storage.local.get(
    STORAGE_KEYS.CLOUD_PLATFORM_DOMAINS
  )
  return result[STORAGE_KEYS.CLOUD_PLATFORM_DOMAINS] || {}
}

function getSupplierCodeFromPlatformId(cloudPlatformId: string): string {
  return cloudPlatformId.replace(/^cloud-/, "")
}

export async function getCloudPlatformDomains(
  platformId: string
): Promise<string[]> {
  const supplierCode = getSupplierCodeFromPlatformId(platformId)
  const allDomains = await getAllCloudPlatformDomains()
  return allDomains[supplierCode] || []
}

export async function saveCloudPlatformDomains(
  platformId: string,
  domains: string[]
): Promise<void> {
  const supplierCode = getSupplierCodeFromPlatformId(platformId)
  const allDomains = await getAllCloudPlatformDomains()
  allDomains[supplierCode] = domains
  await saveAllCloudPlatformDomains(allDomains)
}

export async function addDomainToCloudPlatform(
  platformId: string,
  domain: string
): Promise<boolean> {
  if (!DomainMatcher.isValidDomain(domain)) {
    return false
  }

  const domains = await getCloudPlatformDomains(platformId)
  const normalizedDomain = DomainMatcher.formatDomain(domain)

  if (domains.includes(normalizedDomain)) {
    return false
  }

  domains.push(normalizedDomain)
  await saveCloudPlatformDomains(platformId, domains)
  return true
}

export async function removeDomainFromCloudPlatform(
  platformId: string,
  domain: string
): Promise<void> {
  const domains = await getCloudPlatformDomains(platformId)
  const normalizedDomain = DomainMatcher.formatDomain(domain)
  const filteredDomains = domains.filter(
    (currentDomain) => currentDomain !== normalizedDomain
  )

  await saveCloudPlatformDomains(platformId, filteredDomains)
}
