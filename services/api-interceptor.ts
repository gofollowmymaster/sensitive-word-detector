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
    const xhrPrototype = window.XMLHttpRequest?.prototype
    if (!xhrPrototype) {
      return
    }

    const prototypeWithFlags = xhrPrototype as XMLHttpRequest["prototype"] & {
      __sensitiveWordOpenPatched?: boolean
      __sensitiveWordSendPatched?: boolean
    }

    const requestMetaMap = new WeakMap<
      XMLHttpRequest,
      {
        requestId: string
        method: string
        url: string
      }
    >()

    if (!prototypeWithFlags.__sensitiveWordOpenPatched) {
      const originalOpen = xhrPrototype.open

      xhrPrototype.open = function (
        this: XMLHttpRequest,
        _method: string,
        _url: string | URL,
        async?: boolean,
        username?: string | null,
        password?: string | null
      ) {
        requestMetaMap.set(this, {
          requestId: generateRequestId(),
          method: String(_method || "GET").toUpperCase(),
          url: resolveUrl(_url)
        })

        return originalOpen.call(
          this,
          _method,
          _url,
          async ?? true,
          username,
          password
        )
      }

      prototypeWithFlags.__sensitiveWordOpenPatched = true
    }

    if (!prototypeWithFlags.__sensitiveWordSendPatched) {
      const originalSend = xhrPrototype.send

      xhrPrototype.send = function (
        this: XMLHttpRequest,
        body?: Document | XMLHttpRequestBodyInit | null
      ) {
        const meta = requestMetaMap.get(this) || {
          requestId: generateRequestId(),
          method: "GET",
          url: ""
        }

        postMessageToContent("api-request", {
          requestId: meta.requestId,
          url: meta.url,
          method: meta.method,
          body: body ? String(body) : undefined,
          timestamp: Date.now()
        })

        this.addEventListener(
          "loadend",
          () => {
            postMessageToContent("api-response", {
              requestId: meta.requestId,
              url: meta.url,
              method: meta.method,
              status: this.status,
              body: getSafeXhrResponseBody(this),
              timestamp: Date.now()
            })
          },
          { once: true }
        )

        return originalSend.call(this, body)
      }

      prototypeWithFlags.__sensitiveWordSendPatched = true
    }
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
        init?.method?.toUpperCase() || request?.method?.toUpperCase() || "GET"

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
