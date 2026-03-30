import type React from "react"
import type { Platform, SensitiveWord } from "~types"
import styles from "../styles.module.css"
import { AddWordForm } from "./AddWordForm"
import { WordList } from "./WordList"

interface WordManagerProps {
  currentPlatform: Platform | undefined
  editingWord: { platformId: string; word: SensitiveWord } | null
  getPlatformTypeText: (platform: Platform) => string
  getWordSourceIcon: (word: SensitiveWord) => string
  getWordSourceText: (word: SensitiveWord) => string
  onAddWord: (platformId: string, word: string, description?: string) => void
  onUpdateWord: (platformId: string, wordId: string, newWord: string) => void
  onDeleteWord: (platformId: string, wordId: string) => void
  onStartEdit: (word: SensitiveWord) => void
  onCancelEdit: () => void
}

export const WordManager: React.FC<WordManagerProps> = ({
  currentPlatform,
  editingWord,
  getPlatformTypeText,
  getWordSourceIcon,
  getWordSourceText,
  onAddWord,
  onUpdateWord,
  onDeleteWord,
  onStartEdit,
  onCancelEdit
}) => {
  if (!currentPlatform) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>📚</div>
        <p>请先选择一个平台或创建新平台</p>
      </div>
    )
  }

  return (
    <>
      <AddWordForm
        currentPlatform={currentPlatform}
        getPlatformTypeText={getPlatformTypeText}
        onAdd={onAddWord}
      />

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>
          {currentPlatform.name} 的敏感词列表
          <span className={styles.countBadge}>
            {currentPlatform.words.length} 个词
          </span>
        </h2>
        <WordList
          words={currentPlatform.words}
          platformId={currentPlatform.id}
          editingWordId={editingWord?.word.id || null}
          getWordSourceIcon={getWordSourceIcon}
          getWordSourceText={getWordSourceText}
          onStartEdit={onStartEdit}
          onUpdate={onUpdateWord}
          onDelete={onDeleteWord}
          onCancelEdit={onCancelEdit}
        />
      </div>
    </>
  )
}
