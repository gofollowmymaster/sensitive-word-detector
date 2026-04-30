import { useEffect, useState } from "react"
import type React from "react"

import type { DetectionStats } from "~types"

import { ApiDetectionPanel } from "./api-detection-panel"

interface PanelContentProps {
  stats: DetectionStats
}

export const PanelContent: React.FC<PanelContentProps> = ({ stats }) => {
  const [activeTab, setActiveTab] = useState<"page" | "api">("page")
  const [activeWord, setActiveWord] = useState<string | null>(null)
  const [activePosition, setActivePosition] = useState(0)
  const [highlightTotal, setHighlightTotal] = useState(0)
  const isActiveWord = (word: string) =>
    activeWord !== null && word.toLowerCase() === activeWord.toLowerCase()

  useEffect(() => {
    setActiveWord(null)
    setActivePosition(0)
    setHighlightTotal(stats.totalCount)
    window.dispatchEvent(new CustomEvent("CLEAR_SENSITIVE_WORD_NAVIGATION"))
  }, [stats.results, stats.totalCount])

  useEffect(() => {
    const handleNavigationChanged = (event: Event) => {
      const customEvent = event as CustomEvent<{
        word: string | null
        index: number
        total: number
      }>

      setActiveWord(customEvent.detail.word)
      setActivePosition(customEvent.detail.index)
      setHighlightTotal(customEvent.detail.total)
    }

    window.addEventListener(
      "SENSITIVE_WORD_NAVIGATION_CHANGED",
      handleNavigationChanged
    )

    return () => {
      window.removeEventListener(
        "SENSITIVE_WORD_NAVIGATION_CHANGED",
        handleNavigationChanged
      )
    }
  }, [])

  const handleNavigate = (direction: "prev" | "next") => {
    if (stats.totalCount === 0) {
      return
    }

    window.dispatchEvent(
      new CustomEvent("NAVIGATE_TO_SENSITIVE_WORD", {
        detail: { direction }
      })
    )
  }

  return (
    <div style={{ maxHeight: "400px", overflow: "hidden" }}>
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid #f0f0f0",
          backgroundColor: "#fafafa"
        }}>
        <button
          onClick={() => setActiveTab("page")}
          style={{
            flex: 1,
            border: "none",
            background: "transparent",
            padding: "10px 0",
            cursor: "pointer",
            color: activeTab === "page" ? "#1677ff" : "#595959",
            fontWeight: activeTab === "page" ? 600 : 400
          }}>
          页面检测
        </button>
        <button
          onClick={() => setActiveTab("api")}
          style={{
            flex: 1,
            border: "none",
            background: "transparent",
            padding: "10px 0",
            cursor: "pointer",
            color: activeTab === "api" ? "#1677ff" : "#595959",
            fontWeight: activeTab === "api" ? 600 : 400
          }}>
          接口检测
        </button>
      </div>

      {activeTab === "page" ? (
        stats.totalCount === 0 ? (
          <div style={{ maxHeight: "400px", overflow: "auto" }}>
            <div
              style={{
                padding: "24px 16px",
                textAlign: "center",
                color: "#8c8c8c"
              }}>
              未检测到敏感词
            </div>
          </div>
        ) : (
          <div
            style={{ maxHeight: "400px", overflow: "auto", padding: "12px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "10px"
              }}>
              <span
                style={{ color: "#595959", lineHeight: 1, fontSize: "12px" }}>
                位置 {activePosition} / {highlightTotal}
              </span>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  onClick={() => handleNavigate("prev")}
                  style={{
                    borderRadius: "999px",
                    border: "1px solid #f0f0f0",
                    backgroundColor: "#ffffff",
                    padding: "2px 8px",
                    fontSize: "12px",
                    color: "#8c8c8c",
                    cursor: "pointer",
                    lineHeight: 1.2
                  }}>
                  上一个
                </button>
                <button
                  onClick={() => handleNavigate("next")}
                  style={{
                    borderRadius: "999px",
                    border: "1px solid #f0f0f0",
                    backgroundColor: "#ffffff",
                    padding: "2px 8px",
                    fontSize: "12px",
                    color: "#8c8c8c",
                    cursor: "pointer",
                    lineHeight: 1.2
                  }}>
                  下一个
                </button>
              </div>
            </div>
            {stats.results.map((result) => (
              <div
                key={result.word}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "8px",
                  borderRadius: "4px",
                  padding: "8px 12px",
                  backgroundColor: isActiveWord(result.word)
                    ? "#e6f4ff"
                    : "#fff2f0",
                  border: isActiveWord(result.word)
                    ? "1px solid #91caff"
                    : "1px solid #ffccc7"
                }}>
                <span
                  style={{
                    fontWeight: 500,
                    color: isActiveWord(result.word) ? "#0958d9" : "#cf1322"
                  }}>
                  {result.word}
                </span>
                <span
                  style={{
                    borderRadius: "10px",
                    backgroundColor: "#ffffff",
                    padding: "2px 8px",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: isActiveWord(result.word) ? "#1677ff" : "#ff4d4f"
                  }}>
                  {result.count}次
                </span>
              </div>
            ))}
          </div>
        )
      ) : (
        <ApiDetectionPanel />
      )}
    </div>
  )
}
