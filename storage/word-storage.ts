import { STORAGE_KEYS } from "~constants"

import * as cloudPlatformLocalWord from "./cloud-platform-local-word-storage"
import * as cloudWord from "./cloud-word-storage"
import * as platform from "./platform-storage"

// Wire lazy callbacks to break circular dependencies
platform.setGetLibrary(cloudWord.getLibrary)
platform.setSaveLibrary(cloudWord.saveLibrary)
platform.setGetMergedLibrary(cloudWord.getMergedLibrary)

class WordStorage {
  // ==================== 平台查询 ====================
  getPlatforms = platform.getPlatforms
  getPlatformById = platform.getPlatformById
  getCurrentPlatformId = platform.getCurrentPlatformId
  setCurrentPlatformId = platform.setCurrentPlatformId
  getCurrentPlatform = platform.getCurrentPlatform
  findMatchingPlatformByDomain = platform.findMatchingPlatformByDomain
  resolveActivePlatform = platform.resolveActivePlatform
  getEnabledPlatforms = platform.getEnabledPlatforms

  // ==================== 平台 CRUD ====================
  addPlatform = platform.addPlatform
  updatePlatform = platform.updatePlatform
  deletePlatform = platform.deletePlatform
  togglePlatform = platform.togglePlatform

  // ==================== 词 CRUD ====================
  addWord = platform.addWord
  updateWord = platform.updateWord
  deleteWord = platform.deleteWord
  toggleWordEnabled = platform.toggleWordEnabled
  getAllWordsFromEnabledPlatforms = platform.getAllWordsFromEnabledPlatforms
  getWordsForDomain = platform.getWordsForDomain

  // ==================== 本地平台域名管理 ====================
  updatePlatformDomains = platform.updatePlatformDomains
  addDomainToPlatform = platform.addDomainToPlatform
  removeDomainFromPlatform = platform.removeDomainFromPlatform

  // ==================== 检测设置 ====================
  isDetectionEnabled = platform.isDetectionEnabled
  setDetectionEnabled = platform.setDetectionEnabled
  isApiDetectionEnabled = platform.isApiDetectionEnabled
  setApiDetectionEnabled = platform.setApiDetectionEnabled
  isAutoSwitchByDomainEnabled = platform.isAutoSwitchByDomainEnabled
  setAutoSwitchByDomainEnabled = platform.setAutoSwitchByDomainEnabled
  getDetectionSettings = platform.getDetectionSettings
  isCaseSensitive = platform.isCaseSensitive
  setCaseSensitive = platform.setCaseSensitive

  // ==================== 词库 CRUD ====================
  getLibrary = cloudWord.getLibrary
  saveLibrary = cloudWord.saveLibrary

  // ==================== 云端词库管理 ====================
  getCloudWordsBySupplier = cloudWord.getCloudWordsBySupplier
  getCloudWords = cloudWord.getCloudWords
  saveCloudWordsBySupplier = cloudWord.saveCloudWordsBySupplier
  saveCloudWords = cloudWord.saveCloudWords
  clearCloudWords = cloudWord.clearCloudWords
  getLastSyncTime = cloudWord.getLastSyncTime
  setLastSyncTime = cloudWord.setLastSyncTime
  getMergedLibrary = cloudWord.getMergedLibrary
  isCloudWord = cloudWord.isCloudWord
  syncCloudWords = cloudWord.syncCloudWords
  getCloudWordsStats = cloudWord.getCloudWordsStats

  // ==================== 云端平台域名管理 ====================
  getCloudPlatformDomains = cloudWord.getCloudPlatformDomains
  addDomainToCloudPlatform = cloudWord.addDomainToCloudPlatform
  removeDomainFromCloudPlatform = cloudWord.removeDomainFromCloudPlatform

  // ==================== 云端平台本地词管理 ====================
  getCloudPlatformLocalWords = cloudPlatformLocalWord.getCloudPlatformLocalWords
  addWordToCloudPlatform = cloudPlatformLocalWord.addWordToCloudPlatform
  updateWordInCloudPlatform = cloudPlatformLocalWord.updateWordInCloudPlatform
  deleteWordFromCloudPlatform =
    cloudPlatformLocalWord.deleteWordFromCloudPlatform
  toggleWordEnabledInCloudPlatform =
    cloudPlatformLocalWord.toggleWordEnabledInCloudPlatform

  // ==================== 重置 ====================
  async resetToDefault(): Promise<void> {
    await this.saveLibrary({ version: "1.0.0", platforms: [] })
    await cloudWord.clearCloudWords()
    await cloudPlatformLocalWord.clearAllCloudPlatformLocalWords()
    await chrome.storage.local.remove(STORAGE_KEYS.CLOUD_PLATFORM_DOMAINS)
    await chrome.storage.local.remove(STORAGE_KEYS.CLOUD_PLATFORM_NAMES)
    await this.setLastSyncTime(null)
    await this.setCurrentPlatformId(null)
    await this.setDetectionEnabled(true)
    await this.setApiDetectionEnabled(false)
    await this.setAutoSwitchByDomainEnabled(false)
    await this.setCaseSensitive(false)
  }
}

export const wordStorage = new WordStorage()
