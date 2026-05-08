import { STORAGE_KEYS } from "~constants"
import type {
  DetectionSettings,
  Platform,
  SensitiveWord,
  SensitiveWordSeverity,
  WordLibrary
} from "~types"
import { DomainMatcher } from "~utils/domain-matcher"

import type { getLibrary, saveLibrary } from "./cloud-word-storage"
import { isWordEnabled, normalizeSensitiveWord } from "./helpers"

// Lazy callback — set by facade to avoid circular imports
let _getLibrary: typeof getLibrary
let _saveLibrary: typeof saveLibrary
let _getMergedLibrary: () => Promise<WordLibrary>

export function setGetLibrary(fn: typeof getLibrary): void {
  _getLibrary = fn
}

export function setSaveLibrary(fn: typeof saveLibrary): void {
  _saveLibrary = fn
}

export function setGetMergedLibrary(fn: () => Promise<WordLibrary>): void {
  _getMergedLibrary = fn
}

// ==================== 平台查询 ====================

export async function getPlatforms(): Promise<Platform[]> {
  const library = await _getMergedLibrary()
  return library.platforms
}

export async function getPlatformById(
  platformId: string
): Promise<Platform | null> {
  if (!platformId) {
    return null
  }

  const platforms = await getPlatforms()
  return platforms.find((platform) => platform.id === platformId) || null
}

export async function getCurrentPlatformId(): Promise<string | null> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.CURRENT_PLATFORM)
  return result[STORAGE_KEYS.CURRENT_PLATFORM] || null
}

export async function setCurrentPlatformId(
  platformId: string | null
): Promise<void> {
  if (platformId) {
    await chrome.storage.local.set({
      [STORAGE_KEYS.CURRENT_PLATFORM]: platformId
    })
    return
  }

  await chrome.storage.local.remove(STORAGE_KEYS.CURRENT_PLATFORM)
}

export async function getCurrentPlatform(): Promise<Platform | null> {
  const platformId = await getCurrentPlatformId()
  return getPlatformById(platformId || "")
}

export async function findMatchingPlatformByDomain(
  domain: string
): Promise<Platform | null> {
  const platforms = await getPlatforms()
  const [platform] = DomainMatcher.findMatchingPlatforms(platforms, domain)
  return platform || null
}

export async function resolveActivePlatform(
  currentDomain: string
): Promise<Platform | null> {
  const autoSwitchByDomain = await isAutoSwitchByDomainEnabled()

  if (autoSwitchByDomain) {
    return findMatchingPlatformByDomain(currentDomain)
  }

  return getCurrentPlatform()
}

export async function getEnabledPlatforms(): Promise<Platform[]> {
  const platforms = await getPlatforms()
  return platforms.filter((p) => p.enabled)
}

// ==================== 平台 CRUD ====================

export async function addPlatform(name: string): Promise<Platform> {
  const library = await _getLibrary()
  const newPlatform: Platform = {
    id: Date.now().toString(),
    name,
    words: [],
    enabled: false
  }
  library.platforms.push(newPlatform)
  await _saveLibrary(library)
  return newPlatform
}

export async function updatePlatform(
  platformId: string,
  updates: Partial<Platform>
): Promise<void> {
  const library = await _getLibrary()
  const index = library.platforms.findIndex((p) => p.id === platformId)
  if (index !== -1) {
    library.platforms[index] = { ...library.platforms[index], ...updates }
    await _saveLibrary(library)
  }
}

export async function deletePlatform(platformId: string): Promise<void> {
  const library = await _getLibrary()
  library.platforms = library.platforms.filter((p) => p.id !== platformId)
  await _saveLibrary(library)
}

export async function togglePlatform(platformId: string): Promise<boolean> {
  if (platformId.startsWith("cloud-")) {
    return toggleCloudPlatform(platformId)
  }

  const library = await _getLibrary()
  const platform = library.platforms.find((p) => p.id === platformId)
  if (!platform) {
    throw new Error("Platform not found")
  }
  platform.enabled = !platform.enabled
  await _saveLibrary(library)
  return platform.enabled
}

async function toggleCloudPlatform(platformId: string): Promise<boolean> {
  const supplierCode = platformId.replace("cloud-", "")
  const library = await _getLibrary()

  let localPlatform = library.platforms.find(
    (p) => p.name.toLowerCase() === supplierCode.toLowerCase()
  )

  if (!localPlatform) {
    localPlatform = {
      id: Date.now().toString(),
      name: supplierCode,
      enabled: false,
      words: []
    }
    library.platforms.push(localPlatform)
  }

  localPlatform.enabled = !localPlatform.enabled
  await _saveLibrary(library)
  return localPlatform.enabled
}

// ==================== 词 CRUD ====================

export async function addWord(
  platformId: string,
  word: string,
  severity: SensitiveWordSeverity = "normal"
): Promise<SensitiveWord> {
  const library = await _getLibrary()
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
  await _saveLibrary(library)
  return newWord
}

export async function updateWord(
  platformId: string,
  wordId: string,
  updates: Partial<SensitiveWord>
): Promise<void> {
  const library = await _getLibrary()
  const platform = library.platforms.find((p) => p.id === platformId)
  if (!platform) {
    throw new Error("Platform not found")
  }
  const index = platform.words.findIndex((w) => w.id === wordId)
  if (index !== -1) {
    const updatedWord = {
      ...platform.words[index],
      ...updates,
      source: "local" as const
    }
    platform.words[index] = updatedWord
    await _saveLibrary(library)
  }
}

