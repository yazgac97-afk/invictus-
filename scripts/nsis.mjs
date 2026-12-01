// Builds the per-user Windows installer from release/win-unpacked with makensis (works on Linux without wine and on Windows CI).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import os from 'node:os';
const version = process.env.VERSION || JSON.parse(readFileSync('package.json', 'utf8')).version;
const cache = process.env.ELECTRON_BUILDER_CACHE || (process.platform === 'win32' ? join(process.env.LOCALAPPDATA, 'electron-builder', 'Cache') : join(os.homedir(), '.cache', 'electron-builder'));
const nsisRoot = join(cache, 'nsis-3.0.4.1');
const dir = existsSync(nsisRoot) ? join(nsisRoot, readdirSync(nsisRoot).find((d) => d.startsWith('nsis-'))) : null;
let makensis = 'makensis';
if (dir) makensis = process.platform === 'win32' ? join(dir, 'makensis.exe') : process.platform === 'darwin' ? join(dir, 'mac', 'makensis') : join(dir, 'linux', 'makensis');
const env = { ...process.env, ...(dir ? { NSISDIR: dir } : {}) };
execFileSync(makensis, [`-DVERSION=${version}`, process.platform === 'win32' ? '/V2' : '-V2', 'installer.nsi'], { cwd: 'scripts', stdio: 'inherit', env });
console.log('installer ready: release/INVICTUS-' + version + '-Setup.exe');
