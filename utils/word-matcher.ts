import type { DetectionResult, DetectionStats } from "~types"

interface WordInfo {
  word: string
}

export class WordMatcher {
  private words: WordInfo[] = []
  private pattern: RegExp | null = null

  constructor(words: WordInfo[] = []) {
    this.setWords(words)
  }

  setWords(words: WordInfo[]): void {
    this.words = words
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
    this.pattern = new RegExp(`(${patternString})`, "gi")
  }

  detect(text: string): DetectionStats {
    const results: DetectionResult[] = []
    let totalCount = 0

    if (!this.pattern) {
      return { totalCount: 0, results: [] }
    }

    const wordCountMap = new Map<string, { count: number }>()

    let match
    const tempPattern = new RegExp(this.pattern.source, "gi")

    while ((match = tempPattern.exec(text)) !== null) {
      const matchedWord = match[0].toLowerCase()
      const existing = wordCountMap.get(matchedWord)
      if (existing) {
        existing.count++
      } else {
        wordCountMap.set(matchedWord, { count: 1 })
      }
      totalCount++

      if (match.index === tempPattern.lastIndex) {
        tempPattern.lastIndex++
      }
    }

    wordCountMap.forEach((value, word) => {
      results.push({
        word,
        count: value.count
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
}

export function createMatcher(words: WordInfo[]): WordMatcher {
  return new WordMatcher(words)
}
