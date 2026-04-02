import type {
  ApiDetectionResult,
  ApiRequestInfo,
  ApiResponseInfo
} from "~types"

const MAX_RESULTS = 50

type StoreListener = () => void

class ApiDetectionStore {
  private pendingRequests = new Map<string, ApiRequestInfo>()
  private results: ApiDetectionResult[] = []
  private listeners = new Set<StoreListener>()

  addPendingRequest(request: ApiRequestInfo): void {
    this.pendingRequests.set(request.id, request)
  }

  consumePendingRequest(requestId: string): ApiRequestInfo | null {
    const request = this.pendingRequests.get(requestId) || null
    this.pendingRequests.delete(requestId)
    return request
  }

  clearPendingRequests(): void {
    this.pendingRequests.clear()
  }

  getResults(): ApiDetectionResult[] {
    return this.results
  }

  saveResult(result: ApiDetectionResult): void {
    const dedupeKey = this.getRequestKey(result.request.method, result.request.url)
    const nextResults = this.results.filter((item) => {
      return this.getRequestKey(item.request.method, item.request.url) !== dedupeKey
    })

    nextResults.unshift(result)
    this.results = nextResults.slice(0, MAX_RESULTS)
    this.emit()
  }

  clearResults(): void {
    this.results = []
    this.emit()
  }

  createResponse(
    response: ApiResponseInfo | null,
    fallbackTimestamp: number
  ): ApiResponseInfo | undefined {
    if (!response) {
      return undefined
    }

    return {
      status: response.status,
      body: response.body,
      timestamp: response.timestamp || fallbackTimestamp
    }
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener)

    return () => {
      this.listeners.delete(listener)
    }
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener())
  }

  private getRequestKey(method: string, url: string): string {
    return `${method.toUpperCase()}:${url}`
  }
}

export const apiDetectionStore = new ApiDetectionStore()
