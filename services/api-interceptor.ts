export function initApiInterceptor() {
  if (
    window.self !== window.top ||
    (
      window as Window & {
        __sensitiveWordApiInterceptorInjected?: boolean
      }
    ).__sensitiveWordApiInterceptorInjected
  ) {
    return
  }

  const resolveUrl = (value: unknown) => {
    try {
      return new URL(String(value || ""), window.location.href).toString()
    } catch {
      return String(value || "")
    }
  }

  const generateRequestId = () =>
    `req-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`

  const getSafeXhrResponseBody = (xhr: XMLHttpRequest) => {
    if (xhr.responseType === "" || xhr.responseType === "text") {
      try {
        return xhr.responseText
      } catch {
        return undefined
      }
    }

    return undefined
  }

  const postMessageToContent = (
    type: "api-request" | "api-response",
    data: {
      requestId: string
      url: string
      method: string
      body?: string
      status?: number
      timestamp: number
    }
  ) => {
    window.postMessage(
      {
        source: "sensitive-word-detector",
        type,
        data
      },
      "*"
    )
  }

  const interceptXHR = () => {
    const OriginalXHR = window.XMLHttpRequest

    function InterceptedXHR(this: XMLHttpRequest) {
      const xhr = new OriginalXHR()
      const requestId = generateRequestId()
      let method = "GET"
      let url = ""

      const originalOpen = xhr.open
      const originalSend = xhr.send

      xhr.open = function (
        _method: string,
        _url: string | URL,
        async?: boolean,
        username?: string | null,
        password?: string | null
      ) {
        method = String(_method || "GET").toUpperCase()
        url = resolveUrl(_url)

        return originalOpen.call(
          this,
          _method,
          _url,
          async ?? true,
          username,
          password
        )
      }

      xhr.send = function (body?: Document | XMLHttpRequestBodyInit | null) {
        postMessageToContent("api-request", {
          requestId,
          url,
          method,
          body: body ? String(body) : undefined,
          timestamp: Date.now()
        })

        xhr.addEventListener(
          "loadend",
          () => {
            postMessageToContent("api-response", {
              requestId,
              url,
              method,
              status: xhr.status,
              body: getSafeXhrResponseBody(xhr),
              timestamp: Date.now()
            })
          },
          { once: true }
        )

        return originalSend.call(this, body)
      }

      return xhr
    }

    InterceptedXHR.prototype = OriginalXHR.prototype
    Object.setPrototypeOf(InterceptedXHR, OriginalXHR)
    window.XMLHttpRequest = InterceptedXHR as unknown as typeof XMLHttpRequest
  }

  const interceptFetch = () => {
    const originalFetch = window.fetch

    window.fetch = async function (
      input: RequestInfo | URL,
      init?: RequestInit
    ) {
      const requestId = generateRequestId()
      const request = input instanceof Request ? input : undefined
      const url = resolveUrl(request ? request.url : input)
      const method =
        init?.method?.toUpperCase() ||
        request?.method?.toUpperCase() ||
        "GET"

      let requestBody: string | undefined
      const body = init?.body

      if (typeof body === "string") {
        requestBody = body
      } else if (body instanceof URLSearchParams) {
        requestBody = body.toString()
      }

      postMessageToContent("api-request", {
        requestId,
        url,
        method,
        body: requestBody,
        timestamp: Date.now()
      })

      try {
        const response = await originalFetch.call(window, input, init)
        const clonedResponse = response.clone()
        let responseBody: string | undefined

        try {
          responseBody = await clonedResponse.text()
        } catch {
          responseBody = undefined
        }

        postMessageToContent("api-response", {
          requestId,
          url,
          method,
          status: response.status,
          body: responseBody,
          timestamp: Date.now()
        })

        return response
      } catch (error) {
        postMessageToContent("api-response", {
          requestId,
          url,
          method,
          status: 0,
          timestamp: Date.now()
        })
        throw error
      }
    }
  }

  interceptXHR()
  interceptFetch()
  ;(
    window as Window & {
      __sensitiveWordApiInterceptorInjected?: boolean
    }
  ).__sensitiveWordApiInterceptorInjected = true
}
