/**
 * INVICTUS — Electron shell (Windows desktop).
 * - Loads the bundled web app from dist/ (works fully offline).
 * - API keys are encrypted with the OS secure store (Windows DPAPI via safeStorage) in the main process
 *   and are never handed to the renderer: AI/research HTTP requests run here, with {{SECRET:name}}
 *   placeholders filled in just before sending.
 * - Hardening: contextIsolation + sandbox, no Node in renderer, navigation locked to bundled files,
 *   external links open in the system browser, only microphone (audio) + notifications permitted.
 */
const { app, BrowserWindow, shell, session, ipcMain, safeStorage, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const APP_ROOT = path.join(__dirname, '..', 'dist');
const INDEX = path.join(APP_ROOT, 'index.html');
const secretsFile = () => path.join(app.getPath('userData'), 'secrets.json');

function readSecrets() {
  try { return JSON.parse(fs.readFileSync(secretsFile(), 'utf8')); } catch { return {}; }
}
function writeSecrets(obj) {
  fs.writeFileSync(secretsFile(), JSON.stringify(obj), { mode: 0o600 });
}
function getSecret(name) {
  const s = readSecrets()[name];
  if (!s) return null;
  try { return safeStorage.decryptString(Buffer.from(s, 'base64')); } catch { return null; }
}

ipcMain.handle('secret:available', () => safeStorage.isEncryptionAvailable());
ipcMain.handle('secret:get-present', (_e, name) => (getSecret(String(name)) ? '••••' : null));
ipcMain.handle('secret:set', (_e, name, value) => {
  if (!safeStorage.isEncryptionAvailable()) return false;
  const all = readSecrets();
  if (value === null || value === '') delete all[name];
  else all[name] = safeStorage.encryptString(String(value)).toString('base64');
  writeSecrets(all);
  return true;
});

const fill = (s) => String(s).replace(/\{\{SECRET:([a-zA-Z0-9_-]+)\}\}/g, (_m, n) => getSecret(n) || '');

ipcMain.handle('http:request', async (e, req) => {
  const url = fill(req.url);
  if (!/^https:\/\/|^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(url)) return { status: 0, text: 'Blocked URL (only https or local Ollama allowed)' };
  const headers = {};
  for (const [k, v] of Object.entries(req.headers || {})) headers[k] = fill(v);
  try {
    const body = req.bodyB64 ? Buffer.from(req.bodyB64, 'base64') : req.body;
    const res = await fetch(url, { method: req.method || 'GET', headers, body });
    if (req.stream && res.body && res.ok) {
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let all = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        all += chunk;
        if (!e.sender.isDestroyed()) e.sender.send('http:chunk', req.id, chunk);
      }
      return { status: res.status, text: all };
    }
    return { status: res.status, text: await res.text() };
  } catch (err) {
    return { status: 0, text: String(err && err.message ? err.message : err) };
  }
});

ipcMain.handle('pdf:save', async (e, name) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const { filePath, canceled } = await dialog.showSaveDialog(win, { defaultPath: name || 'invictus.pdf', filters: [{ name: 'PDF', extensions: ['pdf'] }] });
  if (canceled || !filePath) return false;
  const data = await e.sender.printToPDF({ printBackground: true, pageSize: 'A4' });
  fs.writeFileSync(filePath, data);
  return true;
});

const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');
function loadBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    if ([b.width, b.height].every((n) => Number.isFinite(n) && n >= 360 && n <= 10000)) return b;
  } catch { /* defaults */ }
  return { width: 1480, height: 940 };
}
function saveBounds(win) {
  try { fs.writeFileSync(stateFile(), JSON.stringify({ ...win.getNormalBounds(), maximized: win.isMaximized() })); } catch { /* ignore */ }
}
const isExternalHttp = (url) => { try { const u = new URL(url); return u.protocol === 'https:' || u.protocol === 'http:'; } catch { return false; } };
const fold = (p) => { const n = path.normalize(p).replace(/^[\\/](?=[A-Za-z]:)/, ''); return process.platform === 'win32' ? n.toLowerCase() : n; };
const isAppFile = (url) => { try { const u = new URL(url); return u.protocol === 'file:' && fold(decodeURIComponent(u.pathname)).startsWith(fold(APP_ROOT)); } catch { return false; } };

function createWindow() {
  const b = loadBounds();
  const win = new BrowserWindow({
    width: b.width, height: b.height,
    ...(Number.isFinite(b.x) && Number.isFinite(b.y) ? { x: b.x, y: b.y } : {}),
    minWidth: 360, minHeight: 520,
    backgroundColor: '#0B1018',
    title: 'INVICTUS',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, spellcheck: true,
    },
  });
  if (b.maximized) win.maximize();
  win.loadFile(INDEX);
  win.webContents.setWindowOpenHandler(({ url }) => { if (isExternalHttp(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (isAppFile(url)) return; e.preventDefault(); if (isExternalHttp(url)) shell.openExternal(url); });
  win.webContents.on('will-attach-webview', (e) => e.preventDefault());
  win.on('close', () => saveBounds(win));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    // Test-only: Linux CI has no keyring; never enabled on Windows (DPAPI is always available there).
    if (process.platform === 'linux' && process.env.INVICTUS_TEST_PLAINTEXT_SECRETS === '1' && safeStorage.setUsePlainTextEncryption) safeStorage.setUsePlainTextEncryption(true);
    const allowed = (permission, details) => permission === 'notifications' || (permission === 'media' && (!details || !details.mediaTypes || details.mediaTypes.every((t) => t === 'audio')));
    session.defaultSession.setPermissionRequestHandler((_wc, permission, cb, details) => cb(allowed(permission, details)));
    session.defaultSession.setPermissionCheckHandler((_wc, permission) => permission === 'notifications' || permission === 'media');
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
