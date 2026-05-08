import { API_CONFIG } from "~constants"
import type {
  AplusResponsePresetWords,
  CloudWord,
  PresetPlatformData,
  PresetWordItem
} from "~types"

import { httpClient } from "./http-client"

interface SyncAllPlatformsResult {
  success: boolean
  totalAdded: number
  platformResults: PlatformResult[]
  message: string
}

interface PlatformResult {
  platform: string
  name: string
  words: CloudWord[]
  domains: string[]
  success: boolean
  error?: string
}

/**
 * 同步所有预设平台的敏感词
 * 使用新接口一次性获取所有平台数据
 */
async function syncAllPlatforms(): Promise<SyncAllPlatformsResult> {
  if (!API_CONFIG.BASE_URL) {
    return {
      success: false,
      totalAdded: 0,
      platformResults: [],
      message: "未配置云端同步 API 地址，请先设置 PLASMO_PUBLIC_API_BASE_URL"
    }
  }

  if (!API_CONFIG.AUTH_KEY) {
    return {
      success: false,
      totalAdded: 0,
      platformResults: [],
      message: "未配置云端同步认证信息，请先设置 PLASMO_PUBLIC_API_AUTH_KEY"
    }
  }

  const response = await httpClient.post<AplusResponsePresetWords>(
    API_CONFIG.ENDPOINTS.PRESET_WORDS
  )

  if (response.code !== 0 && response.code !== 200) {
    return {
      success: false,
      totalAdded: 0,
      platformResults: [],
      message: `API 返回错误: ${response.message}`
    }
  }

  const platforms = response.body?.platforms

  if (!Array.isArray(platforms)) {
    return {
      success: false,
      totalAdded: 0,
      platformResults: [],
      message: "云端同步返回的数据格式不正确"
    }
  }

  const platformResults = platforms.map(transformPlatformData)
  const totalAdded = platformResults.reduce(
    (sum, result) => sum + result.words.length,
    0
  )

  return {
    success: true,
    totalAdded,
    platformResults,
    message: `成功同步 ${totalAdded} 个敏感词`
  }
}

/**
 * 转换平台数据格式
 */
function transformPlatformData(platform: PresetPlatformData): PlatformResult {
  return {
    platform: platform.id,
    name: platform.name,
    words: platform.words
      .map((word, index) => normalizePresetWordItem(word, platform.id, index))
      .filter((word) => Boolean(word.keyword)),
    domains: platform.domains || [],
    success: true
  }
}

function normalizePresetWordItem(
  word: string | PresetWordItem,
  platformId: string,
  index: number
): CloudWord {
  if (typeof word === "string") {
    return {
      id: `${platformId}-${index}`,
      keyword: word.trim(),
      supplierCode: platformId,
      type: [],
      severity: "high"
    }
  }

  const rawWord = word as PresetWordItem & {
    word?: string
    text?: string
    name?: string
  }

  return {
    id: rawWord.id || `${platformId}-${index}`,
    keyword:
      rawWord.keyword || rawWord.word || rawWord.text || rawWord.name || "",
    supplierCode: rawWord.supplierCode || platformId,
    type: rawWord.type || [],
    severity: rawWord.severity === "normal" ? "normal" : "high"
  }
}

export const cloudSyncService = {
  syncAllPlatforms
}
