import type { DetectionResult, DetectionStats } from '~types';

interface WordInfo {
  word: string;
  platformId: string;
  platformName: string;
}

export class WordMatcher {
  private words: WordInfo[] = [];
  private pattern: RegExp | null = null;

  constructor(words: WordInfo[] = []) {
    this.setWords(words);
  }

  setWords(words: WordInfo[]): void {
    this.words = words;
    this.buildPattern();
  }

  private buildPattern(): void {
    if (this.words.length === 0) {
      this.pattern = null;
      return;
    }

    const escapedWords = this.words.map(w =>
      w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    );

    escapedWords.sort((a, b) => b.length - a.length);

    const patternString = escapedWords.join('|');
    this.pattern = new RegExp(`(${patternString})`, 'gi');
  }

  detect(text: string): DetectionStats {
    const results: DetectionResult[] = [];
    let totalCount = 0;

    if (!this.pattern) {
      return { totalCount: 0, results: [] };
    }

    const wordCountMap = new Map<string, { count: number; platformId: string; platformName: string }>();

    let match;
    const tempPattern = new RegExp(this.pattern.source, 'gi');

    while ((match = tempPattern.exec(text)) !== null) {
      const matchedWord = match[0];
      const wordInfo = this.findWordInfo(matchedWord);

      if (wordInfo) {
        const key = `${wordInfo.platformId}-${matchedWord}`;
        const existing = wordCountMap.get(key);
        if (existing) {
          existing.count++;
        } else {
          wordCountMap.set(key, {
            count: 1,
            platformId: wordInfo.platformId,
            platformName: wordInfo.platformName
          });
        }
        totalCount++;
      }

      if (match.index === tempPattern.lastIndex) {
        tempPattern.lastIndex++;
      }
    }

    wordCountMap.forEach((value, key) => {
      const word = key.split('-').slice(1).join('-');
      results.push({
        word,
        platformId: value.platformId,
        platformName: value.platformName,
        count: value.count
      });
    });

    results.sort((a, b) => b.count - a.count);

    return { totalCount, results };
  }

  private findWordInfo(matchedWord: string): WordInfo | undefined {
    const lowerMatched = matchedWord.toLowerCase();
    return this.words.find(w => w.word.toLowerCase() === lowerMatched);
  }

  hasWords(): boolean {
    return this.words.length > 0;
  }

  getHighlightPattern(): RegExp | null {
    return this.pattern;
  }
}

export function createMatcher(words: WordInfo[]): WordMatcher {
  return new WordMatcher(words);
}
