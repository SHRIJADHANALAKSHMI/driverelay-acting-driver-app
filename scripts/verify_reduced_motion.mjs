/* Verify prefers-reduced-motion: transitions collapse to near-zero while
   functional state changes (drawer, public menu, modal) still work. */
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:5173';
const API = 'http://localhost:3001/api/v1';

const { spawn } = await import('node:child_process');
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const profileDir = mkdtempSync(join(tmpdir(), 'dr-rm-'));
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9226',
    `--user-data-dir=${profileDir}`, 'about:blank',
  ], { stdio: 'ignore' });
  await sleep(3000);

  const tabs = await fetch('http://localhost:9226/json/list').then((r) => r.json());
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

  // Emulate OS-level reduced motion
  await send('Emulation.setEmulatedMedia', {
    media: 'screen',
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });

  const evalJs = async (expression) => {
    const { result } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return result.value;
  };

  let failures = 0;
  const flag = (ok, label, extra = '') => {
    if (!ok) failures++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${extra ? ' — ' + extra : ''}`);
  };

  // 1. Public page: transition durations near-zero, hamburger still opens menu
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: `${BASE}/` });
  await sleep(2200);

  const timings = await evalJs(`(() => {
    const btn = document.querySelector('.btn-primary');
    const card = document.querySelector('.card');
    const cs = btn ? getComputedStyle(btn) : null;
    const ccs = card ? getComputedStyle(card) : null;
    return {
      btnTransition: cs ? cs.transitionDuration : 'n/a',
      cardTransition: ccs ? ccs.transitionDuration : 'n/a',
      btnHoverTransform: cs ? cs.transform : 'n/a',
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
  })()`);
  flag(timings.reduced === true, `media query matched: reduce=${timings.reduced}`);
  flag(parseFloat(timings.btnTransition) <= 0.01, `button transition ${timings.btnTransition} ≈ 0`);
  flag(parseFloat(timings.cardTransition) <= 0.01, `card transition ${timings.cardTransition} ≈ 0`);

  await evalJs(`document.querySelector('.nav-toggle').click()`);
  await sleep(300);
  const menu = await evalJs(`(() => { const m = document.querySelector('.nav-menu-mobile'); return { open: m.classList.contains('open'), visible: getComputedStyle(m).visibility === 'visible' }; })()`);
  flag(menu.open && menu.visible, 'public menu still opens (instant)', JSON.stringify(menu));

  // 2. Dashboard drawer still opens
  const auth = await fetch(`${API}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'driver@driverelay.com', password: 'DriverPassword123!' }),
  }).then((r) => r.json());
  await send('Runtime.evaluate', {
    expression: `localStorage.setItem('accessToken', ${JSON.stringify(auth.data.accessToken)});
                 localStorage.setItem('user', ${JSON.stringify(JSON.stringify(auth.data.user))});
                 location.href = '${BASE}/driver';`,
  });
  await sleep(2600);
  await evalJs(`document.querySelector('.mobile-header .icon-btn').click()`);
  await sleep(300);
  const drawer = await evalJs(`(() => { const d = document.querySelector('.drawer-nav'); return { open: d.classList.contains('open'), visible: getComputedStyle(d).visibility === 'visible', links: d.querySelectorAll('a').length }; })()`);
  flag(drawer.open && drawer.visible && drawer.links === 10, 'driver drawer still opens (instant)', JSON.stringify(drawer));

  // 3. Modal still opens (admin booking detail — use the seeded active booking)
  const active = await fetch(`${API}/bookings/active`, { headers: { Authorization: `Bearer ${auth.data.accessToken}` } }).then((r) => r.json());
  const someBooking = active.data?.id;
  if (someBooking) {
    const adminAuth = await fetch(`${API}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@driverelay.com', password: 'AdminPassword123!' }),
    }).then((r) => r.json());
    await send('Runtime.evaluate', {
      expression: `localStorage.setItem('accessToken', ${JSON.stringify(adminAuth.data.accessToken)});
                   localStorage.setItem('user', ${JSON.stringify(JSON.stringify(adminAuth.data.user))});
                   location.href = '${BASE}/admin/bookings/${someBooking}';`,
    });
    await sleep(2400);
    const hasModalBtn = await evalJs(`!![...document.querySelectorAll('button')].find(b => b.innerText.includes('Force cancel'))`);
    if (hasModalBtn) {
      await evalJs(`[...document.querySelectorAll('button')].find(b => b.innerText.includes('Force cancel')).click()`);
      await sleep(400);
      const modal = await evalJs(`(() => { const m = document.querySelector('.modal-backdrop'); const d = document.querySelector('.modal'); return m ? { backdrop: getComputedStyle(m).display !== 'none', dialog: d ? getComputedStyle(d).display !== 'none' : false } : null; })()`);
      flag(!!modal && modal.backdrop && modal.dialog, 'modal still opens (instant)', JSON.stringify(modal));
      // Close it via backdrop click
      await evalJs(`document.querySelector('.modal-backdrop').click()`);
      await sleep(300);
      const closed = await evalJs(`document.querySelector('.modal-backdrop') === null`);
      flag(closed, 'modal backdrop click-to-close functional');
    } else {
      console.log('SKIP modal open — booking page rendered without the cancel button');
    }
  } else {
    console.log('SKIP modal check — no seeded active booking id found');
  }

  console.log(failures === 0 ? '\nALL REDUCED-MOTION CHECKS OK' : `\n${failures} check(s) failed`);
  try { ws.close(); } catch {}
  chrome.kill();
  await sleep(800);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
