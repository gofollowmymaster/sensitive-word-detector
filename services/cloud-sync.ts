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
  words: CloudWord[]
  success: boolean
  error?: string
}

/**
 * 同步所有预设平台的敏感词
 * 使用新接口一次性获取所有平台数据
 */
async function syncAllPlatforms(): Promise<SyncAllPlatformsResult> {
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

  const { platforms } = response.body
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
    words: platform.words
      .map((word, index) => normalizePresetWordItem(word, platform.id, index))
      .filter((word) => Boolean(word.keyword)),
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
      type: []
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
    type: rawWord.type || []
  }
}

export const cloudSyncService = {
  syncAllPlatforms
}
