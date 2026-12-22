/* Milestone 2 accept-path smoke: accept a pending dispatch as the e2e driver and
   verify trip_updated broadcast, driver active trip, booking status, and admin view. */
import { io } from 'socket.io-client';

const BASE = 'http://localhost:3001/api/v1';
const SOCKET_URL = 'http://localhost:3001';
const log = (...a) => console.log('[smoke-accept]', ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function login(email, password) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`login failed ${res.status}`);
  return (await res.json()).data;
}

const drv = await login('driver.e2e.buffy@example.com', 'Password123!');
const admin = await login('admin@driverelay.com', 'AdminPassword123!');
const dh = { Authorization: `Bearer ${drv.accessToken}`, 'Content-Type': 'application/json' };
const ah = { Authorization: `Bearer ${admin.accessToken}` };

const offers = (await (await fetch(`${BASE}/bookings/dispatch`, { headers: dh })).json()).data;
log(`pending offers=${offers.length}`);
const offer = offers.find((o) => o.status === 'PENDING' || !o.status) ?? offers[0];
if (!offer?.id) throw new Error('no pending dispatch offer available');
log(`accepting dispatch=${offer.id} booking=${offer.bookingId}`);

const socket = io(SOCKET_URL, { auth: { token: drv.accessToken }, reconnection: false });
let tripUpdated = null;
socket.on('trip_updated', (p) => { tripUpdated = p; log('EVENT trip_updated', JSON.stringify(p)); });
await new Promise((resolve, reject) => {
  socket.once('connect', resolve);
  socket.once('connect_error', reject);
  setTimeout(() => reject(new Error('socket connect timeout')), 10000);
});
socket.emit('join_trip', offer.bookingId);
await sleep(500);

const accRes = await fetch(`${BASE}/bookings/dispatch/${offer.id}/accept`, { method: 'POST', headers: dh });
log(`accept http=${accRes.status} body=${await accRes.text()}`);
for (let i = 0; i < 10 && !tripUpdated; i++) await sleep(500);

const active = (await (await fetch(`${BASE}/bookings/active`, { headers: dh })).json()).data;
log(`driver active trip id=${active?.id} status=${active?.status}`);

const adminBooking = (await (await fetch(`${BASE}/admin/bookings/${offer.bookingId}`, { headers: ah })).json()).data;
log(`admin booking status=${adminBooking?.status} driverId=${adminBooking?.driverId}`);

const dispatchAfter = (await (await fetch(`${BASE}/bookings/dispatch`, { headers: dh })).json()).data;
const sameBookingPending = dispatchAfter.filter((o) => o.bookingId === offer.bookingId).length;
log(`driver pending offers after accept=${dispatchAfter.length} (same booking=${sameBookingPending})`);

socket.close();
const pass = accRes.ok && tripUpdated && active?.id && adminBooking?.status === 'DRIVER_ASSIGNED' && sameBookingPending === 0;
log(`RESULT accept_ok=${!!accRes.ok} trip_updated=${!!tripUpdated} admin_status=${adminBooking?.status} same_booking_offers_cleared=${sameBookingPending === 0}`);
console.log(`SMOKE_ACCEPT_${pass ? 'OK' : 'FAIL'}`);
process.exit(pass ? 0 : 1);
