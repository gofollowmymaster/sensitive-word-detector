import { useEffect, useState } from "react"
import type React from "react"

import { apiDetectionStore } from "~contents/lib/api-detection-store"
import type { ApiDetectionResult } from "~types"

export const ApiDetectionPanel: React.FC = () => {
  const [results, setResults] = useState<ApiDetectionResult[]>(
    apiDetectionStore.getResults()
  )
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    return apiDetectionStore.subscribe(() => {
      setResults([...apiDetectionStore.getResults()])
    })
  }, [])

  const handleClear = () => {
    apiDetectionStore.clearResults()
    setExpandedId(null)
  }

  const toggleExpanded = (resultId: string) => {
    setExpandedId((current) => (current === resultId ? null : resultId))
  }

  if (results.length === 0) {
    return (
      <div style={{ maxHeight: "400px", overflow: "auto" }}>
        <div
          style={{
            padding: "24px 16px",
            textAlign: "center",
            color: "#8c8c8c"
          }}>
          暂无接口检测结果
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxHeight: "400px", overflow: "auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "10px 12px",
          borderBottom: "1px solid #f0f0f0",
          backgroundColor: "#fafafa"
        }}>
        <span style={{ color: "#595959", fontSize: "12px" }}>
          共 {results.length} 个接口命中敏感词
        </span>
        <button
          onClick={handleClear}
          style={{
            border: "none",
            background: "none",
            cursor: "pointer",
            color: "#ff4d4f",
            fontSize: "12px",
            padding: 0
          }}>
          清空
        </button>
      </div>

      <div style={{ padding: "12px" }}>
        {results.map((result) => {
          const isExpanded = expandedId === result.id

          return (
            <div
              key={result.id}
              style={{
                marginBottom: "10px",
                border: "1px solid #d9d9d9",
                borderRadius: "6px",
                overflow: "hidden"
              }}>
              <button
                onClick={() => toggleExpanded(result.id)}
                style={{
                  width: "100%",
                  border: "none",
                  backgroundColor: "#fff",
                  padding: "10px 12px",
                  textAlign: "left",
                  cursor: "pointer"
                }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "6px"
                  }}>
                  <span
                    style={{
                      fontSize: "11px",
                      color: "#fff",
                      backgroundColor: getMethodColor(result.request.method),
                      borderRadius: "10px",
                      padding: "2px 8px",
                      fontWeight: 600
                    }}>
                    {result.request.method}
                  </span>
                  <span style={{ color: "#8c8c8c", fontSize: "12px" }}>
                    {formatTime(result.detectedAt)}
                  </span>
                </div>

                <div
                  style={{
                    color: "#262626",
                    fontSize: "12px",
                    marginBottom: "8px",
                    wordBreak: "break-all"
                  }}>
                  {result.request.url}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px"
                  }}>
                  <div
                    style={{
                      display: "flex",
                      gap: "6px",
                      flexWrap: "wrap"
                    }}>
                    {result.detectedWords.slice(0, 3).map((word) => (
                      <span
                        key={word.word}
                        style={{
                          color: "#cf1322",
                          backgroundColor: "#fff1f0",
                          border: "1px solid #ffccc7",
                          borderRadius: "10px",
                          padding: "2px 8px",
                          fontSize: "11px"
                        }}>
                        {word.word}
                        {word.count > 1 ? ` (${word.count})` : ""}
                      </span>
                    ))}
                  </div>
                  <span style={{ color: "#8c8c8c", fontSize: "11px" }}>
                    {getLocationLabel(result)}
                  </span>
                </div>
              </button>

              {isExpanded && (
                <div
                  style={{
                    padding: "10px 12px",
                    borderTop: "1px solid #f0f0f0",
                    backgroundColor: "#fafafa"
                  }}>
                  <div style={{ color: "#8c8c8c", fontSize: "11px" }}>
                    状态码: {result.response?.status ?? "-"}
                  </div>
                  <div
                    style={{
                      marginTop: "8px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px"
                    }}>
                    {result.detectedWords.map((word) => (
                      <div key={word.word}>
                        <div
                          style={{
                            color: "#262626",
                            fontSize: "12px",
                            fontWeight: 600
                          }}>
                          {word.word} · {word.count} 次
                        </div>
                        <div style={{ color: "#8c8c8c", fontSize: "11px" }}>
                          {word.paths.join(" / ")}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function getMethodColor(method: string): string {
  const colorMap: Record<string, string> = {
    GET: "#52c41a",
    POST: "#1677ff",
    PUT: "#faad14",
    PATCH: "#722ed1",
    DELETE: "#ff4d4f"
  }

  return colorMap[method.toUpperCase()] || "#8c8c8c"
}

function getLocationLabel(result: ApiDetectionResult): string {
  if (result.locations.length === 2) {
    return "请求 / 响应"
  }

  return result.locations[0] === "request" ? "请求" : "响应"
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  })
}
