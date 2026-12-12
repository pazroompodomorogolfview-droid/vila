// Which nights of a villa are taken. A paid DP (proof uploaded, "dp-masuk") holds the dates
// while the admin checks it; confirmed stays block them too. A survey request ("baru") is not
// a booking: it never blocks dates, so nobody can hold a villa without paying.
export const BLOCKING = ['dp-masuk', 'dikonfirmasi', 'lunas', 'selesai'];

/** A DP sent from the website holds the dates this long (hours, set in the admin panel). If the
 *  admin has not confirmed it by then, the dates open again, so a fake transfer screenshot
 *  cannot lock a villa for good. */
export const HOLD_HOURS = 12;
export const holdUntil = (hours = HOLD_HOURS) => new Date(Date.now() + (hours || HOLD_HOURS) * 3600e3).toISOString();

/** Whether a booking takes its nights right now. */
export const isBlocking = (b, nowISO = new Date().toISOString()) =>
  BLOCKING.includes(b.status) && !(b.status === 'dp-masuk' && b.holdUntil && b.holdUntil < nowISO);

/** Nights [checkin, checkout) overlap — the checkout day itself stays free for the next guest. */
export const overlaps = (a, b) => a.checkin < b.checkout && b.checkin < a.checkout;

/** Merged, sorted [[checkin, checkout], …] of confirmed stays of a villa that end after `fromISO`. */
export function bookedRanges(bookings, villaId, fromISO) {
  const list = bookings
    .filter((b) => b.villaId === villaId && isBlocking(b) && b.checkout > fromISO)
    .map((b) => [b.checkin, b.checkout])
    .sort((x, y) => x[0].localeCompare(y[0]));
  const merged = [];
  for (const r of list) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) { if (r[1] > last[1]) last[1] = r[1]; } else merged.push([...r]);
  }
  return merged;
}

/** The first confirmed stay of the villa that clashes with the given dates (ignoring booking `exceptId`). */
export function findClash(bookings, { villaId, checkin, checkout }, exceptId = '') {
  if (!villaId) return null;
  return bookings.find((b) => b.id !== exceptId && b.villaId === villaId && isBlocking(b) && overlaps(b, { checkin, checkout })) || null;
}

/** Today in Indonesia (WIB), as YYYY-MM-DD. */
export const todayWIB = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
