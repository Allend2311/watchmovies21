type CapacitorGlobal = {
  isNativePlatform?: () => boolean
  getPlatform?: () => string
}

function getCapacitor(): CapacitorGlobal | undefined {
  if (typeof window === "undefined") return undefined
  return (window as Window & { Capacitor?: CapacitorGlobal }).Capacitor
}

export function isCapacitorApp(): boolean {
  const capacitor = getCapacitor()
  if (!capacitor?.isNativePlatform?.()) return false
  return capacitor.getPlatform?.() !== "web"
}

export function isElectronApp(): boolean {
  if (typeof navigator === "undefined") return false
  return navigator.userAgent.toLowerCase().includes("electron")
}

export function isNativeApp(): boolean {
  return isCapacitorApp() || isElectronApp()
}
