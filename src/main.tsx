import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import "./index.css"
import { isNativeApp } from "./lib/platform"

document.title = "Cinéma — Films, Series & Anime"

if (!isNativeApp() && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error: unknown) => {
      console.error("Could not register the app service worker.", error)
    })
  })
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
