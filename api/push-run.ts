// Sends the My Trip notifications that are due. Called by the crons in vercel.json,
// once in every hour from about 6 AM to 10 PM IST: the Hobby plan allows each cron one run a day, so there is one per hour.
// .github/workflows/my-trip-notifications.yml is the backup.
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
