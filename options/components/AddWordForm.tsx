import { useState } from "react"
import type React from "react"
import type { Platform } from "~types"
import styles from "../styles.module.css"

interface AddWordFormProps {
  currentPlatform: Platform | undefined
  getPlatformTypeText: (platform: Platform) => string
  onAdd: (platformId: string, word: string, description?: string) => void
}

export const AddWordForm: React.FC<AddWordFormProps> = ({
  currentPlatform,
  getPlatformTypeText,
  onAdd
}) => {
  const [newWord, setNewWord] = useState("")
  const [newDescription, setNewDescription] = useState("")

  if (!currentPlatform) return null

  const handleSubmit = () => {
    if (!newWord.trim()) return
    onAdd(currentPlatform.id, newWord.trim(), newDescription.trim() || undefined)
    setNewWord("")
    setNewDescription("")
  }

  return (
    <div className={styles.section}>
      <h2 className={styles.sectionTitle}>
        添加敏感词到 &quot;{currentPlatform.name}&quot;
        <span className={styles.platformTypeTag}>{getPlatformTypeText(currentPlatform)}</span>
      </h2>
      <div className={styles.addWordForm}>
        <input
          type="text"
          value={newWord}
          onChange={(e) => setNewWord(e.target.value)}
          placeholder="输入敏感词"
          className={styles.input}
        />
        <input
          type="text"
          value={newDescription}
          onChange={(e) => setNewDescription(e.target.value)}
          placeholder="输入描述（可选）"
          className={styles.input}
        />
        <button
          className={styles.addBtn}
          onClick={handleSubmit}
          disabled={!newWord.trim()}
        >
          添加敏感词
        </button>
      </div>
    </div>
  )
}
