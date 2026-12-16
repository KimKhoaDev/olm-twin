import { app, BrowserWindow, ipcMain, session, shell } from 'electron';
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
    icon: path.join(__dirname, '../build/icon.png'),
    titleBarStyle: isMac ? 'hiddenInset' : isWin ? 'hidden' : 'default',
    trafficLightPosition: isMac ? { x: 16, y: 15 } : undefined,
    titleBarOverlay: isWin
      ? {
          color: '#00000000',
          symbolColor: '#1b1f2a',
          height: 40,
        }
      : undefined,
    vibrancy: undefined,
    backgroundMaterial: undefined,
    backgroundColor: '#f6f7f7',
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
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

async function extractOlmTokenFromLogin(loginWin) {
  const url = loginWin.webContents.getURL();
  for (const sep of ['access_token=', 'token=']) {
    const idx = url.indexOf(sep);
    if (idx !== -1) {
      const rest = url.slice(idx + sep.length);
      const token = decodeURIComponent(rest.split(/[&#]/)[0] || '');
      if (token.length > 10) return token;
    }
  }

  try {
    const cookies = await session.defaultSession.cookies.get({});
    for (const c of cookies) {
      if (c.domain && c.domain.includes('olm.vn')) {
        if ((c.name === 'access_token' || c.name === 'token' || c.name === 'olm_token') && c.value.length > 10) {
          return decodeURIComponent(c.value);
        }
      }
    }
  } catch {
    // ignore cookie errors
  }

  try {
    const lsToken = await loginWin.webContents.executeJavaScript(`
      (() => {
        try {
          return localStorage.getItem('access_token') || localStorage.getItem('token') || '';
        } catch (e) { return ''; }
      })();
    `);
    if (typeof lsToken === 'string' && lsToken.length > 10) {
      return lsToken;
    }
  } catch {
    // ignore JS execution errors during navigation
  }

  return null;
}

ipcMain.handle('olm:open-login', (_event, opts = {}) => {
  return new Promise((resolve) => {
    let resolved = false;
    let prefilled = false;
    const done = (result) => {
      if (resolved) return;
      resolved = true;
      resolve(result);
    };

    const loginWin = new BrowserWindow({
      width: 480,
      height: 720,
      title: 'Đăng nhập OLM',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    const checkToken = async () => {
      if (loginWin.isDestroyed()) return;
      const token = await extractOlmTokenFromLogin(loginWin);
      if (token) {
        done({ access_token: token });
        if (!loginWin.isDestroyed()) loginWin.close();
        return;
      }
      if (!prefilled && (opts.username || opts.password)) {
        prefilled = true;
        const u = JSON.stringify(String(opts.username || ''));
        const p = JSON.stringify(String(opts.password || ''));
        loginWin.webContents.executeJavaScript(`
          (() => {
            const uEl = document.querySelector('input[name="username"], input[type="text"], input[type="email"]');
            const pEl = document.querySelector('input[type="password"]');
            if (uEl && !uEl.value && ${u}) {
              uEl.value = ${u};
              uEl.dispatchEvent(new Event('input', { bubbles: true }));
            }
            if (pEl && !pEl.value && ${p}) {
              pEl.value = ${p};
              pEl.dispatchEvent(new Event('input', { bubbles: true }));
            }
          })();
        `).catch(() => {});
      }
    };

    loginWin.webContents.on('did-finish-load', checkToken);
    loginWin.webContents.on('did-navigate', checkToken);
    loginWin.webContents.on('did-redirect-navigation', (e, navUrl) => {
      for (const sep of ['access_token=', 'token=']) {
        const idx = navUrl.indexOf(sep);
        if (idx !== -1) {
          const token = decodeURIComponent(navUrl.slice(idx + sep.length).split(/[&#]/)[0] || '');
          if (token.length > 10) {
            e.preventDefault();
            done({ access_token: token });
            if (!loginWin.isDestroyed()) loginWin.close();
            return;
          }
        }
      }
    });

    loginWin.on('closed', () => {
      done({ cancelled: true });
    });

    loginWin.loadURL(opts.url || 'https://account.olm.vn');
  });
});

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
