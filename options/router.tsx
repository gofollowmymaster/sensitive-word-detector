import { createHashRouter, Navigate } from "react-router-dom"

import { OptionsShell } from "./options-shell"
import { defaultMenuPath } from "./menu-config"

import { SensitiveWordsPage } from "./menus/sensitive-words/sensitive-words-page"

export const router = createHashRouter([
  {
    path: "/",
    element: <OptionsShell title="文案检测器" subtitle="" />,
    children: [
      {
        index: true,
        element: <Navigate to={`/${defaultMenuPath}`} replace />
      },
      {
        path: "sensitive-words",
        element: <SensitiveWordsPage />
      },
      {
        path: "*",
        element: <Navigate to={`/${defaultMenuPath}`} replace />
      }
    ]
  }
])