export async function deleteWord(
  platformId: string,
  wordId: string
): Promise<void> {
  const library = await _getLibrary()
  const platform = library.platforms.find((p) => p.id === platformId)
  if (!platform) {
    throw new Error("Platform not found")
  }
  platform.words = platform.words.filter((w) => w.id !== wordId)
  await _saveLibrary(library)
}

export async function toggleWordEnabled(
  platformId: string,
  wordId: string,
  enabled: boolean
): Promise<void> {
  const library = await _getLibrary()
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

  await _saveLibrary(library)
}

export async function getAllWordsFromEnabledPlatforms(): Promise<
  { word: string; platformId: string; platformName: string }[]
> {
  const detectionEnabled = await isDetectionEnabled()
  if (!detectionEnabled) {
    return []
  }
  const platforms = await getEnabledPlatforms()
  const words: { word: string; platformId: string; platformName: string }[] = []
  for (const platform of platforms) {
    for (const word of platform.words) {
      if (!isWordEnabled(word)) {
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

export async function getWordsForDomain(
  domain: string
): Promise<{ word: string; platformId: string; platformName: string }[]> {
  const detectionEnabled = await isDetectionEnabled()
  if (!detectionEnabled) {
    return []
  }

  const platforms = await getPlatforms()
  const matchingPlatforms = DomainMatcher.findMatchingPlatforms(
    platforms,
    domain
  )

  const firstMatchingPlatform = matchingPlatforms[0]
  if (!firstMatchingPlatform) {
    return []
  }

  const words: { word: string; platformId: string; platformName: string }[] = []
  for (const word of firstMatchingPlatform.words) {
    if (!isWordEnabled(word)) {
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

// ==================== 本地平台域名管理 ====================

export async function updatePlatformDomains(
  platformId: string,
  domains: string[]
): Promise<void> {
  const library = await _getLibrary()
  const index = library.platforms.findIndex((p) => p.id === platformId)
  if (index !== -1) {
    const normalizedDomains = [
      ...new Set(
        domains
          .map((d) => DomainMatcher.formatDomain(d))
          .filter((d) => d && DomainMatcher.isValidDomain(d))
      )
    ]
    library.platforms[index].domains = normalizedDomains
    await _saveLibrary(library)
  }
}

export async function addDomainToPlatform(
  platformId: string,
  domain: string
): Promise<boolean> {
  if (!DomainMatcher.isValidDomain(domain)) {
    return false
  }

  const library = await _getLibrary()
  const platform = library.platforms.find((p) => p.id === platformId)
  if (!platform) return false

  const normalizedDomain = DomainMatcher.formatDomain(domain)
  const currentDomains = platform.domains || []

  if (currentDomains.includes(normalizedDomain)) {
    return false
  }

  platform.domains = [...currentDomains, normalizedDomain]
  await _saveLibrary(library)
  return true
}

export async function removeDomainFromPlatform(
  platformId: string,
  domain: string
): Promise<void> {
  const library = await _getLibrary()
  const platform = library.platforms.find((p) => p.id === platformId)
  if (!platform || !platform.domains) return

  const normalizedDomain = DomainMatcher.formatDomain(domain)
  platform.domains = platform.domains.filter((d) => d !== normalizedDomain)
  await _saveLibrary(library)
}

// ==================== 检测设置 ====================

export async function isDetectionEnabled(): Promise<boolean> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.DETECTION_ENABLED)
  return result[STORAGE_KEYS.DETECTION_ENABLED] ?? true
}

export async function setDetectionEnabled(enabled: boolean): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.DETECTION_ENABLED]: enabled
  })
}

export async function isApiDetectionEnabled(): Promise<boolean> {
  const result = await chrome.storage.local.get(
    STORAGE_KEYS.API_DETECTION_ENABLED
  )
  return result[STORAGE_KEYS.API_DETECTION_ENABLED] ?? false
}

export async function setApiDetectionEnabled(enabled: boolean): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.API_DETECTION_ENABLED]: enabled
  })
}

export async function isAutoSwitchByDomainEnabled(): Promise<boolean> {
  const result = await chrome.storage.local.get(
    STORAGE_KEYS.AUTO_SWITCH_BY_DOMAIN
  )
  return result[STORAGE_KEYS.AUTO_SWITCH_BY_DOMAIN] ?? false
}

export async function setAutoSwitchByDomainEnabled(
  enabled: boolean
): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.AUTO_SWITCH_BY_DOMAIN]: enabled
  })
}

export async function getDetectionSettings(): Promise<DetectionSettings> {
  const [apiDetectionEnabled, autoSwitchByDomain, caseSensitive] =
    await Promise.all([
      isApiDetectionEnabled(),
      isAutoSwitchByDomainEnabled(),
      isCaseSensitive()
    ])

  return {
    apiDetectionEnabled,
    autoSwitchByDomain,
    caseSensitive
  }
}

export async function isCaseSensitive(): Promise<boolean> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.CASE_SENSITIVE)
  return result[STORAGE_KEYS.CASE_SENSITIVE] ?? false
}

export async function setCaseSensitive(enabled: boolean): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.CASE_SENSITIVE]: enabled
  })
}
