import React from "react"
import ReactDOM from "react-dom/client"
import { MotionConfig } from "framer-motion"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import App from "./App"
import "./index.css"

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <App />
        <Toaster theme="dark" />
      </TooltipProvider>
    </MotionConfig>
  </React.StrictMode>
)
