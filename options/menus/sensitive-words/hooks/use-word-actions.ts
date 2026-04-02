import { message } from "antd"
import { useCallback, useState } from "react"

import { wordStorage } from "~storage/word-storage"
import type { SensitiveWord } from "~types"

interface UseWordActionsProps {
  reloadAll: () => Promise<void>
  showSaveStatus: (message: string) => void
}

export function useWordActions({
  reloadAll,
  showSaveStatus
}: UseWordActionsProps) {
  const [wordModalState, setWordModalState] = useState<{
    mode: "create" | "edit"
    platformId: string
    word?: SensitiveWord
  } | null>(null)

  const handleAddWord = useCallback(
    async (platformId: string, word: string) => {
      if (!platformId || !word.trim()) return

      if (platformId.startsWith("cloud-")) {
        await wordStorage.addWordToCloudPlatform(platformId, word.trim())
      } else {
        await wordStorage.addWord(platformId, word.trim())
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
    async (platformId: string, wordId: string, newWord: string) => {
      if (!newWord.trim()) return

      if (platformId.startsWith("cloud-")) {
        await wordStorage.updateWordInCloudPlatform(platformId, wordId, {
          word: newWord.trim()
        })
      } else {
        await wordStorage.updateWord(platformId, wordId, {
          word: newWord.trim()
        })
      }

      setWordModalState(null)
      await reloadAll()
      showSaveStatus("敏感词修改成功！")
    },
    [reloadAll, showSaveStatus]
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
