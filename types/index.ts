export interface SensitiveWord {
  id: string
  word: string
  description?: string
  source?: "cloud" | "local"
  cloudId?: string
  supplierCode?: string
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

export interface DetectionResult {
  word: string
  platformId: string
  platformName: string
  count: number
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

// 云端平台的本地扩展词库
export interface CloudPlatformLocalWords {
  [platformId: string]: SensitiveWord[] // key: cloud-{supplierCode}
}

export interface CloudWordLibrary {
  words: CloudWord[]
  lastSyncTime: number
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
