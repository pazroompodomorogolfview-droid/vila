// GET /api/availability?villa=<id> — public: the booked nights of one villa (dates only,
// never guest data). Read live from the database so the calendar is always current.
import { listBookings } from '../lib/store.js';
import { bookedRanges, todayWIB } from '../lib/availability.js';
import { json, fail, handle } from '../lib/http.js';

export const GET = handle(async (request) => {
  const villa = new URL(request.url).searchParams.get('villa') || '';
  if (!/^[a-z0-9-]{1,40}$/.test(villa)) return fail('Villa tidak valid.');
  const booked = bookedRanges(await listBookings(), villa, todayWIB());
  return json({ villa, booked, updatedAt: new Date().toISOString() }, 200, { 'Cache-Control': 'no-store' });
});
