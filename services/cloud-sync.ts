import { API_CONFIG } from "~constants"
import type {
  AplusResponsePresetWords,
  CloudWord,
  PresetPlatformData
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
    words: platform.words.map((word) => ({
      id: word.id,
      keyword: word.keyword,
      supplierCode: word.supplierCode,
      type: word.type
    })),
    success: true
  }
}

export const cloudSyncService = {
  syncAllPlatforms
}
