import { app, BrowserWindow, shell } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startProxyServer } from '../server/proxy.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let proxyServer = null;

function createWindow() {
  const isMac = process.platform === 'darwin';
  const isWin = process.platform === 'win32';

  const win = new BrowserWindow({
    width: 1060,
    height: 740,
    minWidth: 420,
    minHeight: 680,
    title: 'OLM',
    icon: path.join(__dirname, '../public/icon.png'),
    transparent: isMac,
    titleBarStyle: isMac ? 'hiddenInset' : isWin ? 'hidden' : 'default',
    trafficLightPosition: isMac ? { x: 16, y: 15 } : undefined,
    titleBarOverlay: isWin
      ? {
          color: '#00000000',
          symbolColor: '#1b1f2a',
          height: 40,
        }
      : undefined,
    vibrancy: isMac ? 'under-window' : undefined,
    visualEffectState: isMac ? 'active' : undefined,
    backgroundMaterial: isWin ? 'mica' : undefined,
    backgroundColor: isMac ? '#00000000' : '#eef2ff',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.webContents.on('did-finish-load', () => {
    const plat = isMac ? 'platform-mac' : isWin ? 'platform-win' : 'platform-linux';
    win.webContents.executeJavaScript(`document.documentElement.classList.add('${plat}');`).catch(() => {});
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.loadFile(path.join(__dirname, '../dist/index.html'));
}

app.whenReady().then(() => {
  try {
    proxyServer = startProxyServer(3001);
  } catch {
    // Ignore if port 3001 is already running
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (proxyServer) {
    proxyServer.close();
    proxyServer = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
