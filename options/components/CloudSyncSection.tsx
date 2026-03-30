import type React from "react"
import styles from "../styles.module.css"

interface CloudSyncSectionProps {
  lastSyncTime: number | null
  isSyncing: boolean
  syncStatus: string
  cloudStats: Map<string, number>
  formatSyncTime: (timestamp: number | null) => string
  onSync: () => void
}

export const CloudSyncSection: React.FC<CloudSyncSectionProps> = ({
  lastSyncTime,
  isSyncing,
  syncStatus,
  cloudStats,
  formatSyncTime,
  onSync
}) => {
  return (
    <div className={styles.cloudSection}>
      <div className={styles.cloudHeader}>
        <h2 className={styles.cloudTitle}>☁️ 云端词库管理</h2>
        <span className={styles.syncTime}>
          上次同步: {formatSyncTime(lastSyncTime)}
        </span>
      </div>

      <div className={styles.cloudStats}>
        <div className={styles.statsTitle}>云端词统计:</div>
        {cloudStats.size === 0 ? (
          <div className={styles.statsEmpty}>暂无云端数据</div>
        ) : (
          <div className={styles.statsList}>
            {Array.from(cloudStats.entries()).map(([supplier, count]) => (
              <div key={supplier} className={styles.statsItem}>
                <span className={styles.statsName}>{supplier.toUpperCase()}</span>
                <span className={styles.statsCount}>{count} 个词</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={styles.syncSection}>
        <button
          className={styles.syncBtn}
          onClick={onSync}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <>
              <span className={styles.spinner}>🔄</span>
              同步中...
            </>
          ) : (
            <>
              <span>🔄</span>
              手动同步云端词库
            </>
          )}
        </button>
        {syncStatus && (
          <div className={`${styles.syncStatus} ${syncStatus.includes('失败') || syncStatus.includes('出错') ? styles.syncError : styles.syncSuccess}`}>
            {syncStatus}
          </div>
        )}
        <p className={styles.syncTip}>
          点击同步将清空本地云端数据并获取最新数据，本地新增的词不会被删除
        </p>
      </div>
    </div>
  )
}
