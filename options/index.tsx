import "antd/dist/reset.css"
import "../styles/uno.css"

import { HashRouter, Navigate, Route, Routes } from "react-router-dom"

import { OptionsShell } from "~components/options-shell"

import { defaultMenuPath, optionsMenuConfig } from "./menu-config"

export default function OptionsPage() {
  const defaultRoute = `/${defaultMenuPath}`

  return (
    <HashRouter>
      <OptionsShell title="文案检测器" subtitle="" items={optionsMenuConfig}>
        <Routes>
          {optionsMenuConfig.map((item) => (
            <Route
              key={item.key}
              path={`/${item.path}/*`}
              element={item.element}
            />
          ))}
          <Route path="*" element={<Navigate to={defaultRoute} replace />} />
        </Routes>
      </OptionsShell>
    </HashRouter>
  )
}
