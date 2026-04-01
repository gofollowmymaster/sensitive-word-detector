import type React from "react"

interface LoadingStateProps {
  label?: string
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  label = "加载中..."
}) => {
  return (
    <div className="flex min-h-[320px] items-center justify-center text-[15px] text-[#667085]">
      {label}
    </div>
  )
}
