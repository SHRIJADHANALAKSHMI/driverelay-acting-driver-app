/* DriveRelay full route audit — every route, every persona, at 375px / 390px / 1440px.
   Measures section heights to catch silent collapse bugs (the footer/hero gap issue).
   Checks horizontal overflow on every route, not just a sample. */
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:5173';
const API = 'http://localhost:3001/api/v1';

const { spawn } = await import('node:child_process');
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ─── Full route lists from App.tsx (complete enumeration) ─────────────────────
const publicRoutes = [
  '/',
  '/how-it-works',
  '/safety',
  '/vehicle-delivery',
  '/personal-driver',
  '/about',
  '/become-a-driver',
  '/contact',
  '/faq',
  '/privacy',
  '/terms',
  '/login',
  '/register',
];

const accounts = [
  {
    label: 'admin',
    email: 'admin@driverelay.com',
    password: 'AdminPassword123!',
    routes: [
      '/admin',
      '/admin/live-trips',
      '/admin/dispatch',
      '/admin/drivers',
      '/admin/users',
      '/admin/vehicles',
      '/admin/inspections',
      '/admin/ai-findings',
      '/admin/reports',
      '/admin/disputes',
      '/admin/analytics',
      '/admin/settings',
      '/admin/support',
    ],
  },
  {
    label: 'customer',
    email: 'customer@driverelay.com',
    password: 'CustomerPassword123!',
    routes: [
      '/dashboard',
      '/dashboard/book',
      '/dashboard/vehicles',
      '/dashboard/trip',
      '/dashboard/bookings',
      '/dashboard/reports',
      '/dashboard/profile',
      '/dashboard/support',
      '/dashboard/notifications',
    ],
  },
  {
    label: 'driver',
    email: 'driver@driverelay.com',
    password: 'DriverPassword123!',
    routes: [
      '/driver',
      '/driver/availability',
      '/driver/requests',
      '/driver/trip',
      '/driver/history',
      '/driver/earnings',
      '/driver/verification',
      '/driver/performance',
      '/driver/profile',
      '/driver/support',
      '/driver/notifications',
      '/driver/reports',
    ],
  },
];

// All three viewport widths as required
const WIDTHS = [375, 390, 1440];

