import { useState, useEffect } from "react"
import type React from "react"
import styles from "../styles.module.css"

interface WordEditFormProps {
  initialValue: string
  onSave: (value: string) => void
  onCancel: () => void
}

export const WordEditForm: React.FC<WordEditFormProps> = ({
  initialValue,
  onSave,
  onCancel
}) => {
  const [editValue, setEditValue] = useState(initialValue)

  useEffect(() => {
    setEditValue(initialValue)
  }, [initialValue])

  const handleSave = () => {
    if (!editValue.trim()) return
    onSave(editValue.trim())
  }

  return (
    <div className={styles.editForm}>
      <input
        type="text"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        className={styles.editInput}
        autoFocus
      />
      <button
        className={styles.saveBtn}
        onClick={handleSave}
      >
        保存
      </button>
      <button
        className={styles.cancelBtn}
        onClick={onCancel}
      >
        取消
      </button>
    </div>
  )
}
