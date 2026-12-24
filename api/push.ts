// GET: the public key a phone needs to turn on My Trip notifications (empty = not set up).
// POST { action: 'subscribe' | 'unsubscribe', ... }: turn them on or off for one phone.
import { publicKey, subscribe, unsubscribe } from '../src/lib/push/server';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ key: publicKey() });
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!publicKey()) return res.status(503).json({ ok: false });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const code = body.action === 'subscribe' ? await subscribe(body) : body.action === 'unsubscribe' ? await unsubscribe(body) : 400;
    return res.status(code).json({ ok: code === 200 });
  } catch (e) {
    console.error('push', (e as Error).message);
    return res.status(500).json({ ok: false });
  }
}
