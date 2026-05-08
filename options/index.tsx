import "antd/dist/reset.css"
import "../styles/uno.css"

import { RouterProvider } from "react-router-dom"

import { router } from "./router"

export default function OptionsPage() {
  return <RouterProvider router={router} />
}
