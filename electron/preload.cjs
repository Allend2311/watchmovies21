const { contextBridge } = require('electron')

contextBridge.exposeInMainWorld('desktopApp', {
  platform: process.platform,
  electronVersion: process.versions.electron,
})
