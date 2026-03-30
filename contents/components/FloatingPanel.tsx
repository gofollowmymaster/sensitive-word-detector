import { useCallback, useEffect, useRef, useState } from "react"
import type React from "react"

import { PANEL_DEFAULT_POSITION, STORAGE_KEYS } from "~constants"
import type { DetectionStats, Platform } from "~types"

import { PanelContent } from "./PanelContent"
import { PanelFooter } from "./PanelFooter"
import { PanelHeader } from "./PanelHeader"

interface PanelPosition {
  right: string
  top: string
}

export const FloatingPanel: React.FC = () => {
  const [stats, setStats] = useState<DetectionStats>({
    totalCount: 0,
    results: []
  })
  const [collapsed, setCollapsed] = useState(false)
  const [position, setPosition] = useState<PanelPosition>(
    PANEL_DEFAULT_POSITION
  )
  const [visible, setVisible] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [currentPlatform, setCurrentPlatform] = useState<Platform | null>(null)
  const currentPlatformRef = useRef<Platform | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const dragStartRef = useRef<{
    x: number
    y: number
    right: number
    top: number
  } | null>(null)

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const result = await chrome.storage.local.get([
          STORAGE_KEYS.PANEL_POSITION,
          STORAGE_KEYS.PANEL_COLLAPSED
        ])
        if (result[STORAGE_KEYS.PANEL_POSITION]) {
          setPosition(result[STORAGE_KEYS.PANEL_POSITION])
        }
        if (result[STORAGE_KEYS.PANEL_COLLAPSED] !== undefined) {
          setCollapsed(result[STORAGE_KEYS.PANEL_COLLAPSED])
        }
      } catch (error) {
        console.error("[敏感词检测器] 加载设置失败:", error)
      }
    }
    loadSettings()

    const handleDetection = (event: Event) => {
      const customEvent = event as CustomEvent<DetectionStats>
      setStats(customEvent.detail)
      // 只有在匹配到平台时才显示浮窗
      if (currentPlatformRef.current) {
        setVisible(true)
      }
    }

    const handleHide = () => {
      setVisible(false)
    }

    const handlePlatformChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ platform: Platform | null }>
      const platform = customEvent.detail.platform
      setCurrentPlatform(platform)
      currentPlatformRef.current = platform
      // 只有当匹配到平台时才显示面板
      setVisible(!!platform)
    }

    window.addEventListener("SENSITIVE_WORDS_DETECTED", handleDetection)
    window.addEventListener("HIDE_SENSITIVE_PANEL", handleHide)
    window.addEventListener("CURRENT_PLATFORM_CHANGED", handlePlatformChange)

    return () => {
      window.removeEventListener("SENSITIVE_WORDS_DETECTED", handleDetection)
      window.removeEventListener("HIDE_SENSITIVE_PANEL", handleHide)
      window.removeEventListener(
        "CURRENT_PLATFORM_CHANGED",
        handlePlatformChange
      )
    }
  }, [])

  useEffect(() => {
    try {
      chrome.storage.local.set({ [STORAGE_KEYS.PANEL_COLLAPSED]: collapsed })
    } catch (error) {
      console.error("[敏感词检测器] 保存折叠状态失败:", error)
    }
  }, [collapsed])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    if (panelRef.current) {
      setIsDragging(true)
      const rect = panelRef.current.getBoundingClientRect()
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        right: window.innerWidth - rect.right,
        top: rect.top
      }
    }
  }, [])

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (isDragging && dragStartRef.current) {
        const deltaX = dragStartRef.current.x - e.clientX
        const deltaY = e.clientY - dragStartRef.current.y
        const newPosition = {
          right: `${Math.max(0, dragStartRef.current.right + deltaX)}px`,
          top: `${Math.max(0, dragStartRef.current.top + deltaY)}px`
        }
        setPosition(newPosition)
      }
    },
    [isDragging]
  )

  const handleMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false)
      try {
        chrome.storage.local.set({ [STORAGE_KEYS.PANEL_POSITION]: position })
      } catch (error) {
        console.error("[敏感词检测器] 保存位置失败:", error)
      }
    }
  }, [isDragging, position])

  useEffect(() => {
    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
      return () => {
        document.removeEventListener("mousemove", handleMouseMove)
        document.removeEventListener("mouseup", handleMouseUp)
      }
    }
  }, [isDragging, handleMouseMove, handleMouseUp])

  if (!visible) return null

  return (
    <div
      ref={panelRef}
      style={{
        position: "fixed",
        right: position.right,
        top: position.top,
        zIndex: 2147483647,
        backgroundColor: "#fff",
        borderRadius: "8px",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
        border: "1px solid #e8e8e8",
        minWidth: collapsed ? "120px" : "280px",
        maxWidth: "320px",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        fontSize: "14px",
        lineHeight: "1.5",
        userSelect: "none",
        cursor: isDragging ? "grabbing" : "default"
      }}>
      <PanelHeader
        stats={stats}
        collapsed={collapsed}
        isDragging={isDragging}
        currentPlatform={currentPlatform}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        onMouseDown={handleMouseDown}
      />
      {!collapsed && <PanelContent stats={stats} />}
      {!collapsed && <PanelFooter stats={stats} />}
    </div>
  )
}
