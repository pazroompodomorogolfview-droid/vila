// DP transfer proofs. They show the guest's name and bank details, so on Vercel they are stored
// as private blobs: only the admin can open them, through GET /api/payment-proof.
import { unlink } from 'node:fs/promises';
import { join } from 'node:path';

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
