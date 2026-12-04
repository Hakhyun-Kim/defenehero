'use strict';
/* PC(Steam 등) 판 — 웹 빌드(www/ → web/)를 그대로 창 하나에 띄운다.
 * 게임 코드는 웹판과 한 글자도 다르지 않다. 여기서는 "창"과 "안전"만 맡는다.
 *
 * file:// 대신 전용 스킴(heromath://game/)으로 여는 이유:
 *  - file:// 은 origin 이 'null' 이라 localStorage 가 기기마다·버전마다 엉뚱하게 갈리거나 막힐 수 있다.
 *    저장(별조각·기록·자동 저장)이 전부 localStorage 이므로 origin 이 고정돼야 업데이트 후에도 기록이 남는다.
 *  - 이 스킴은 web/ 폴더 밖의 파일을 내주지 않는다 (경로 탈출 차단).
 * 수집: analytics.js 의 COLLECT_HOSTS 에 'game' 이 없으므로 PC 판은 아무것도 보내지 않는다.
 *       Steam 은 13세 미만 계정을 받지 않아 부모 계정으로 아이가 하게 되므로, 그대로 두는 편이 맞다.
 * 참고 구현: constellation-defense 의 desktop/main.cjs (같은 뿌리의 형제 저장소). */
const { app, BrowserWindow, net, protocol, session } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const SCHEME = 'heromath';
const HOST = 'game';
const ROOT = path.resolve(__dirname, 'web');
const SMOKE = process.argv.includes('--desktop-smoke');

protocol.registerSchemesAsPrivileged([{
  scheme: SCHEME,
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true },
}]);
app.enableSandbox();
app.setName('Hero Math Defense');
if (process.platform === 'win32') app.setAppUserModelId('com.metah.defenehero');

function trusted(raw) {
  try { const u = new URL(raw); return u.protocol === `${SCHEME}:` && u.host === HOST; }
  catch { return false; }
}

function fileFor(raw) {
  if (!trusted(raw)) return null;
  let rel;
  try { rel = decodeURIComponent(new URL(raw).pathname).replace(/^\/+/, '') || 'index.html'; }
  catch { return null; }
  if (rel.includes('\0')) return null;
  const abs = path.resolve(ROOT, rel);
  const relation = path.relative(ROOT, abs);
  if (!relation || relation.startsWith('..') || path.isAbsolute(relation)) return null;
  return abs;
}

function createWindow() {
  const win = new BrowserWindow({
    title: 'Hero Math Defense',
    width: 1440, height: 900, minWidth: 1024, minHeight: 680,
    backgroundColor: '#bfe3ff',
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true,
      devTools: !app.isPackaged,
    },
  });

  // 어린이용이므로 게임 밖으로 나가는 길(새 창 · 다른 주소로 이동)을 모두 막는다
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!trusted(url)) e.preventDefault(); });
  win.webContents.on('will-attach-webview', (e) => e.preventDefault());
  // F11 전체 화면 — 메뉴 막대를 숨겨서 기본 단축키가 없다
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });

  win.webContents.once('did-fail-load', (_e, code, desc, url) => {
    if (!SMOKE) return;
    console.error(`DESKTOP_SMOKE_FAILED ${JSON.stringify({ code, desc, url })}`);
    app.exit(1);
  });
  win.webContents.once('did-finish-load', async () => {
    if (!SMOKE) { win.show(); return; }
    // 데모 봇이 실제로 판을 돌리는지까지 본다 — 화면만 뜨고 게임이 멈춰 있으면 실패
    await new Promise(r => setTimeout(r, 8000));
    try {
      const r = await win.webContents.executeJavaScript(`({
        title: document.title,
        canvas: !!document.querySelector('#scene3d canvas'),
        wave: window.__game && window.__game.state ? window.__game.state.wave : null,
        storage: (() => { try { localStorage.setItem('__probe', '1'); return localStorage.getItem('__probe') === '1'; } catch { return false; } })(),
        node: typeof window.require !== 'undefined' || typeof window.process !== 'undefined',
      })`);
      console.log(`DESKTOP_SMOKE ${JSON.stringify(r)}`);
      app.exit(r.canvas && r.wave >= 1 && r.storage && !r.node ? 0 : 1);
    } catch (err) {
      console.error(`DESKTOP_SMOKE_FAILED ${err.stack || err.message}`);
      app.exit(1);
    }
  });

  win.loadURL(`${SCHEME}://${HOST}/index.html${SMOKE ? '?demo=expert&mute' : ''}`);
}

app.whenReady().then(() => {
  protocol.handle(SCHEME, (req) => {
    const f = fileFor(req.url);
    return f ? net.fetch(pathToFileURL(f).toString()) : new Response('Not found', { status: 404 });
  });
  // 카메라·마이크·알림 등 어떤 권한도 주지 않는다
  session.defaultSession.setPermissionRequestHandler((_wc, _p, cb) => cb(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
