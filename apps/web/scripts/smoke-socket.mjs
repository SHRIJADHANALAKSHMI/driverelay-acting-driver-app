/* Milestone 2 realtime smoke: verifies dispatch:offer push and location_updated relay. */
import { io } from 'socket.io-client';

const BASE = 'http://localhost:3001/api/v1';
const SOCKET_URL = 'http://localhost:3001';

async function login(email, password) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`login failed ${res.status}`);
  return (await res.json()).data;
}

const log = (...a) => console.log('[smoke]', ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const driver = await login('driver.e2e.buffy@example.com', 'Password123!');
const customer = await login('customer@driverelay.com', 'CustomerPassword123!');

const vehiclesRes = await fetch(`${BASE}/vehicles`, { headers: { Authorization: `Bearer ${customer.accessToken}` } });
const vehicles = (await vehiclesRes.json()).data;
if (!vehicles?.length) throw new Error('customer has no vehicles');
log(`vehicles=${vehicles.length}`);

const socket = io(SOCKET_URL, { auth: { token: driver.accessToken }, reconnection: false });
const events = [];
let dispatchOffer = null;
let locationUpdate = null;

socket.on('connect', () => log('driver socket connected', socket.id));
socket.on('connect_error', (e) => log('connect_error', e.message));
socket.on('dispatch:offer', (p) => { dispatchOffer = p; log('EVENT dispatch:offer', JSON.stringify(p)); });
socket.on('notification:new', (p) => log('EVENT notification:new', JSON.stringify(p)));
socket.on('trip_updated', (p) => log('EVENT trip_updated', JSON.stringify(p)));
socket.on('location_updated', (p) => { locationUpdate = p; log('EVENT location_updated', JSON.stringify(p)); });

await new Promise((resolve, reject) => {
  socket.once('connect', resolve);
  socket.once('connect_error', reject);
  setTimeout(() => reject(new Error('socket connect timeout')), 10000);
});

const bookingRes = await fetch(`${BASE}/bookings`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${customer.accessToken}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    vehicleId: vehicles[0].id,
    tripType: 'VEHICLE_DELIVERY',
    pickupAddress: 'Realtime smoke pickup point',
    pickupLat: 11.0168,
    pickupLng: 76.9558,
    destinationAddress: 'Realtime smoke destination',
    destinationLat: 11.0310,
    destinationLng: 76.9650,
  }),
});
if (!bookingRes.ok) throw new Error(`booking failed ${bookingRes.status} ${await bookingRes.text()}`);
const booking = (await bookingRes.json()).data;
log(`booking=${booking.id} status=${booking.status}`);

for (let i = 0; i < 20 && !dispatchOffer; i++) await sleep(500);

socket.emit('join_trip', booking.id);
await sleep(500);
socket.emit('driver_location_update', { bookingId: booking.id, lat: 11.0201, lng: 76.9580, heading: 42, speed: 18 });
for (let i = 0; i < 10 && !locationUpdate; i++) await sleep(500);

socket.close();
log(`RESULT dispatch_offer_received=${!!dispatchOffer} location_updated_received=${!!locationUpdate}`);
console.log(`SMOKE_REALTIME_${dispatchOffer && locationUpdate ? 'OK' : 'FAIL'}`);
process.exit(dispatchOffer && locationUpdate ? 0 : 1);
