const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { spawn } = require('node:child_process')
const { app, BrowserWindow, dialog, ipcMain, powerMonitor } = require('electron')
const { autoUpdater } = require('electron-updater')

const APP_PORT = 3747
const LAN_PORT = 3748
const BACKEND_PORT = 18747
const API_URL = `http://127.0.0.1:${BACKEND_PORT}`
const CONFIG_FILE = 'config.json'

let mainWindow = null
let splashWindow = null
let staticServerLocal = null
let staticServerLan = null
let backendProcess = null

function getConfigPath() {
  return path.join(app.getPath('userData'), CONFIG_FILE)
}

function getDataDir() {
  return path.join(app.getPath('userData'), 'data')
}

function loadConfig() {
  try {
    const raw = fs.readFileSync(getConfigPath(), 'utf8')
    return JSON.parse(raw)
  } catch {
    return { apiUrl: API_URL }
  }
}

function saveConfig(config) {
  fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2), 'utf8')
}

function getDistPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'app')
  }
  return path.join(__dirname, '../../frontend/dist')
}

function getBackendExecutable() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'backend', 'altochori-server.exe')
  }
  return path.join(__dirname, '../../backend/venv/Scripts/python.exe')
}

function getLocalIp() {
  const nets = os.networkInterfaces()
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address
      }
    }
  }
  return '127.0.0.1'
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  const map = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.json': 'application/json',
    '.woff2': 'font/woff2',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
    '.webmanifest': 'application/manifest+json',
  }
  return map[ext] ?? 'application/octet-stream'
}

function createStaticHandler(distPath) {
  return (req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0])
    let filePath = path.join(distPath, urlPath === '/' ? 'index.html' : urlPath)

    if (!filePath.startsWith(distPath)) {
      res.writeHead(403)
      res.end('Forbidden')
      return
    }

    fs.stat(filePath, (err, stats) => {
      if (err || !stats.isFile()) {
        filePath = path.join(distPath, 'index.html')
      }

      fs.readFile(filePath, (readErr, data) => {
        if (readErr) {
          res.writeHead(404)
          res.end('Not found')
          return
        }
        res.writeHead(200, { 'Content-Type': contentType(filePath) })
        res.end(data)
      })
    })
  }
}

function startStaticServer(host, port) {
  const distPath = getDistPath()
  const server = http.createServer(createStaticHandler(distPath))

  return new Promise((resolve, reject) => {
    server.listen(port, host, () => resolve(server))
    server.on('error', reject)
  })
}

function waitForBackend(timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs
  const healthUrl = `${API_URL}/api/health`

  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(healthUrl, (res) => {
        res.resume()
        if (res.statusCode === 200) {
          resolve()
          return
        }
        retry()
      })
      req.on('error', retry)
      req.setTimeout(2000, () => {
        req.destroy()
        retry()
      })
    }

    const retry = () => {
      if (Date.now() > deadline) {
        reject(new Error('El servidor no respondió a tiempo'))
        return
      }
      setTimeout(check, 500)
    }

    check()
  })
}

function startBackend() {
  const dataDir = getDataDir()
  fs.mkdirSync(dataDir, { recursive: true })

  const backendExe = getBackendExecutable()
  const env = {
    ...process.env,
    ALTOCHORI_DATA_DIR: dataDir,
    API_HOST: '0.0.0.0',
    API_PORT: String(BACKEND_PORT),
  }

  if (app.isPackaged) {
    if (!fs.existsSync(backendExe)) {
      throw new Error(`No se encontró el servidor embebido: ${backendExe}`)
    }
    backendProcess = spawn(backendExe, [], { env, stdio: 'pipe', windowsHide: true })
  } else {
    const scriptPath = path.join(__dirname, '../../backend/run_desktop.py')
    if (!fs.existsSync(backendExe)) {
      throw new Error('Falta el venv de backend. Ejecutá: cd backend && python -m venv venv && pip install -r requirements.txt')
    }
    backendProcess = spawn(backendExe, [scriptPath], {
      env,
      cwd: path.join(__dirname, '../../backend'),
      stdio: 'pipe',
      windowsHide: true,
    })
  }

  backendProcess.stdout?.on('data', (chunk) => {
    console.log(`[backend] ${chunk.toString().trim()}`)
  })
  backendProcess.stderr?.on('data', (chunk) => {
    console.error(`[backend] ${chunk.toString().trim()}`)
  })
  backendProcess.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`Backend finalizó con código ${code}`)
    }
  })

  return waitForBackend()
}

