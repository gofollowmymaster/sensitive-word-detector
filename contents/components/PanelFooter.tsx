import type React from "react"
import type { DetectionStats } from "~types"

interface PanelFooterProps {
  stats: DetectionStats
}

export const PanelFooter: React.FC<PanelFooterProps> = ({ stats }) => {
  if (stats.totalCount === 0) return null

  return (
    <div
      style={{
        padding: "12px 16px",
        borderTop: "1px solid #e8e8e8",
        backgroundColor: "#fafafa",
        borderRadius: "0 0 8px 8px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center"
      }}>
      <span style={{ color: "#8c8c8c", fontSize: "13px" }}>总计</span>
      <span style={{ color: "#ff4d4f", fontWeight: 600, fontSize: "16px" }}>
        {stats.totalCount} 个敏感词
      </span>
    </div>
  )
}
