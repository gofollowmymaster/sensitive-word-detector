export const STORAGE_KEYS = {
  WORD_LIBRARY: "word_library",
  ENABLED_PLATFORMS: "enabled_platforms",
  PANEL_POSITION: "panel_position",
  PANEL_COLLAPSED: "panel_collapsed",
  DETECTION_ENABLED: "detection_enabled",
  API_DETECTION_ENABLED: "api_detection_enabled",
  AUTO_SWITCH_BY_DOMAIN: "auto_switch_by_domain",
  CASE_SENSITIVE: "case_sensitive",
  CLOUD_WORDS: "cloud_words",
  LAST_SYNC_TIME: "last_sync_time",
  CLOUD_PLATFORM_LOCAL_WORDS: "cloud_platform_local_words",
  CURRENT_PLATFORM: "current_platform" // 当前选择的平台ID
} as const

// API 配置
export const API_BASE_URL = process.env.PLASMO_PUBLIC_API_BASE_URL || ""
export const API_AUTH_KEY = process.env.PLASMO_PUBLIC_API_AUTH_KEY || ""

export const API_CONFIG = {
  BASE_URL: API_BASE_URL,
  AUTH_KEY: API_AUTH_KEY,
  ENDPOINTS: {
    BLACKLIST: "/wiki/blacklist",
    PRESET_WORDS: "/sensitive-word/preset", // 一次性获取所有预设平台敏感词
    ROBOT_SEND_FEISHU_CARD_MESSAGE: "/robot/sendFeishuCardMessage"
  }
} as const

// 同步配置
export const SYNC_TIMEOUT = 30000 // 30秒超时

export const DEFAULT_HIGHLIGHT_COLOR = "#ffcc4d"

export const HIGHLIGHT_CLASS_NAME = "sensitive-word-highlight"

export const DEFAULT_WORD_LIBRARY = {
  version: "1.0.0",
  platforms: [
    {
      id: "boat",
      name: "云舟",
      enabled: false,
      words: [],
      domains: ["*.test-com.elnkpro.com", "*.clouboat.com"]
    },
    {
      id: "yurex",
      name: "Yurex",
      enabled: false,
      words: [],
      domains: ["*.yurexcc.com"]
    },
    {
      id: "袋鼠云",
      name: "袋鼠云",
      enabled: false,
      words: [],
      domains: [
        "dev-v2.elnkpro.com",
        "*.test-xw.elnkpro.com",
        "*.uat.elnkpro.com",
        "*.aplnk.com"
      ]
    }
  ]
}

export const PANEL_DEFAULT_POSITION = {
  right: "20px",
  top: "100px"
}

export const PAGE_ALERT_DEBOUNCE_MS = 10000
