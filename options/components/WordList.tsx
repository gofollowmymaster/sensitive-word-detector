import type React from "react"
import type { SensitiveWord } from "~types"
import styles from "../styles.module.css"
import { WordEditForm } from "./WordEditForm"

interface WordListProps {
  words: SensitiveWord[]
  platformId: string
  editingWordId: string | null
  getWordSourceIcon: (word: SensitiveWord) => string
  getWordSourceText: (word: SensitiveWord) => string
  onStartEdit: (word: SensitiveWord) => void
  onUpdate: (platformId: string, wordId: string, newWord: string) => void
  onDelete: (platformId: string, wordId: string) => void
  onCancelEdit: () => void
}

export const WordList: React.FC<WordListProps> = ({
  words,
  platformId,
  editingWordId,
  getWordSourceIcon,
  getWordSourceText,
  onStartEdit,
  onUpdate,
  onDelete,
  onCancelEdit
}) => {
  if (words.length === 0) {
    return <div className={styles.empty}>暂无敏感词</div>
  }

  return (
    <div className={styles.wordList}>
      {words.map((word) => (
        <div key={word.id} className={styles.wordItem}>
          {editingWordId === word.id ? (
            <WordEditForm
              initialValue={word.word}
              onSave={(value) => onUpdate(platformId, word.id, value)}
              onCancel={onCancelEdit}
            />
          ) : (
            <>
              <div className={styles.wordInfo}>
                <div className={styles.wordMain}>
                  <span className={styles.wordSourceIcon}>
                    {getWordSourceIcon(word)}
                  </span>
                  <span className={styles.wordText}>
                    {word.word}
                  </span>
                </div>
                {word.description && (
                  <span className={styles.wordDesc}>
                    {word.description}
                  </span>
                )}
                <span className={styles.wordSource}>
                  {getWordSourceText(word)}
                </span>
              </div>
              <div className={styles.wordActions}>
                <button
                  className={styles.editBtn}
                  onClick={() => onStartEdit(word)}
                >
                  编辑
                </button>
                <button
                  className={styles.deleteBtn}
                  onClick={() => onDelete(platformId, word.id)}
                >
                  删除
                </button>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  )
}
