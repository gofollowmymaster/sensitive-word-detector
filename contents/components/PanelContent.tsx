import type React from "react"

import type { DetectionResult, DetectionStats } from "~types"


interface PanelContentProps {
  stats: DetectionStats
}

export const PanelContent: React.FC<PanelContentProps> = ({ stats }) => {
  if (stats.totalCount === 0) {
    return (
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
    )
  }

  return (
    <div style={{ maxHeight: "400px", overflow: "auto", padding: "12px" }}>
      {stats.results.map((result) => (
        <div
          key={result.word}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "8px 12px",
            marginBottom: "8px",
            backgroundColor: "#fff2f0",
            border: "1px solid #ffccc7",
            borderRadius: "4px"
          }}>
          <span
            style={{
              color: "#cf1322",
              fontWeight: 500
            }}>
            {result.word}
          </span>
          <span
            style={{
              color: "#ff4d4f",
              fontSize: "12px",
              fontWeight: 600,
              backgroundColor: "#fff",
              padding: "2px 8px",
              borderRadius: "10px"
            }}>
            {result.count}次
          </span>
        </div>
      ))}
    </div>
  )
}
