import { useState } from "react"
import type React from "react"

import type { DetectionStats } from "~types"

import { ApiDetectionPanel } from "./api-detection-panel"

interface PanelContentProps {
  stats: DetectionStats
}

export const PanelContent: React.FC<PanelContentProps> = ({ stats }) => {
  const [activeTab, setActiveTab] = useState<"page" | "api">("page")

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
            background: "none",
            cursor: "pointer",
            padding: "10px 0",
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
            background: "none",
            cursor: "pointer",
            padding: "10px 0",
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
      ) : (
        <ApiDetectionPanel />
      )}
    </div>
  )
}
