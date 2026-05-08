import type {
  CloudWord,
  Platform,
  SensitiveWord,
  SensitiveWordSeverity
} from "~types"

export function normalizeSeverity(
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

export function normalizeSensitiveWord(
  word: Partial<SensitiveWord> & { keyword?: string }
): SensitiveWord {
  return {
    ...word,
    id: word.id || `migrated-${Date.now()}`,
    word: word.word || word.keyword || "",
    enabled: word.enabled ?? true,
    severity: normalizeSeverity(word)
  }
}

export function isWordEnabled(word: SensitiveWord): boolean {
  return word.enabled ?? true
}

export function normalizePlatform(
  platform: Omit<Platform, "words"> & {
    words?: Array<Partial<SensitiveWord> & { keyword?: string }>
  }
): Platform {
  return {
    ...platform,
    words: (platform.words || []).map((word) => normalizeSensitiveWord(word))
  }
}

export function normalizeCloudWord(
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
