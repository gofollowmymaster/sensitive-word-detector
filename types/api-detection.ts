export interface ApiRequestInfo {
  id: string
  url: string
  method: string
  body?: string
  timestamp: number
}

export interface ApiResponseInfo {
  status: number
  body?: string
  timestamp: number
}

export interface ApiDetectedWord {
  word: string
  count: number
  paths: string[]
}

export type DetectionLocation = "request" | "response"

export interface ApiDetectionResult {
  id: string
  request: Omit<ApiRequestInfo, "body">
  response?: Omit<ApiResponseInfo, "body">
  detectedWords: ApiDetectedWord[]
  totalCount: number
  locations: DetectionLocation[]
  detectedAt: number
}

export interface ApiInterceptorPayload {
  requestId: string
  url: string
  method: string
  body?: string
  status?: number
  timestamp: number
}

export interface ApiInterceptorMessage {
  source: "sensitive-word-detector"
  type: "api-request" | "api-response"
  data: ApiInterceptorPayload
}
