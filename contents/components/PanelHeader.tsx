import type React from "react"

import type { Platform } from "~types"

interface PanelHeaderProps {
  collapsed: boolean
  isDragging: boolean
  currentPlatform: Platform | null
  pageDetectionTotal: number
  onToggleCollapse: () => void
  onMouseDown: (e: React.MouseEvent) => void
}

export const PanelHeader: React.FC<PanelHeaderProps> = ({
  collapsed,
  isDragging,
  currentPlatform,
  pageDetectionTotal,
  onToggleCollapse,
  onMouseDown
}) => {
  const hasDetections = pageDetectionTotal > 0
  const collapsedLabel = hasDetections ? `${pageDetectionTotal} 条` : "0 条"

  return (
    <div
      onMouseDown={onMouseDown}
      style={{
        userSelect: "none",
        padding: collapsed ? 0 : "12px 16px",
        borderBottom: collapsed ? "none" : "1px solid #e8e8e8",
        backgroundColor: collapsed ? "transparent" : "#fafafa",
        borderRadius: collapsed ? "999px" : "8px 8px 0 0",
        cursor: isDragging ? "grabbing" : "grab"
      }}>
      {collapsed ? (
        <button
          onClick={onToggleCollapse}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            border: `1px solid ${hasDetections ? "#ffd591" : "#b7eb8f"}`,
            backgroundColor: hasDetections ? "#fff7e6" : "#f6ffed",
            color: hasDetections ? "#d46b08" : "#389e0d",
            padding: "6px 10px",
            cursor: "pointer",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 600,
            lineHeight: 1,
            boxShadow: hasDetections
              ? "0 6px 18px rgba(212, 107, 8, 0.12)"
              : "0 6px 18px rgba(56, 158, 13, 0.12)",
            transition: "none"
          }}>
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "999px",
              backgroundColor: hasDetections ? "#fa8c16" : "#52c41a",
              flexShrink: 0
            }}
          />
          <span style={{ whiteSpace: "nowrap" }}>{collapsedLabel}</span>
          <span
            style={{
              fontSize: "11px",
              color: hasDetections ? "#d46b08" : "#389e0d",
              opacity: 0.72
            }}>
            ▼
          </span>
        </button>
      ) : (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "8px"
            }}>
            <span
              style={{
                flex: 1,
                fontWeight: 600,
                color: "#262626",
                lineHeight: 1.4,
                transition: "color 180ms ease"
              }}>
              敏感词检测
            </span>
            <button
              onClick={onToggleCollapse}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "none",
                background: "transparent",
                cursor: "pointer",
                padding: "4px",
                color: "#8c8c8c",
                transition:
                  "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), color 180ms ease"
              }}>
              ▲
            </button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ color: "#8c8c8c", fontSize: "12px" }}>
              当前平台:
            </span>
            <span
              style={{
                borderRadius: "4px",
                padding: "2px 8px",
                fontSize: "12px",
                fontWeight: 500,
                color: currentPlatform ? "#1890ff" : "#8c8c8c",
                backgroundColor: currentPlatform ? "#e6f7ff" : "#f5f5f5",
                transition:
                  "background-color 180ms ease, color 180ms ease, opacity 180ms ease"
              }}>
              {currentPlatform ? currentPlatform.name : "未匹配"}
            </span>
          </div>
        </>
      )}
    </div>
  )
}
