import type React from "react"
import type { DetectionStats, Platform } from "~types"

interface PanelHeaderProps {
  stats: DetectionStats
  collapsed: boolean
  isDragging: boolean
  currentPlatform: Platform | null
  onToggleCollapse: () => void
  onMouseDown: (e: React.MouseEvent) => void
}

export const PanelHeader: React.FC<PanelHeaderProps> = ({
  stats,
  collapsed,
  isDragging,
  currentPlatform,
  onToggleCollapse,
  onMouseDown
}) => {
  return (
    <div
      onMouseDown={onMouseDown}
      style={{
        padding: "12px 16px",
        borderBottom: collapsed ? "none" : "1px solid #e8e8e8",
        backgroundColor: "#fafafa",
        borderRadius: "8px 8px 0 0",
        cursor: isDragging ? "grabbing" : "grab"
      }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontWeight: 600, color: "#262626" }}>敏感词检测</span>
          <span
            style={{
              backgroundColor: stats.totalCount > 0 ? "#ff4d4f" : "#52c41a",
              color: "#fff",
              padding: "2px 8px",
              borderRadius: "10px",
              fontSize: "12px",
              fontWeight: 600
            }}>
            {stats.totalCount}
          </span>
        </div>
        <button
          onClick={onToggleCollapse}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "4px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#8c8c8c"
          }}>
          {collapsed ? "▼" : "▲"}
        </button>
      </div>
      {!collapsed && (
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span style={{ fontSize: "12px", color: "#8c8c8c" }}>当前平台:</span>
          <span
            style={{
              fontSize: "12px",
              color: currentPlatform ? "#1890ff" : "#8c8c8c",
              fontWeight: 500,
              backgroundColor: currentPlatform ? "#e6f7ff" : "#f5f5f5",
              padding: "2px 8px",
              borderRadius: "4px"
            }}>
            {currentPlatform ? currentPlatform.name : "未匹配"}
          </span>
        </div>
      )}
    </div>
  )
}
