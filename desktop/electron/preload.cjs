const { contextBridge, ipcRenderer } = require('electron')

const apiUrl = process.env.ALTOCHORI_API_URL || 'http://127.0.0.1:18747'
const lanUrl = process.env.ALTOCHORI_LAN_URL || ''

contextBridge.exposeInMainWorld('__ALTOCHORI__', {
  isDesktop: true,
  apiUrl,
  lanUrl,
  setApiUrl: (url) => ipcRenderer.invoke('set-api-url', url),
  getConfig: () => ipcRenderer.invoke('get-config'),
})
