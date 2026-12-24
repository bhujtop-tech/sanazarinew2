import type { Package } from '@/lib/firebase/packages';

// Reads the tour packages while the site is being built, so their names and prices are in the
// page HTML that Google reads. The browser still loads the live list from Firestore afterwards.
const PROJECT = 'studio-8549149181-bd755';
const URL = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/packages?pageSize=100`;

type Value = Record<string, any>;

function decode(v: Value): any {
  if ('mapValue' in v) return fields(v.mapValue.fields || {});
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decode);
  if ('integerValue' in v) return Number(v.integerValue);
  return Object.values(v)[0];
}
const fields = (f: Record<string, Value>) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decode(v)]));

export async function getStaticPackages(): Promise<Package[]> {
  try {
    const res = await fetch(URL, { cache: 'force-cache', signal: AbortSignal.timeout(15000) });
    if (!res.ok) return [];
    const { documents = [] } = (await res.json()) as { documents?: { name: string; fields: Record<string, Value> }[] };
    return documents
      .map((d) => ({ ...fields(d.fields), id: d.name.split('/').pop() }) as unknown as Package)
      .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
  } catch {
    return [];
  }
}
