import type React from "react"

import styles from "./loading-state.module.css"

interface LoadingStateProps {
  label?: string
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  label = "加载中..."
}) => {
  return <div className={styles.container}>{label}</div>
}
