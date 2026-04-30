import type { PlasmoCSConfig, PlasmoGetShadowHostId } from "plasmo"

import "../styles/uno.css"

import { startApiDetection } from "./api-detection-engine"
import { FloatingPanel } from "./components/FloatingPanel"
import { startDetection } from "./detection-engine"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"]
}

export const getShadowHostId: PlasmoGetShadowHostId = () =>
  "sensitive-word-panel"

startDetection()
startApiDetection()

export default function ContentPage() {
  return <FloatingPanel />
}
