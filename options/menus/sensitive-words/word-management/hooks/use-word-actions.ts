import { message } from "antd"
import { useCallback, useState } from "react"

import { wordStorage } from "~storage/word-storage"
import type { SensitiveWord, SensitiveWordSeverity } from "~types"

interface UseWordActionsProps {
  reloadAll: () => Promise<void>
}

interface WordFormPayload {
  word: string
  severity: SensitiveWordSeverity
}

export function useWordActions({ reloadAll }: UseWordActionsProps) {
  const [wordModalState, setWordModalState] = useState<{
    mode: "create" | "edit"
    platformId: string
    word?: SensitiveWord
  } | null>(null)

  const handleAddWord = useCallback(
    async (platformId: string, payload: WordFormPayload) => {
      if (!platformId || !payload.word.trim()) return

      if (platformId.startsWith("cloud-")) {
        await wordStorage.addWordToCloudPlatform(
          platformId,
          payload.word.trim(),
          payload.severity
        )
      } else {
        await wordStorage.addWord(
          platformId,
          payload.word.trim(),
          payload.severity
        )
      }

      setWordModalState(null)
      await reloadAll()
      message.success("敏感词添加成功！")
    },
    [reloadAll]
  )

  const handleDeleteWord = useCallback(
    async (platformId: string, wordId: string) => {
      if (platformId.startsWith("cloud-")) {
        await wordStorage.deleteWordFromCloudPlatform(platformId, wordId)
      } else {
        await wordStorage.deleteWord(platformId, wordId)
      }

      await reloadAll()
      message.success("敏感词删除成功！")
    },
    [reloadAll]
  )

  const handleUpdateWord = useCallback(
    async (platformId: string, wordId: string, payload: WordFormPayload) => {
      if (!payload.word.trim()) return

      if (platformId.startsWith("cloud-")) {
        await wordStorage.updateWordInCloudPlatform(platformId, wordId, {
          word: payload.word.trim(),
          severity: payload.severity
        })
      } else {
        await wordStorage.updateWord(platformId, wordId, {
          word: payload.word.trim(),
          severity: payload.severity
        })
      }

      setWordModalState(null)
      await reloadAll()
      message.success("敏感词修改成功！")
    },
    [reloadAll]
  )

  const handleToggleWordEnabled = useCallback(
    async (platformId: string, wordId: string, enabled: boolean) => {
      if (platformId.startsWith("cloud-")) {
        await wordStorage.toggleWordEnabledInCloudPlatform(
          platformId,
          wordId,
          enabled
        )
      } else {
        await wordStorage.toggleWordEnabled(platformId, wordId, enabled)
      }

      await reloadAll()
    },
    [reloadAll]
  )

  const openCreateWordModal = useCallback((platformId: string) => {
    setWordModalState({
      mode: "create",
      platformId
    })
  }, [])

  const openEditWordModal = useCallback(
    (platformId: string, word: SensitiveWord) => {
      setWordModalState({
        mode: "edit",
        platformId,
        word
      })
    },
    []
  )

  const closeWordModal = useCallback(() => {
    setWordModalState(null)
  }, [])

  return {
    wordModalState,
    handleAddWord,
    handleDeleteWord,
    handleUpdateWord,
    handleToggleWordEnabled,
    openCreateWordModal,
    openEditWordModal,
    closeWordModal
  }
}
