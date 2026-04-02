import type {
  ApiDetectedWord,
  ApiDetectionResult,
  ApiRequestInfo,
  ApiResponseInfo,
  DetectionLocation
} from "~types"
import { WordMatcher } from "~utils/word-matcher"

const MAX_PAYLOAD_SIZE = 1024 * 1024

class ApiDetector {
  private wordMatcher: WordMatcher | null = null

  init(words: string[], options?: { caseSensitive?: boolean }): void {
    this.wordMatcher = new WordMatcher(
      words
        .map((word) => word.trim())
        .filter(Boolean)
        .map((word) => ({ word })),
      options
    )
  }

  detect(
    request: ApiRequestInfo,
    response?: ApiResponseInfo
  ): ApiDetectionResult | null {
    if (!this.wordMatcher || !this.wordMatcher.hasWords()) {
      return null
    }

    const mergedWords = new Map<string, { count: number; paths: Set<string> }>()
    const locations = new Set<DetectionLocation>()

    if (request.body) {
      const requestWords = this.detectInPayload(request.body, "request")
      if (requestWords.length > 0) {
        locations.add("request")
        this.mergeWords(mergedWords, requestWords)
      }
    }

    if (response?.body) {
      const responseWords = this.detectInPayload(response.body, "response")
      if (responseWords.length > 0) {
        locations.add("response")
        this.mergeWords(mergedWords, responseWords)
      }
    }

    if (mergedWords.size === 0) {
      return null
    }

    const detectedWords: ApiDetectedWord[] = Array.from(mergedWords.entries())
      .map(([word, info]) => ({
        word,
        count: info.count,
        paths: Array.from(info.paths)
      }))
      .sort((left, right) => right.count - left.count)

    return {
      id: request.id,
      request: {
        id: request.id,
        url: request.url,
        method: request.method,
        timestamp: request.timestamp
      },
      response: response
        ? {
            status: response.status,
            timestamp: response.timestamp
          }
        : undefined,
      detectedWords,
      totalCount: detectedWords.reduce((sum, item) => sum + item.count, 0),
      locations: Array.from(locations),
      detectedAt: Date.now()
    }
  }

  private detectInPayload(
    payload: string,
    location: DetectionLocation
  ): Array<{ word: string; path: string }> {
    const text = payload.slice(0, MAX_PAYLOAD_SIZE)
    const matches: Array<{ word: string; path: string }> = []

    try {
      const parsed = JSON.parse(text)
      this.walkValue(parsed, "", location, matches)
    } catch {
      this.detectInText(text).forEach((word) => {
        matches.push({ word, path: `${location}:body` })
      })
    }

    return matches
  }

  private walkValue(
    value: unknown,
    path: string,
    location: DetectionLocation,
    matches: Array<{ word: string; path: string }>
  ): void {
    if (value === null || value === undefined) {
      return
    }

    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      this.detectInText(String(value)).forEach((word) => {
        matches.push({ word, path: `${location}:${path || "root"}` })
      })
      return
    }

    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        this.walkValue(item, `${path}[${index}]`, location, matches)
      })
      return
    }

    if (typeof value === "object") {
      Object.entries(value).forEach(([key, nestedValue]) => {
        const nextPath = path ? `${path}.${key}` : key
        this.walkValue(nestedValue, nextPath, location, matches)
      })
    }
  }

  private detectInText(text: string): string[] {
    if (!this.wordMatcher || !text) {
      return []
    }

    return this.wordMatcher.detect(text).results.map((result) => result.word)
  }

  private mergeWords(
    target: Map<string, { count: number; paths: Set<string> }>,
    words: Array<{ word: string; path: string }>
  ): void {
    words.forEach(({ word, path }) => {
      const existing = target.get(word)

      if (existing) {
        existing.count += 1
        existing.paths.add(path)
        return
      }

      target.set(word, {
        count: 1,
        paths: new Set([path])
      })
    })
  }
}

export const apiDetector = new ApiDetector()
