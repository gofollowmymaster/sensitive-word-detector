import { useCallback, useEffect, useRef, useState } from "react"
import type React from "react"

import { PANEL_DEFAULT_POSITION, STORAGE_KEYS } from "~constants"
import type { DetectionStats, Platform } from "~types"

import { PanelContent } from "./PanelContent"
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
  const [isPointerDown, setIsPointerDown] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const currentPlatformRef = useRef<Platform | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const dragStartRef = useRef<{
    x: number
    y: number
    right: number
    top: number
  } | null>(null)
  const hasDraggedRef = useRef(false)
  const suppressToggleRef = useRef(false)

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

    const handleDetection = (event: CustomEvent<DetectionStats>) => {
      setStats(event.detail)
      if (currentPlatformRef.current) {
        setVisible(true)
      }
    }

    const handleHide = () => {
      setVisible(false)
    }

    const handlePlatformChange = (
      event: CustomEvent<{ platform: Platform | null }>
    ) => {
      const platform = event.detail.platform
      currentPlatformRef.current = platform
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
    if (!panelRef.current) {
      return
    }

    setIsPointerDown(true)
    setIsDragging(false)
    hasDraggedRef.current = false

    const rect = panelRef.current.getBoundingClientRect()
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      right: window.innerWidth - rect.right,
      top: rect.top
    }
  }, [])

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isPointerDown || !dragStartRef.current) {
        return
      }

      const deltaX = dragStartRef.current.x - e.clientX
      const deltaY = e.clientY - dragStartRef.current.y
      const movedDistance = Math.hypot(deltaX, deltaY)

      if (!hasDraggedRef.current && movedDistance > 4) {
        hasDraggedRef.current = true
        setIsDragging(true)
      }

      if (!hasDraggedRef.current) {
        return
      }

      setPosition({
        right: `${Math.max(0, dragStartRef.current.right + deltaX)}px`,
        top: `${Math.max(0, dragStartRef.current.top + deltaY)}px`
      })
    },
    [isPointerDown]
  )

  const handleMouseUp = useCallback(() => {
    if (!isPointerDown) {
      return
    }

    setIsPointerDown(false)
    const shouldSavePosition = hasDraggedRef.current
    setIsDragging(false)

    if (shouldSavePosition) {
      suppressToggleRef.current = true
      window.setTimeout(() => {
        suppressToggleRef.current = false
      }, 0)
    }

    try {
      if (shouldSavePosition) {
        chrome.storage.local.set({ [STORAGE_KEYS.PANEL_POSITION]: position })
      }
    } catch (error) {
      if (shouldSavePosition) {
        console.error("[敏感词检测器] 保存位置失败:", error)
      }
    }

    dragStartRef.current = null
    hasDraggedRef.current = false
  }, [isPointerDown, position])

  useEffect(() => {
    if (!isPointerDown) {
      return
    }

    document.addEventListener("mousemove", handleMouseMove)
    document.addEventListener("mouseup", handleMouseUp)

    return () => {
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
    }
  }, [isPointerDown, handleMouseMove, handleMouseUp])

  const handleToggleCollapse = useCallback(() => {
    if (suppressToggleRef.current) {
      return
    }

    setCollapsed((current) => !current)
  }, [])

  if (!visible) {
    return null
  }

  if (collapsed) {
    return (
      <div
        ref={panelRef}
        style={{
          position: "fixed",
          display: "inline-flex",
          overflow: "visible",
          right: position.right,
          top: position.top,
          zIndex: 2147483647,
          fontSize: "14px",
          lineHeight: 1.5,
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          userSelect: "none",
          cursor: isDragging ? "grabbing" : "default"
        }}>
        <PanelHeader
          collapsed
          isDragging={isDragging}
          currentPlatform={currentPlatformRef.current}
          pageDetectionTotal={stats.totalCount}
          onToggleCollapse={handleToggleCollapse}
          onMouseDown={handleMouseDown}
        />
      </div>
    )
  }

  return (
    <div
      ref={panelRef}
      style={{
        position: "fixed",
        overflow: "hidden",
        right: position.right,
        top: position.top,
        zIndex: 2147483647,
        width: "296px",
        borderRadius: "8px",
        border: "1px solid #e8e8e8",
        backgroundColor: "#ffffff",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
        fontSize: "14px",
        lineHeight: 1.5,
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        userSelect: "none",
        cursor: isDragging ? "grabbing" : "default"
      }}>
      <PanelHeader
        collapsed={false}
        isDragging={isDragging}
        currentPlatform={currentPlatformRef.current}
        pageDetectionTotal={stats.totalCount}
        onToggleCollapse={handleToggleCollapse}
        onMouseDown={handleMouseDown}
      />
      <div style={{ overflow: "hidden" }}>
        <PanelContent stats={stats} />
      </div>
    </div>
  )
}
