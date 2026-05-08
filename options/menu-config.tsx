import type { ReactNode } from "react"

import type { MenuNavItem } from "~components/menu-nav.types"

import { SensitiveWordsPage } from "./menus/sensitive-words/sensitive-words-page"

export interface OptionsMenuConfigItem extends MenuNavItem {
  element: ReactNode
}

export const optionsMenuConfig: OptionsMenuConfigItem[] = [
  {
    key: "sensitive-words",
    label: "敏感词管理",
    description: "平台、词库、域名与云端同步",
    path: "sensitive-words",
    icon: "🧭",
    element: <SensitiveWordsPage />
  }
]

export const defaultMenuPath = optionsMenuConfig[0].path
