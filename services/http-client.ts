import { API_CONFIG, SYNC_TIMEOUT } from "~constants"

interface RequestConfig {
  url: string
  method?: "GET" | "POST" | "PUT" | "DELETE"
  headers?: Record<string, string>
  body?: unknown
  timeout?: number
}

class HttpClient {
  private baseURL: string
  private defaultHeaders: Record<string, string>
  private timeout: number

  constructor(baseURL: string, authKey: string, timeout = SYNC_TIMEOUT) {
    this.baseURL = baseURL
    this.defaultHeaders = {
      "Content-Type": "application/json",
      Authorization: authKey
    }
    this.timeout = timeout
  }

  private async request<T>(config: RequestConfig): Promise<T> {
    const { url, method = "GET", headers = {}, body } = config

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)

    try {
      const response = await fetch(`${this.baseURL}${url}`, {
        method,
        headers: { ...this.defaultHeaders, ...headers },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(
          `API 请求失败: ${response.status} ${response.statusText}`
        )
      }

      return await response.json()
    } catch (error) {
      clearTimeout(timeoutId)
      if (error instanceof Error) {
        if (error.name === "AbortError") {
          throw new Error("请求超时，请检查网络连接")
        }
        throw error
      }
      throw new Error("未知错误")
    }
  }

  async get<T>(url: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ url, method: "GET", headers })
  }

  async post<T>(
    url: string,
    body?: unknown,
    headers?: Record<string, string>
  ): Promise<T> {
    return this.request<T>({ url, method: "POST", body, headers })
  }

  async put<T>(
    url: string,
    body?: unknown,
    headers?: Record<string, string>
  ): Promise<T> {
    return this.request<T>({ url, method: "PUT", body, headers })
  }

  async delete<T>(url: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ url, method: "DELETE", headers })
  }
}

// 单例实例缓存
let singletonInstance: HttpClient | null = null
let singletonConfig: {
  baseURL: string
  authKey: string
  timeout?: number
} | null = null

/**
 * 获取 HttpClient 实例
 * 如果配置相同则返回单例，否则创建新实例
 */
export function getHttpClient(
  baseURL: string,
  authKey: string,
  timeout?: number
): HttpClient {
  const isSameConfig =
    singletonInstance &&
    singletonConfig &&
    singletonConfig.baseURL === baseURL &&
    singletonConfig.authKey === authKey &&
    singletonConfig.timeout === timeout

  if (isSameConfig) {
    return singletonInstance
  }

  singletonInstance = new HttpClient(baseURL, authKey, timeout)
  singletonConfig = { baseURL, authKey, timeout }

  return singletonInstance
}

/**
 * 创建新的 HttpClient 实例
 * 每次调用都创建新实例，不缓存
 */
export function createHttpClient(
  baseURL: string,
  authKey: string,
  timeout?: number
): HttpClient {
  return new HttpClient(baseURL, authKey, timeout)
}

export const httpClient = createHttpClient(
  API_CONFIG.BASE_URL,
  API_CONFIG.AUTH_KEY,
  10000
)
