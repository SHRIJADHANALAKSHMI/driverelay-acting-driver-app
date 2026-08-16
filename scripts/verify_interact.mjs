/* Verify the mobile hamburger opens the drawer with the correct role-specific link set,
   and that the bottom nav renders the right items, for admin / customer / driver. */
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:5173';
const API = 'http://localhost:3001/api/v1';

const { spawn } = await import('node:child_process');
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const roles = [
  { label: 'admin', email: 'admin@driverelay.com', password: 'AdminPassword123!', route: '/admin', drawerLinks: 12, bottomItems: 5, target: '/admin/live-trips' },
  { label: 'customer', email: 'customer@driverelay.com', password: 'CustomerPassword123!', route: '/dashboard', drawerLinks: 9, bottomItems: 5, target: '/dashboard/trip' },
  { label: 'driver', email: 'driver@driverelay.com', password: 'DriverPassword123!', route: '/driver', drawerLinks: 10, bottomItems: 5, target: '/driver/requests' },
];

async function main() {
  const profileDir = mkdtempSync(join(tmpdir(), 'dr-int-'));
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9224',
    `--user-data-dir=${profileDir}`, 'about:blank',
  ], { stdio: 'ignore' });
  await sleep(3000);

  const tabs = await fetch('http://localhost:9224/json/list').then((r) => r.json());
  const tab = tabs.find((t) => t.type === 'page') ?? tabs[0];
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  let msgId = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++msgId;
    const t = setTimeout(() => { pending.delete(id); reject(new Error(`timeout: ${method}`)); }, 15000);
    pending.set(id, (result) => { clearTimeout(t); resolve(result); });
    ws.send(JSON.stringify({ id, method, params }));
  });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
  };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('ws error')); });
  await send('Runtime.enable');
  await send('Page.enable');

  const evalJs = async (expression) => {
    const { result } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return result.value;
  };

  let failures = 0;

  // 1. Public page hamburger
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: `${BASE}/` });
  await sleep(2200);
  const beforePublic = await evalJs(`(() => { const m = document.querySelector('.nav-menu-mobile'); return { open: m.classList.contains('open'), visible: getComputedStyle(m).display !== 'none' }; })()`);
  await evalJs(`document.querySelector('.nav-toggle').click()`);
  await sleep(500);
  const afterPublic = await evalJs(`(() => { const m = document.querySelector('.nav-menu-mobile'); return { open: m.classList.contains('open'), visible: getComputedStyle(m).display !== 'none', links: m.querySelectorAll('a').length }; })()`);
  const publicOk = !beforePublic.open && afterPublic.open && afterPublic.visible && afterPublic.links >= 5;
  if (!publicOk) failures++;
  console.log(`${publicOk ? 'OK  ' : 'FAIL'} public hamburger → menu: before=${JSON.stringify(beforePublic)} after=${JSON.stringify(afterPublic)}`);

  await evalJs(`document.querySelector('.nav-menu-mobile a').click()`);
  await sleep(1500);
  const navPath = await evalJs(`location.pathname`);
  if (navPath === '/') failures++;
  console.log(`${navPath !== '/' ? 'OK  ' : 'FAIL'} menu link navigates → ${navPath}`);

  // 2. Per-role drawer + bottom nav
  for (const role of roles) {
    const auth = await fetch(`${API}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: role.email, password: role.password }),
    }).then((r) => r.json());

    await send('Runtime.evaluate', {
      expression: `localStorage.setItem('accessToken', ${JSON.stringify(auth.data.accessToken)});
                   localStorage.setItem('user', ${JSON.stringify(JSON.stringify(auth.data.user))});
                   location.href = '${BASE}${role.route}';`,
    });
    await sleep(2600);

    // Drawer closed by default
    const before = await evalJs(`(() => { const d = document.querySelector('.drawer-nav'); return { open: d.classList.contains('open'), visible: getComputedStyle(d).visibility === 'visible' }; })()`);
    // Open drawer via header hamburger
    await evalJs(`document.querySelector('.mobile-header .icon-btn').click()`);
    await sleep(500);
    const after = await evalJs(`(() => { const d = document.querySelector('.drawer-nav'); return { open: d.classList.contains('open'), visible: getComputedStyle(d).visibility === 'visible', links: d.querySelectorAll('a').length }; })()`);
    const drawerOk = !before.open && after.open && after.visible && after.links === role.drawerLinks;
    if (!drawerOk) failures++;
    console.log(`${drawerOk ? 'OK  ' : 'FAIL'} ${role.label} drawer: before=${JSON.stringify(before)} after=${JSON.stringify(after)} (want ${role.drawerLinks} links)`);

    // Drawer link navigates + auto-closes
    await evalJs(`document.querySelector('.drawer-nav a[href="${role.target}"]').click()`);
    await sleep(1600);
    const path = await evalJs(`location.pathname`);
    const closed = await evalJs(`(() => { const d = document.querySelector('.drawer-nav'); return !d.classList.contains('open'); })()`);
    const navOk = path === role.target && closed;
    if (!navOk) failures++;
    console.log(`${navOk ? 'OK  ' : 'FAIL'} ${role.label} drawer link → ${path}, auto-closed=${closed}`);

    // Bottom nav items
    const bottom = await evalJs(`(() => { const b = document.querySelector('.bottom-nav'); return b ? { items: b.querySelectorAll('a').length, labels: [...b.querySelectorAll('a span')].map(s => s.innerText) } : null; })()`);
    const bottomOk = bottom && bottom.items === role.bottomItems;
    if (!bottomOk) failures++;
    console.log(`${bottomOk ? 'OK  ' : 'FAIL'} ${role.label} bottom nav items=${bottom?.items} labels=[${(bottom?.labels || []).join(', ')}]`);
  }

  console.log(failures === 0 ? '\nALL INTERACTION CHECKS OK' : `\n${failures} check(s) failed`);
  try { ws.close(); } catch {}
  chrome.kill();
  await sleep(800);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