function stopBackend() {
  if (!backendProcess || backendProcess.killed) return
  backendProcess.kill('SIGTERM')
  backendProcess = null
}

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 400,
    height: 280,
    frame: false,
    resizable: false,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    backgroundColor: '#f4f4f5',
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  })
  splashWindow.loadFile(path.join(__dirname, 'splash.html'))
}

function createWindow() {
  const localIp = getLocalIp()
  const lanUrl = `http://${localIp}:${LAN_PORT}`

  process.env.ALTOCHORI_API_URL = API_URL
  process.env.ALTOCHORI_LAN_URL = lanUrl

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Alto Chori',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.loadURL(`http://127.0.0.1:${APP_PORT}/`)

  mainWindow.once('ready-to-show', () => {
    splashWindow?.close()
    splashWindow = null
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

const UPDATE_CHECK_MS = 5 * 60 * 1000
const UPDATE_SNOOZE_MS = 2 * 60 * 60 * 1000

function setupAutoUpdater() {
  if (!app.isPackaged) return

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true

  let checking = false
  let downloading = false
  let promptOpen = false
  let snoozeUntil = 0
  let applying = false

  function promptParent() {
    return mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined
  }

  function checkForUpdate() {
    if (checking || downloading || applying || promptOpen) return
    if (Date.now() < snoozeUntil) return
    checking = true
    autoUpdater.checkForUpdates().catch(() => {}).finally(() => {
      checking = false
    })
  }

  autoUpdater.on('update-available', (info) => {
    if (promptOpen || downloading || applying) return
    promptOpen = true
    dialog
      .showMessageBox(promptParent(), {
        type: 'info',
        title: 'Actualización disponible',
        message: `Hay una nueva versión (${info.version}).`,
        detail: 'Se descarga e instala ahora. La app se reinicia sola, no hace falta cerrarla a mano.',
        buttons: ['Actualizar ahora', 'Más tarde'],
        defaultId: 0,
        cancelId: 1,
        noLink: true,
      })
      .then(({ response }) => {
        promptOpen = false
        if (response !== 0) {
          snoozeUntil = Date.now() + UPDATE_SNOOZE_MS
          return
        }
        downloading = true
        autoUpdater.downloadUpdate().catch(() => {
          downloading = false
        })
      })
  })

  autoUpdater.on('update-downloaded', () => {
    if (applying) return
    applying = true
    autoUpdater.quitAndInstall(false, true)
  })

  autoUpdater.on('error', (err) => {
    downloading = false
    applying = false
    // Silencioso en producción; útil para diagnosticar si no aparece el aviso.
    console.error('[autoUpdater]', err?.message || err)
  })

  checkForUpdate()
  setInterval(checkForUpdate, UPDATE_CHECK_MS)
  powerMonitor.on('resume', checkForUpdate)
}

ipcMain.handle('get-config', () => {
  const config = loadConfig()
  const localIp = getLocalIp()
  return {
    ...config,
    apiUrl: API_URL,
    lanUrl: `http://${localIp}:${LAN_PORT}`,
    localIp,
  }
})

ipcMain.handle('set-api-url', (_event, apiUrl) => {
  const config = loadConfig()
  config.apiUrl = apiUrl
  saveConfig(config)
  return config
})

app.whenReady().then(async () => {
  const distPath = getDistPath()
  if (!fs.existsSync(path.join(distPath, 'index.html'))) {
    dialog.showErrorBox(
      'Alto Chori',
      'No se encontró el frontend compilado. Ejecutá: .\\scripts\\build-desktop.ps1'
    )
    app.quit()
    return
  }

  createSplashWindow()

  try {
    await startBackend()
    staticServerLocal = await startStaticServer('127.0.0.1', APP_PORT)
    staticServerLan = await startStaticServer('0.0.0.0', LAN_PORT)
    createWindow()
    setupAutoUpdater()
  } catch (error) {
    splashWindow?.close()
    dialog.showErrorBox(
      'Alto Chori',
      `No se pudo iniciar el sistema.\n\n${error instanceof Error ? error.message : String(error)}`
    )
    app.quit()
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  staticServerLocal?.close()
  staticServerLan?.close()
  stopBackend()
})
