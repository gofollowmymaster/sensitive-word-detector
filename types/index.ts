export type SensitiveWordSeverity = "high" | "normal"

export interface SensitiveWord {
  id: string
  word: string
  enabled?: boolean
  source?: "cloud" | "local"
  cloudId?: string
  supplierCode?: string
  severity?: SensitiveWordSeverity
}

export interface Platform {
  id: string
  name: string
  words: SensitiveWord[]
  enabled: boolean
  domains?: string[] // 绑定的域名列表，如 ["example.com", "*.example.com"]
}

export interface WordLibrary {
  platforms: Platform[]
  version: string
}

export interface DetectionSettings {
  apiDetectionEnabled: boolean
  autoSwitchByDomain: boolean
  caseSensitive: boolean
}

export interface DetectionResult {
  word: string
  count: number
  severity: SensitiveWordSeverity
}

export interface DetectionStats {
  totalCount: number
  results: DetectionResult[]
}

export interface HighlightOptions {
  color?: string
  className?: string
}

export interface HighlightOptions {
  color?: string
  className?: string
}

// 云端敏感词类型
export interface CloudWord {
  id: string
  keyword: string
  supplierCode: string
  type: string[]
  severity?: SensitiveWordSeverity
}

// 云端平台的本地扩展词库
export interface CloudPlatformLocalWords {
  [platformId: string]: SensitiveWord[] // key: cloud-{supplierCode}
}

export interface CloudWordLibrary {
  words: CloudWord[]
  lastSyncTime: number
}

// 按供应商分组的云端词库
export interface CloudWordsBySupplier {
  [supplierCode: string]: CloudWord[]
}

// API 响应类型
export interface WikiBlackListResponseDto {
  id: string
  type: string[]
  supplierCode: string
  keyword: string
}

export interface WikiBlackListResponseListDto {
  total: number
  hasMore: boolean
  list: WikiBlackListResponseDto[]
}

export interface AplusResponseWikiBlackListList {
  code: number
  message: string
  body: WikiBlackListResponseListDto
}

// 同步结果类型
export interface SyncResult {
  success: boolean
  added: number
  deleted: number
  message: string
}

// 预设敏感词响应类型 - 与 DEFAULT_WORD_LIBRARY 结构相同
export interface PresetWordItem {
  id: string
  keyword: string
  supplierCode: string
  type: string[]
  severity?: SensitiveWordSeverity
}

export interface PresetPlatformData {
  id: string
  name: string
  enabled: boolean
  words: Array<string | PresetWordItem>
  domains?: string[]
}

export interface PresetWordsResponse {
  version: string
  platforms: PresetPlatformData[]
}

export interface AplusResponsePresetWords {
  code: number
  message: string
  body: PresetWordsResponse
}

export type {
  ApiDetectedWord,
  ApiDetectionResult,
  ApiInterceptorMessage,
  ApiInterceptorPayload,
  ApiRequestInfo,
  ApiResponseInfo,
  DetectionLocation
} from "./api-detection"
