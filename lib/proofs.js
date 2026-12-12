// DP transfer proofs. They show the guest's name and bank details, so on Vercel they are stored
// as private blobs: only the admin can open them, through GET /api/payment-proof.
import { unlink, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { once } from './store.js';

// A proof must be a file our own /api/payment-proof endpoint stored (older ones are public blobs).
export const PROOF = /^(\/uploads\/proofs\/|https:\/\/[a-z0-9]+\.(public|private)\.blob\.vercel-storage\.com\/proofs\/)[\w.-]+\.(jpg|png|webp)$/i;
export const isProof = (url) => PROOF.test(String(url || ''));
export const proofAccess = (url) => (/\.private\.blob\./.test(url) ? 'private' : 'public');

/** Deletes a stored proof. Never throws: a leftover file must not block deleting a booking. */
export async function deleteProof(url) {
  if (!isProof(url)) return;
  try {
    if (url.startsWith('/uploads/')) await unlink(join(process.cwd(), url.slice(1)));
    else if (process.env.BLOB_READ_WRITE_TOKEN) await (await import('@vercel/blob')).del(url);
  } catch (err) { console.error('deleteProof', err); }
}

/** A guest uploads the proof before sending the booking. Proofs no booking points to (the guest
 *  gave up halfway) are personal data with no purpose: delete them once they are a day old.
 *  Runs at most every 6 hours, from the admin's booking list. Never throws. */
const ORPHAN_AGE = 24 * 3600e3;
export async function sweepOrphanProofs(bookings) {
  try {
    if (!(await once('proof-sweep', 6 * 3600))) return 0;
    const used = new Set(bookings.map((b) => b.proofUrl && proofPath(b.proofUrl)).filter(Boolean));
    const cutoff = Date.now() - ORPHAN_AGE;
    let removed = 0;
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const { list, del } = await import('@vercel/blob');
      let cursor;
      do {
        const page = await list({ prefix: 'proofs/', cursor, limit: 1000 });
        const stale = page.blobs.filter((b) => !used.has(b.pathname) && new Date(b.uploadedAt).getTime() < cutoff).map((b) => b.url);
        if (stale.length) { await del(stale); removed += stale.length; }
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
    } else {
      const dir = join(process.cwd(), 'uploads', 'proofs');
      for (const f of await readdir(dir).catch(() => [])) {
        const file = join(dir, f);
        if (!used.has(`proofs/${f}`) && (await stat(file)).mtimeMs < cutoff) { await unlink(file); removed++; }
      }
    }
    if (removed) console.log(`sweepOrphanProofs: removed ${removed} unused proof(s)`);
    return removed;
  } catch (err) { console.error('sweepOrphanProofs', err); return 0; }
}
/** "proofs/<file>" from a stored proof URL (blob or local). */
const proofPath = (url) => (/(proofs\/[\w.-]+)$/.exec(url) || [])[1] || '';