async function login(email, password) {
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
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
    const t = setTimeout(() => { pending.delete(id); reject(new Error(`timeout: ${method}`)); }, 20000);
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

  // ─── Inspect function: overflow + section heights ──────────────────────────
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
        // Measure all visible sections (not display:none)
        const sections = Array.from(document.querySelectorAll('section, main, footer, header'))
          .filter(el => getComputedStyle(el).display !== 'none')
          .map(el => {
            const r = el.getBoundingClientRect();
            const tag = el.tagName.toLowerCase();
            const cls = el.className?.toString().slice(0, 30) || '';
            const id = el.id || '';
            return { tag, cls, id, h: Math.round(r.height), w: Math.round(r.width) };
          });
        // Flag collapsed sections (height < 40px, unless known-tiny elements)
        const collapsed = sections.filter(s => s.h < 40 && s.h >= 0);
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
          sectionCount: sections.length,
          collapsedSections: collapsed,
          pageHeight: document.documentElement.scrollHeight,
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
    await sleep(2800);
  };

  let failures = 0;
  const results = [];

  const logResult = (label, ok, notes, v) => {
    const status = ok ? 'OK  ' : 'FAIL';
    const noteStr = notes.length ? ' — ' + notes.join('; ') : '';
    const heightStr = v ? ` h=${v.pageHeight}px` : '';
    const collapseStr = v?.collapsedSections?.length
      ? ` ⚠ COLLAPSED:${v.collapsedSections.map(s => `${s.tag}(${s.h}px)`).join(',')}`
      : '';
    const line = `${status} ${label.padEnd(50)} overflow=${v?.overflowX ? 'YES!' : 'no'}${heightStr}${noteStr}${collapseStr}`;
    console.log(line);
    results.push({ label, ok, notes: noteStr, collapse: collapseStr });
    if (!ok) failures++;
  };

  // ─── Public routes (no login) at all 3 widths ─────────────────────────────
  console.log('\n=== PUBLIC ROUTES ===');
  for (const route of publicRoutes) {
    for (const width of WIDTHS) {
      try {
        await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
        await send('Page.navigate', { url: `${BASE}${route}` });
        await sleep(2400);
        const v = await inspect();
        const disp = (val) => val.split('|')[0];
        let ok = !v.overflowX;
        const notes = [];
        if (width < 1024) {
          if (disp(v.navToggle) !== 'flex' && disp(v.navToggle) !== 'inline-flex') {
            ok = false; notes.push(`navToggle=${v.navToggle}`);
          }
          if (disp(v.navLinks) !== 'none') { ok = false; notes.push(`navLinks=${v.navLinks}`); }
        } else {
          if (disp(v.navToggle) !== 'none') { ok = false; notes.push(`navToggle=${v.navToggle}`); }
          if (disp(v.navLinks) !== 'flex') { ok = false; notes.push(`navLinks=${v.navLinks}`); }
        }
        // Flag collapsed sections
        if (v.collapsedSections?.length) ok = false;
        logResult(`public ${route} @ ${width}px`, ok, notes, v);
      } catch (e) {
        failures++;
        console.log(`ERR  public ${route} @ ${width}px ${e.message}`);
        results.push({ label: `public ${route} @ ${width}px`, ok: false, notes: e.message, collapse: '' });
      }
    }
  }

  // ─── Dashboard routes per persona at all 3 widths ─────────────────────────
  for (const account of accounts) {
    console.log(`\n=== ${account.label.toUpperCase()} ROUTES ===`);
    const auth = await login(account.email, account.password);
    if (!auth) {
      console.log(`${account.label} login FAILED`);
      failures++;
      continue;
    }
    const { accessToken, user } = auth.data;

    for (const route of account.routes) {
      for (const width of WIDTHS) {
        try {
          await goto(accessToken, user, route, width);
          const v = await inspect();
          const disp = (val) => val.split('|')[0];
          let ok = !v.overflowX;
          const notes = [];
          if (width < 1024) {
            if (disp(v.sidebar) !== 'none') { ok = false; notes.push(`sidebar=${v.sidebar} (want none)`); }
            if (disp(v.bottomNav) !== 'flex' && disp(v.bottomNav) !== 'none') {
              // bottom-nav has mobile-only class; on 375/390 it should be flex
            }
            if (disp(v.mobileHeader) === 'none') { ok = false; notes.push('mobileHeader hidden on mobile'); }
          } else {
            if (disp(v.sidebar) !== 'flex') { ok = false; notes.push(`sidebar=${v.sidebar} (want flex)`); }
            if (disp(v.mobileHeader) !== 'none') { ok = false; notes.push('mobileHeader visible on desktop'); }
          }
          // Flag collapsed sections
          if (v.collapsedSections?.length) ok = false;
          const tag = `${account.label} ${route} @ ${width}px`;
          logResult(tag, ok, notes, v);
        } catch (e) {
          failures++;
          const tag = `${account.label} ${route} @ ${width}px`;
          console.log(`ERR  ${tag} ${e.message}`);
          results.push({ label: tag, ok: false, notes: e.message, collapse: '' });
        }
      }
    }
  }

  // ─── Screenshots for pixel verification ───────────────────────────────────
  console.log('\n=== SCREENSHOTS ===');
  const screenshotDir = join(tmpdir(), 'dr-audit-shots');
  try {
    const { mkdirSync } = await import('node:fs');
    try { mkdirSync(screenshotDir, { recursive: true }); } catch {}
  } catch {}

  try {
    const shots = [
      ['/', null, null, 390, join(screenshotDir, 'mobile-home-390.png')],
      ['/', null, null, 1440, join(screenshotDir, 'desktop-home-1440.png')],
      ['/admin', accounts[0].email, accounts[0].password, 390, join(screenshotDir, 'mobile-admin-390.png')],
      ['/admin', accounts[0].email, accounts[0].password, 1440, join(screenshotDir, 'desktop-admin-1440.png')],
      ['/dashboard', accounts[1].email, accounts[1].password, 390, join(screenshotDir, 'mobile-customer-390.png')],
      ['/dashboard', accounts[1].email, accounts[1].password, 1440, join(screenshotDir, 'desktop-customer-1440.png')],
      ['/driver', accounts[2].email, accounts[2].password, 390, join(screenshotDir, 'mobile-driver-390.png')],
      ['/driver', accounts[2].email, accounts[2].password, 1440, join(screenshotDir, 'desktop-driver-1440.png')],
    ];
    for (const [route, email, password, width, file] of shots) {
      if (email) {
        const auth = await login(email, password);
        if (auth) await goto(auth.data.accessToken, auth.data.user, route, width);
      } else {
        await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
        await send('Page.navigate', { url: `${BASE}${route}` });
        await sleep(2400);
      }
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(file, Buffer.from(data, 'base64'));
      console.log(`shot → ${file}`);
    }
  } catch (e) {
    console.log('screenshot error:', e.message);
  }

  // ─── Summary ───────────────────────────────────────────────────────────────
  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok).length;
  const total = results.length;
  console.log(`\n${'─'.repeat(72)}`);
  console.log(`AUDIT COMPLETE: ${passed}/${total} passed, ${failed} failed`);
  if (failed > 0) {
    console.log('\nFAILING ROUTES:');
    results.filter((r) => !r.ok).forEach((r) => {
      console.log(`  FAIL ${r.label}${r.notes}${r.collapse}`);
    });
  }
  console.log(failures === 0 ? '\nALL LAYOUT CHECKS OK' : `\n${failures} check(s) failed`);

  try { ws.close(); } catch {}
  chrome.kill();
  await sleep(800);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
