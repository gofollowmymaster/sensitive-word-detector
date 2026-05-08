import { STORAGE_KEYS } from "~constants"
import type {
  CloudPlatformLocalWords,
  SensitiveWord,
  SensitiveWordSeverity
} from "~types"

import { normalizeSensitiveWord } from "./helpers"

export async function getAllCloudPlatformLocalWords(): Promise<CloudPlatformLocalWords> {
  const result = await chrome.storage.local.get(
    STORAGE_KEYS.CLOUD_PLATFORM_LOCAL_WORDS
  )
  const localWords = result[STORAGE_KEYS.CLOUD_PLATFORM_LOCAL_WORDS] || {}

  return Object.fromEntries(
    Object.entries(localWords).map(([platformId, words]) => [
      platformId,
      (words as Array<Partial<SensitiveWord> & { keyword?: string }>).map(
        (word) => normalizeSensitiveWord(word)
      )
    ])
  )
}

export async function getCloudPlatformLocalWords(
  platformId: string
): Promise<SensitiveWord[]> {
  const allLocalWords = await getAllCloudPlatformLocalWords()
  return allLocalWords[platformId] || []
}

export async function saveCloudPlatformLocalWords(
  platformId: string,
  words: SensitiveWord[]
): Promise<void> {
  const allLocalWords = await getAllCloudPlatformLocalWords()
  allLocalWords[platformId] = words
  await chrome.storage.local.set({
    [STORAGE_KEYS.CLOUD_PLATFORM_LOCAL_WORDS]: allLocalWords
  })
}

export async function addWordToCloudPlatform(
  platformId: string,
  word: string,
  severity: SensitiveWordSeverity = "normal"
): Promise<SensitiveWord> {
  const localWords = await getCloudPlatformLocalWords(platformId)
  const newWord: SensitiveWord = {
    id: `local-${Date.now()}`,
    word: word.trim(),
    enabled: true,
    source: "local",
    severity
  }
  localWords.push(newWord)
  await saveCloudPlatformLocalWords(platformId, localWords)
  return newWord
}

export async function updateWordInCloudPlatform(
  platformId: string,
  wordId: string,
  updates: Partial<SensitiveWord>
): Promise<void> {
  const localWords = await getCloudPlatformLocalWords(platformId)
  const index = localWords.findIndex((w) => w.id === wordId)
  if (index !== -1) {
    localWords[index] = { ...localWords[index], ...updates }
    await saveCloudPlatformLocalWords(platformId, localWords)
  }
}

export async function deleteWordFromCloudPlatform(
  platformId: string,
  wordId: string
): Promise<void> {
  const localWords = await getCloudPlatformLocalWords(platformId)
  const filteredWords = localWords.filter((w) => w.id !== wordId)
  await saveCloudPlatformLocalWords(platformId, filteredWords)
}

export async function toggleWordEnabledInCloudPlatform(
  platformId: string,
  wordId: string,
  enabled: boolean
): Promise<void> {
  const localWords = await getCloudPlatformLocalWords(platformId)
  const cloudId = wordId.replace(/^cloud-/, "")
  const index = localWords.findIndex(
    (word) => word.id === wordId || word.cloudId === cloudId
  )

  if (index !== -1) {
    localWords[index] = {
      ...localWords[index],
      enabled
    }

    await saveCloudPlatformLocalWords(platformId, localWords)
    return
  }

  if (!wordId.startsWith("cloud-")) {
    throw new Error("Word not found")
  }

  localWords.push({
    id: `override-${cloudId}`,
    word: "",
    cloudId,
    enabled,
    source: "cloud"
  })

  await saveCloudPlatformLocalWords(platformId, localWords)
}

export async function clearAllCloudPlatformLocalWords(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEYS.CLOUD_PLATFORM_LOCAL_WORDS)
}
