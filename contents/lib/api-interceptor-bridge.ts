import type { ApiInterceptorMessage } from "~types"

const interceptorScriptUrl = new URL(
  "./page-api-interceptor.ts",
  import.meta.url
).toString()

let isBridgeStarted = false

export function startApiInterceptorBridge(
  onMessage: (message: ApiInterceptorMessage) => void
) {
  if (window.self !== window.top || isBridgeStarted) {
    return
  }

  injectApiInterceptorScript()

  window.addEventListener(
    "message",
    (event: MessageEvent<ApiInterceptorMessage>) => {
      if (event.source !== window) {
        return
      }

      if (event.data?.source !== "sensitive-word-detector") {
        return
      }

      onMessage(event.data)
    },
    false
  )

  isBridgeStarted = true
}

function injectApiInterceptorScript() {
  if (
    (window as Window & { __sensitiveWordApiBridgeInjected?: boolean })
      .__sensitiveWordApiBridgeInjected
  ) {
    return
  }

  const parent = document.head || document.documentElement
  if (!parent) {
    return
  }

  const script = document.createElement("script")
  script.src = interceptorScriptUrl
  script.async = false
  script.onload = () => {
    script.remove()
  }

  parent.appendChild(script)

  ;(
    window as Window & {
      __sensitiveWordApiBridgeInjected?: boolean
    }
  ).__sensitiveWordApiBridgeInjected = true
}
