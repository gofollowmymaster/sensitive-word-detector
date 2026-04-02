import { apiDetector } from "~services/api-detector"
import { wordStorage } from "~storage/word-storage"
import type {
  ApiDetectionResult,
  ApiInterceptorMessage,
  ApiRequestInfo,
  ApiResponseInfo,
  Platform
} from "~types"
import { DomainMatcher } from "~utils/domain-matcher"

import { apiDetectionStore } from "./lib/api-detection-store"
import { startApiInterceptorBridge } from "./lib/api-interceptor-bridge"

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

async function handleInterceptorMessage(message: ApiInterceptorMessage) {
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

  const request = apiDetectionStore.consumePendingRequest(message.data.requestId)
  if (!request) {
    return
  }

  const detectionEnabled = await wordStorage.isDetectionEnabled()
  if (!detectionEnabled) {
    return
  }

  const platform = await getMatchingPlatformByUrl(message.data.url)
  if (!platform || platform.words.length === 0) {
    return
  }

  const caseSensitive = await wordStorage.isCaseSensitive()

  apiDetector.init(
    platform.words.filter((word) => word.enabled !== false).map((word) => word.word),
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

async function getMatchingPlatformByUrl(url: string): Promise<Platform | null> {
  const requestDomain = DomainMatcher.extractDomain(url)
  if (!requestDomain) {
    return null
  }

  const platforms = await wordStorage.getPlatforms()
  const [platform] = DomainMatcher.findMatchingPlatforms(platforms, requestDomain)
  return platform || null
}

function handleRuntimeMessages() {
  chrome.runtime.onMessage.addListener((message) => {
    const msg = message as {
      type: string
      enabled?: boolean
      caseSensitive?: boolean
    }

    if (msg.type === "TOGGLE_DETECTION" && msg.enabled === false) {
      apiDetectionStore.clearPendingRequests()
      apiDetectionStore.clearResults()
      dispatchApiResultsChanged()
    }

    if (msg.type === "PLATFORM_CLEARED") {
      apiDetectionStore.clearPendingRequests()
      apiDetectionStore.clearResults()
      dispatchApiResultsChanged()
    }

    if (msg.type === "CASE_SENSITIVE_CHANGED") {
      apiDetectionStore.clearPendingRequests()
      apiDetectionStore.clearResults()
      dispatchApiResultsChanged()
    }
  })
}

export function startApiDetection() {
  startApiInterceptorBridge((message) => {
    void handleInterceptorMessage(message)
  })
  handleRuntimeMessages()
}
