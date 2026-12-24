import Link from 'next/link';
import React from 'react';

export const headingId = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// **bold** and [text](href)
function inline(text: string, key: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={`${key}-b${i}`} className="font-semibold text-[#1b2a22]">{m[1]}</strong>);
    else {
      const href = m[3];
      const cls = 'font-semibold text-[#0B7A3E] underline decoration-[#0B7A3E]/30 underline-offset-4 hover:decoration-[#0B7A3E]';
      out.push(
        href.startsWith('/') ? (
          <Link key={`${key}-l${i}`} href={href} className={cls}>{m[2]}</Link>
        ) : (
          <a key={`${key}-l${i}`} href={href} className={cls} target="_blank" rel="noopener">{m[2]}</a>
        )
      );
    }
    last = re.lastIndex;
    i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function headings(body: string) {
  return body
    .split('\n')
    .filter((l) => l.startsWith('## '))
    .map((l) => ({ text: l.slice(3).trim(), id: headingId(l.slice(3).trim()) }));
}

export default function Markdown({ body }: { body: string }) {
  const blocks = body.trim().split(/\n\s*\n/);
  return (
    <>
      {blocks.map((raw, bi) => {
        const block = raw.trim();
        const k = `b${bi}`;
        if (block.startsWith('## ')) {
          const t = block.slice(3).trim();
          return <h2 key={k} id={headingId(t)} className="mt-12 scroll-mt-24 text-2xl font-bold tracking-tight text-[#13241b] md:text-[28px]">{t}</h2>;
        }
        if (block.startsWith('### ')) {
          return <h3 key={k} className="mt-8 text-lg font-bold text-[#13241b] md:text-xl">{block.slice(4).trim()}</h3>;
        }
        if (block.startsWith('- ')) {
          return (
            <ul key={k} className="mt-4 space-y-2">
              {block.split('\n').map((l, li) => (
                <li key={li} className="relative pl-6 before:absolute before:left-1 before:top-[0.7em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[#EF7B10]">
                  {inline(l.replace(/^- /, ''), `${k}-${li}`)}
                </li>
              ))}
            </ul>
          );
        }
        if (block.startsWith('> ')) {
          return (
            <aside key={k} className="mt-6 rounded-2xl border border-[#EF7B10]/25 bg-[#FFF6EC] px-5 py-4 text-[#5a3a12]">
              {inline(block.replace(/^> /gm, ''), k)}
            </aside>
          );
        }
        return <p key={k} className="mt-5">{inline(block.replace(/\n/g, ' '), k)}</p>;
      })}
    </>
  );
}
