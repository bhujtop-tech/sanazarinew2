// Sends the My Trip notifications that are due. Called every hour by .github/workflows/my-trip-notifications.yml.
// Open to call: a round runs at most once in 10 minutes and nothing is sent twice.
import { publicKey, runAll } from '../src/lib/push/server';

export default async function handler(_req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  if (!publicKey()) return res.status(503).json({ ok: false });
  try {
    return res.status(200).json({ ok: true, ...(await runAll()) });
  } catch (e) {
    console.error('push-run', (e as Error).message);
    return res.status(500).json({ ok: false });
  }
}
