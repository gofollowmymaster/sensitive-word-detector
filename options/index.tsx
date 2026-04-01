import "antd/dist/reset.css"
import "../styles/uno.css"

import { useEffect, useMemo, useState } from "react"

import { LoadingState } from "~components/loading-state"
import { OptionsShell } from "~components/options-shell"

import {
  defaultOptionsMenuHash,
  optionsMenuConfig
} from "./menu-config"

function getHash() {
  if (typeof window === "undefined") {
    return defaultOptionsMenuHash
  }

  const hash = window.location.hash || defaultOptionsMenuHash
  return hash.split("?")[0] || defaultOptionsMenuHash
}

export default function OptionsPage() {
  const [currentHash, setCurrentHash] = useState(getHash)

  useEffect(() => {
    const handleHashChange = () => {
      const nextHash = getHash()
      const isValid = optionsMenuConfig.some((item) => item.hash === nextHash)

      if (!isValid) {
        window.location.hash = defaultOptionsMenuHash
        setCurrentHash(defaultOptionsMenuHash)
        return
      }

      setCurrentHash(nextHash)
    }

    handleHashChange()
    window.addEventListener("hashchange", handleHashChange)

    return () => {
      window.removeEventListener("hashchange", handleHashChange)
    }
  }, [])

  const activeMenu = useMemo(() => {
    return (
      optionsMenuConfig.find((item) => item.hash === currentHash) ||
      optionsMenuConfig[0]
    )
  }, [currentHash])

  if (!activeMenu) {
    return <LoadingState label="页面初始化中..." />
  }

  const ActiveComponent = activeMenu.component

  return (
    <OptionsShell
      title="文案检测器"
      subtitle=""
      items={optionsMenuConfig}
      activeKey={activeMenu.key}
      onSelect={(item) => {
        window.location.hash = item.hash
      }}>
      <ActiveComponent />
    </OptionsShell>
  )
}
