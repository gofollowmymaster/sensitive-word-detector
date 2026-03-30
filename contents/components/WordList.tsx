import type React from "react"
import type { DetectionResult } from "~types"

interface WordListProps {
  results: DetectionResult[]
}

export const WordList: React.FC<WordListProps> = ({ results }) => {
  return (
    <div>
      {results.map((result, index) => (
        <div
          key={index}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "6px 8px",
            borderRadius: "4px",
            backgroundColor: index % 2 === 0 ? "#fafafa" : "transparent"
          }}>
          <span
            style={{
              color: "#262626",
              wordBreak: "break-all",
              flex: 1
            }}>
            {result.word}
          </span>
          <span
            style={{
              color: "#ff4d4f",
              fontWeight: 600,
              marginLeft: "8px",
              fontSize: "13px",
              minWidth: "24px",
              textAlign: "right"
            }}>
            ×{result.count}
          </span>
        </div>
      ))}
    </div>
  )
}
