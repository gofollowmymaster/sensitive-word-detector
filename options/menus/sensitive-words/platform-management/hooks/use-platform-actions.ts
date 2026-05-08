import { message } from "antd"
import { useCallback } from "react"

import { wordStorage } from "~storage/word-storage"

interface UsePlatformActionsProps {
  selectedPlatform: string
  setSelectedPlatform: (platformId: string) => void
  reloadAll: () => Promise<void>
}

export function usePlatformActions({
  selectedPlatform,
  setSelectedPlatform,
  reloadAll
}: UsePlatformActionsProps) {
  const handleAddPlatform = useCallback(
    async (name: string, domains: string[] = []) => {
      if (!name.trim()) return
      const platform = await wordStorage.addPlatform(name.trim())

      if (domains.length) {
        await wordStorage.updatePlatformDomains(platform.id, domains)
      }

      await reloadAll()
      message.success("平台添加成功！")
    },
    [reloadAll]
  )

  const handleDeletePlatform = useCallback(
    async (platformId: string) => {
      await wordStorage.deletePlatform(platformId)

      if (selectedPlatform === platformId) {
        setSelectedPlatform("")
      }

      await reloadAll()
      message.success("平台删除成功！")
    },
    [reloadAll, selectedPlatform, setSelectedPlatform]
  )

  const handleAddDomains = useCallback(
    async (platformId: string, domains: string[]) => {
      const isCloudPlatform = platformId.startsWith("cloud-")
      const currentDomains = isCloudPlatform
        ? await wordStorage.getCloudPlatformDomains(platformId)
        : (await wordStorage.getLibrary()).platforms.find(
            (platform) => platform.id === platformId
          )?.domains || []

      const newDomains = domains.filter(
        (domain) => !currentDomains.includes(domain)
      )

      if (!newDomains.length) {
        return
      }

      for (const domain of newDomains) {
        if (isCloudPlatform) {
          await wordStorage.addDomainToCloudPlatform(platformId, domain)
        } else {
          await wordStorage.addDomainToPlatform(platformId, domain)
        }
      }

      await reloadAll()
      message.success(`成功添加 ${newDomains.length} 个域名！`)
    },
    [reloadAll]
  )

  const handleRemoveDomain = useCallback(
    async (platformId: string, domain: string) => {
      if (platformId.startsWith("cloud-")) {
        await wordStorage.removeDomainFromCloudPlatform(platformId, domain)
      } else {
        await wordStorage.removeDomainFromPlatform(platformId, domain)
      }

      await reloadAll()
      message.success("域名删除成功！")
    },
    [reloadAll]
  )

  const handleReset = useCallback(async () => {
    await wordStorage.resetToDefault()
    await chrome.runtime.sendMessage({ type: "MANUAL_SYNC_CLOUD" })
    await reloadAll()
    message.success("已重置并同步云端词库！")
  }, [reloadAll])

  return {
    handleAddPlatform,
    handleDeletePlatform,
    handleAddDomains,
    handleRemoveDomain,
    handleReset
  }
}
