import type {
  DetectionResult,
  DetectionStats,
  SensitiveWordSeverity
} from "~types"

interface WordInfo {
  word: string
  severity?: SensitiveWordSeverity
}

export class WordMatcher {
  private words: WordInfo[] = []
  private pattern: RegExp | null = null
  private caseSensitive = false
  private wordMetaMap = new Map<
    string,
    { word: string; severity: SensitiveWordSeverity }
  >()

  constructor(words: WordInfo[] = [], options?: { caseSensitive?: boolean }) {
    this.caseSensitive = options?.caseSensitive ?? false
    this.setWords(words)
  }

  setWords(words: WordInfo[]): void {
    this.words = words
    this.wordMetaMap = new Map(
      words.map((item) => [
        this.normalizeKey(item.word),
        {
          word: item.word,
          severity: item.severity === "high" ? "high" : "normal"
        }
      ])
    )
    this.buildPattern()
  }

  setCaseSensitive(caseSensitive: boolean): void {
    this.caseSensitive = caseSensitive
    this.buildPattern()
  }

  private buildPattern(): void {
    if (this.words.length === 0) {
      this.pattern = null
      return
    }

    const escapedWords = this.words.map((w) =>
      w.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    )

    escapedWords.sort((a, b) => b.length - a.length)

    const patternString = escapedWords.join("|")
    this.pattern = new RegExp(
      `(${patternString})`,
      this.caseSensitive ? "g" : "gi"
    )
  }

  detect(text: string): DetectionStats {
    const results: DetectionResult[] = []
    let totalCount = 0

    if (!this.pattern) {
      return { totalCount: 0, results: [] }
    }

    const wordCountMap = new Map<
      string,
      { count: number; word: string; severity: SensitiveWordSeverity }
    >()

    let match
    const tempPattern = new RegExp(
      this.pattern.source,
      this.caseSensitive ? "g" : "gi"
    )

    while ((match = tempPattern.exec(text)) !== null) {
      const matchedWord = this.normalizeKey(match[0])
      const meta = this.wordMetaMap.get(matchedWord) || {
        word: match[0],
        severity: "normal" as SensitiveWordSeverity
      }
      const existing = wordCountMap.get(matchedWord)
      if (existing) {
        existing.count++
      } else {
        wordCountMap.set(matchedWord, {
          count: 1,
          word: meta.word,
          severity: meta.severity
        })
      }
      totalCount++

      if (match.index === tempPattern.lastIndex) {
        tempPattern.lastIndex++
      }
    }

    wordCountMap.forEach((value) => {
      results.push({
        word: value.word,
        count: value.count,
        severity: value.severity
      })
    })

    results.sort((a, b) => b.count - a.count)

    return { totalCount, results }
  }

  hasWords(): boolean {
    return this.words.length > 0
  }

  getHighlightPattern(): RegExp | null {
    return this.pattern
  }

  private normalizeKey(word: string): string {
    return this.caseSensitive ? word : word.toLowerCase()
  }
}

export function createMatcher(words: WordInfo[]): WordMatcher {
  return new WordMatcher(words)
}
