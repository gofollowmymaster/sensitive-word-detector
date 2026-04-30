import { STORAGE_KEYS } from "~constants"
import { apiDetector } from "~services/api-detector"
import { wordStorage } from "~storage/word-storage"
import type {
  ApiDetectionResult,
  ApiInterceptorMessage,
  Platform
} from "~types"
import { DomainMatcher } from "~utils/domain-matcher"

import { apiDetectionStore } from "./lib/api-detection-store"
import { startApiInterceptorBridge } from "./lib/api-interceptor-bridge"

let bridgeStarted = false

function dispatchApiResultsChanged(result?: ApiDetectionResult) {
  window.dispatchEvent(
    new CustomEvent("API_DETECTION_RESULTS_CHANGED", {
      detail: {
        results: apiDetectionStore.getResults(),
        latest: result || null
      }
    })
  )
}

function clearApiDetectionState() {
  apiDetectionStore.clearPendingRequests()
  apiDetectionStore.clearResults()
  dispatchApiResultsChanged()
}

async function getActiveApiPlatform(): Promise<Platform | null> {
  const [detectionEnabled, apiDetectionEnabled] = await Promise.all([
    wordStorage.isDetectionEnabled(),
    wordStorage.isApiDetectionEnabled()
  ])

  if (!detectionEnabled || !apiDetectionEnabled) {
    return null
  }

  const currentDomain = DomainMatcher.getCurrentDomain()
  const platform = await wordStorage.resolveActivePlatform(currentDomain)

  if (!platform) {
    return null
  }

  const enabledWords = platform.words.filter((word) => word.enabled !== false)
  return enabledWords.length > 0 ? platform : null
}

async function refreshApiDetectionState() {
  const platform = await getActiveApiPlatform()

  if (!platform) {
    clearApiDetectionState()
    return
  }

  if (!bridgeStarted) {
    startApiInterceptorBridge((message) => {
      void handleInterceptorMessage(message)
    })
    bridgeStarted = true
  }
}

async function handleInterceptorMessage(message: ApiInterceptorMessage) {
  const platform = await getActiveApiPlatform()
  if (!platform) {
    return
  }

  if (message.type === "api-request") {
    apiDetectionStore.addPendingRequest({
      id: message.data.requestId,
      url: message.data.url,
      method: message.data.method,
      body: message.data.body,
      timestamp: message.data.timestamp
    })
    return
  }

  const request = apiDetectionStore.consumePendingRequest(
    message.data.requestId
  )
  if (!request) {
    return
  }

  const caseSensitive = await wordStorage.isCaseSensitive()

  apiDetector.init(
    platform.words
      .filter((word) => word.enabled !== false)
      .map((word) => word.word),
    { caseSensitive }
  )

  const response = apiDetectionStore.createResponse(
    {
      status: message.data.status || 0,
      body: message.data.body,
      timestamp: message.data.timestamp
    },
    Date.now()
  )

  const result = apiDetector.detect(request, response)
  if (!result) {
    return
  }

  apiDetectionStore.saveResult(result)
  dispatchApiResultsChanged(result)
}

function handleRuntimeMessages() {
  chrome.runtime.onMessage.addListener((message) => {
    const msg = message as {
      type: string
      enabled?: boolean
      caseSensitive?: boolean
    }

    if (msg.type === "TOGGLE_DETECTION" && msg.enabled === false) {
      clearApiDetectionState()
    }

    if (
      msg.type === "TOGGLE_DETECTION" ||
      msg.type === "PLATFORM_CHANGED" ||
      msg.type === "REFRESH_WORDS"
    ) {
      void refreshApiDetectionState()
    }

    if (msg.type === "PLATFORM_CLEARED") {
      clearApiDetectionState()
    }

    if (msg.type === "CASE_SENSITIVE_CHANGED") {
      clearApiDetectionState()
    }
  })
}

function handleStorageChanges() {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") {
      return
    }

    if (
      changes[STORAGE_KEYS.DETECTION_ENABLED] ||
      changes[STORAGE_KEYS.API_DETECTION_ENABLED] ||
      changes[STORAGE_KEYS.AUTO_SWITCH_BY_DOMAIN] ||
      changes[STORAGE_KEYS.CURRENT_PLATFORM]
    ) {
      void refreshApiDetectionState()
    }
  })
}

export function startApiDetection() {
  handleRuntimeMessages()
  handleStorageChanges()
  void refreshApiDetectionState()
}
