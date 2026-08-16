/* DriveRelay dashboard smoke test — logs in via the API and renders routes in headless Chrome. */
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:5173';
const API = 'http://localhost:3001/api/v1';

const admin = { email: 'admin@driverelay.com', password: 'AdminPassword123!', routes: [
  '/admin', '/admin/live-trips', '/admin/dispatch', '/admin/drivers', '/admin/users',
  '/admin/vehicles', '/admin/inspections', '/admin/ai-findings', '/admin/reports',
  '/admin/disputes', '/admin/analytics', '/admin/settings', '/admin/support',
] };

const { spawn } = await import('node:child_process');
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  const profileDir = mkdtempSync(join(tmpdir(), 'dr-smoke-'));
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9222',
    `--user-data-dir=${profileDir}`, 'about:blank',
  ], { stdio: 'ignore' });

  await sleep(3000);

  const tabs = await fetch('http://localhost:9222/json/list').then((r) => r.json());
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

  const exceptions = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params?.exceptionDetails?.exception?.description || msg.params?.exceptionDetails?.text;
      if (d) exceptions.push(d.slice(0, 300));
    }
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
  };
  await send('Runtime.enable');
  await send('Page.enable');

  const auth = await login(admin.email, admin.password);
  if (!auth) { console.log('Admin login failed'); process.exit(1); }
  const { accessToken, user } = auth.data;

  let failures = 0;
  for (const route of admin.routes) {
    try {
      await send('Page.navigate', { url: `${BASE}/login` });
      await sleep(700);
      await send('Runtime.evaluate', {
        expression: `localStorage.setItem('accessToken', ${JSON.stringify(accessToken)});
                     localStorage.setItem('user', ${JSON.stringify(JSON.stringify(user))});
                     location.href = ${JSON.stringify(route)};`,
      });
      await sleep(2800);
      const { result } = await send('Runtime.evaluate', {
        expression: `(() => {
          const h = document.querySelector('h1, h2, h3');
          return { title: document.title, heading: h ? h.innerText.trim() : '', textLen: document.body.innerText.length,
                   err: document.body.innerText.includes('Unable to load'),
                   blank: document.body.innerText.trim().length < 40 };
        })()`,
        returnByValue: true,
      });
      const v = result.value;
      const ok = !v.blank && !v.err;
      if (!ok) failures++;
      console.log(`${ok ? 'OK  ' : 'FAIL'} ${route.padEnd(26)} heading="${(v.heading || '').slice(0, 42)}" len=${v.textLen}`);
    } catch (e) {
      failures++;
      console.log(`ERR  ${route.padEnd(26)} ${e.message}`);
    }
  }

  console.log('\nRuntime exceptions:', exceptions.length ? exceptions.slice(0, 10) : 'none');
  console.log(failures === 0 ? 'ALL ROUTES OK' : `${failures} route(s) failed`);

  try { ws.close(); } catch {}
  chrome.kill();
  await sleep(800);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
