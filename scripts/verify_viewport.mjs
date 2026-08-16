/* DriveRelay mobile-first verification — renders routes at 390px and 1440px for all
   three personas (admin, customer, driver), asserts the layout actually changes between
   viewports (sidebar vs bottom-nav vs hamburger), and checks for horizontal overflow. */
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:5173';
const API = 'http://localhost:3001/api/v1';

const { spawn } = await import('node:child_process');
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const accounts = [
  {
    label: 'admin',
    email: 'admin@driverelay.com',
    password: 'AdminPassword123!',
    routes: ['/admin', '/admin/dispatch', '/admin/settings'],
  },
  {
    label: 'customer',
    email: 'customer@driverelay.com',
    password: 'CustomerPassword123!',
    routes: ['/dashboard', '/dashboard/book', '/dashboard/trip', '/dashboard/vehicles', '/dashboard/bookings'],
  },
  {
    label: 'driver',
    email: 'driver@driverelay.com',
    password: 'DriverPassword123!',
    routes: ['/driver', '/driver/requests', '/driver/trip', '/driver/earnings', '/driver/history'],
  },
];

async function login(email, password) {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) return null;
  return res.json();
}

async function main() {
  const profileDir = mkdtempSync(join(tmpdir(), 'dr-vp-'));
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9223',
    `--user-data-dir=${profileDir}`, 'about:blank',
  ], { stdio: 'ignore' });

  await sleep(3000);
  const tabs = await fetch('http://localhost:9223/json/list').then((r) => r.json());
  const tab = tabs.find((t) => t.type === 'page') ?? tabs[0];
  if (!tab) { console.log('NO TAB'); chrome.kill(); process.exit(1); }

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

  const inspect = async () => {
    const { result } = await send('Runtime.evaluate', {
      expression: `(() => {
        const style = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return 'MISSING';
          const cs = getComputedStyle(el);
          return cs.display + (cs.position === 'fixed' ? '|fixed' : '');
        };
        const card = document.querySelector('.card');
        return {
          w: window.innerWidth,
          scrollW: document.documentElement.scrollWidth,
          overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
          sidebar: style('.sidebar'),
          bottomNav: style('.bottom-nav'),
          mobileHeader: style('.mobile-header'),
          navToggle: style('.nav-toggle'),
          navLinks: style('.nav-links'),
          cardShadow: card ? getComputedStyle(card).boxShadow : 'no-card',
          cardRadius: card ? getComputedStyle(card).borderRadius : '',
          bg: getComputedStyle(document.body).backgroundColor,
          cards: document.querySelectorAll('.card').length,
          heading: (document.querySelector('h1, h2, h3')?.innerText || '').trim().slice(0, 40),
        };
      })()`,
      returnByValue: true,
    });
    return result.value;
  };

  const goto = async (token, user, route, width) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
    await send('Page.navigate', { url: `${BASE}/login` });
    await sleep(500);
    await send('Runtime.evaluate', {
      expression: `localStorage.setItem('accessToken', ${JSON.stringify(token)});
                   localStorage.setItem('user', ${JSON.stringify(JSON.stringify(user))});
                   location.href = ${JSON.stringify(route)};`,
    });
    await sleep(2600);
  };

  let failures = 0;

  // Public routes (no login)
  for (const route of ['/', '/how-it-works']) {
    for (const width of [390, 1440]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
      await send('Page.navigate', { url: `${BASE}${route}` });
      await sleep(2200);
      const v = await inspect();
      const disp = (val) => val.split('|')[0];
      let ok = !v.overflowX;
      const notes = [];
      if (width === 390) {
        if (disp(v.navToggle) !== 'flex') { ok = false; notes.push(`navToggle=${v.navToggle}`); }
        if (disp(v.navLinks) !== 'none') { ok = false; notes.push(`navLinks=${v.navLinks}`); }
      } else {
        if (disp(v.navToggle) !== 'none') { ok = false; notes.push(`navToggle=${v.navToggle}`); }
        if (disp(v.navLinks) !== 'flex') { ok = false; notes.push(`navLinks=${v.navLinks}`); }
      }
      if (!ok) failures++;
      console.log(`${ok ? 'OK  ' : 'FAIL'} ${route} @ ${width}px overflow=${v.overflowX ? 'YES!' : 'no'}${notes.length ? ' — ' + notes.join('; ') : ''}`);
    }
  }

  // Dashboard routes per persona
  for (const account of accounts) {
    const auth = await login(account.email, account.password);
    if (!auth) { console.log(`${account.label} login FAILED`); failures++; continue; }
    const { accessToken, user } = auth.data;

    for (const route of account.routes) {
      for (const width of [390, 1440]) {
        try {
          await goto(accessToken, user, route, width);
          const v = await inspect();
          const disp = (val) => val.split('|')[0];
          let ok = !v.overflowX;
          const notes = [];
          if (width === 390) {
            if (disp(v.sidebar) !== 'none') { ok = false; notes.push(`sidebar=${v.sidebar} (want none)`); }
            if (disp(v.bottomNav) !== 'flex') { ok = false; notes.push(`bottomNav=${v.bottomNav} (want flex)`); }
            if (disp(v.mobileHeader) === 'none') { ok = false; notes.push('mobileHeader hidden on mobile'); }
          } else {
            if (disp(v.sidebar) !== 'flex') { ok = false; notes.push(`sidebar=${v.sidebar} (want flex)`); }
            if (disp(v.bottomNav) !== 'none') { ok = false; notes.push(`bottomNav=${v.bottomNav} (want none)`); }
            if (disp(v.mobileHeader) !== 'none') { ok = false; notes.push('mobileHeader visible on desktop'); }
          }
          if (v.blank === true) { ok = false; notes.push('blank page'); }
          if (!ok) failures++;
          const tag = `${account.label} ${route} @ ${width}px`;
          console.log(`${ok ? 'OK  ' : 'FAIL'} ${tag.padEnd(38)} overflow=${v.overflowX ? 'YES!' : 'no'} cards=${v.cards} heading="${v.heading}"${notes.length ? ' — ' + notes.join('; ') : ''}`);
        } catch (e) {
          failures++;
          console.log(`ERR  ${account.label} ${route} @ ${width}px ${e.message}`);
        }
      }
    }
  }

  // Screenshots for pixel verification (all three personas, both widths)
  try {
    const shots = [
      ['/', null, null, 390, join(tmpdir(), 'dr-mobile-home.png')],
      ['/', null, null, 1440, join(tmpdir(), 'dr-desktop-home.png')],
      ['/admin', accounts[0].email, accounts[0].password, 390, join(tmpdir(), 'dr-mobile-admin.png')],
      ['/admin', accounts[0].email, accounts[0].password, 1440, join(tmpdir(), 'dr-desktop-admin.png')],
      ['/dashboard', accounts[1].email, accounts[1].password, 390, join(tmpdir(), 'dr-mobile-customer.png')],
      ['/dashboard', accounts[1].email, accounts[1].password, 1440, join(tmpdir(), 'dr-desktop-customer.png')],
      ['/driver', accounts[2].email, accounts[2].password, 390, join(tmpdir(), 'dr-mobile-driver.png')],
      ['/driver', accounts[2].email, accounts[2].password, 1440, join(tmpdir(), 'dr-desktop-driver.png')],
    ];
    for (const [route, email, password, width, file] of shots) {
      if (email) {
        const auth = await login(email, password);
        await goto(auth.data.accessToken, auth.data.user, route, width);
      } else {
        await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
        await send('Page.navigate', { url: `${BASE}${route}` });
        await sleep(2200);
      }
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const { writeFileSync } = await import('node:fs');
      writeFileSync(file, Buffer.from(data, 'base64'));
      console.log(`shot ${file}`);
    }
  } catch (e) {
    console.log('screenshot error:', e.message);
  }

  console.log(failures === 0 ? '\nALL LAYOUT CHECKS OK' : `\n${failures} check(s) failed`);
  try { ws.close(); } catch {}
  chrome.kill();
  await sleep(800);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
