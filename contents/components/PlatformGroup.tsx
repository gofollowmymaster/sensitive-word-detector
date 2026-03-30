import type React from "react"
import type { DetectionResult } from "~types"
import { WordList } from "./WordList"

interface PlatformGroupProps {
  platformName: string
  results: DetectionResult[]
}

export const PlatformGroup: React.FC<PlatformGroupProps> = ({
  platformName,
  results
}) => {
  const totalCount = results.reduce((sum, r) => sum + r.count, 0)

  return (
    <div style={{ marginBottom: "12px" }}>
      <div
        style={{
          fontWeight: 600,
          color: "#595959",
          marginBottom: "8px",
          padding: "4px 8px",
          backgroundColor: "#f5f5f5",
          borderRadius: "4px",
          fontSize: "13px"
        }}>
        {platformName}
        <span
          style={{
            marginLeft: "8px",
            color: "#8c8c8c",
            fontWeight: "normal"
          }}>
          ({totalCount})
        </span>
      </div>
      <WordList results={results} />
    </div>
  )
}
