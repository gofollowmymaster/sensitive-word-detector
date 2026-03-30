import type React from "react"
import type { DetectionStats, DetectionResult } from "~types"
import { PlatformGroup } from "./PlatformGroup"

interface PanelContentProps {
  stats: DetectionStats
}

export const PanelContent: React.FC<PanelContentProps> = ({ stats }) => {
  const groupedByPlatform = stats.results.reduce(
    (acc, result) => {
      if (!acc[result.platformName]) {
        acc[result.platformName] = []
      }
      acc[result.platformName].push(result)
      return acc
    },
    {} as Record<string, DetectionResult[]>
  )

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
      {Object.entries(groupedByPlatform).map(([platformName, results]) => (
        <PlatformGroup
          key={platformName}
          platformName={platformName}
          results={results}
        />
      ))}
    </div>
  )
}
