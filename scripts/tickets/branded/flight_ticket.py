#!/usr/bin/env python3
"""Sanzari branded flight e-ticket (one A4 page), same look as the approved train boarding pass.
Usage: python3 -I flight_ticket.py <ticket.json> <out.pdf> <logo.png> [helpline]
ticket.json: {pnr, trainNo (flight no), trainName (airline), cls, from:{code,name}, to:{code,name}, dep, arr,
              pax:[{name, gender}], origHtml?: path of the IndiGo mail HTML (added as the pages after)}
(dep/arr = "YYYY-MM-DD HH:MM")"""
import json, os, sys, glob, shutil, subprocess, html, datetime, re, tempfile
import qrcode, qrcode.image.svg

CHROME = os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium') or next(iter(sorted(glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'))), 'google-chrome')
SRC, OUT, LOGO = [os.path.abspath(x) for x in sys.argv[1:4]]
HELP = sys.argv[4] if len(sys.argv) > 4 else '+91 63551 35992'
K = json.load(open(SRC))
NAVY = '#0C1A2E'
ACC, ACCL = '#EF7B10', '#FFF1E4'

PLANE = '<svg viewBox="0 0 24 24" width="40" height="40" fill="currentColor"><path d="M21 15.5v-1.8l-8-5V3.6c0-.9-.7-1.6-1.5-1.6S10 2.7 10 3.6v5.1l-8 5v1.8l8-2.5v5.2l-2 1.5V21l3.5-1 3.5 1v-1.3l-2-1.5V13z"/></svg>'
IC = {'clock': '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
      'id': '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><circle cx="9" cy="11" r="2"/><path d="M6 15.5c.6-1.4 1.7-2 3-2s2.4.6 3 2M14.5 10h3M14.5 13h3"/>',
      'bag': '<rect x="5" y="7" width="14" height="13" rx="2.5"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>',
      'seat': '<path d="M7 4v9a3 3 0 0 0 3 3h7"/><path d="M7 20h11M17 16v4"/>'}
def ic(k, s=15): return f'<svg viewBox="0 0 24 24" width="{s}" height="{s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{IC[k]}</svg>'
def qr(txt):
    s = qrcode.make(txt, image_factory=qrcode.image.svg.SvgPathImage, box_size=10, border=0).to_string(encoding='unicode')
    s = re.sub(r'width="[^"]+" height="[^"]+"', 'width="100%" height="100%"', s, count=1)
    return s.replace('<path ', '<path fill="currentColor" ', 1)
def dt(s): return datetime.datetime.strptime(s, '%Y-%m-%d %H:%M')
def name(s): return ' '.join(w.capitalize() for w in str(s).split())

D0, A0 = dt(K['dep']), dt(K['arr'])
mins = int((A0 - D0).total_seconds() // 60)
dur = f'{mins // 60}h {mins % 60:02d}m'
P = K['pax']; n = len(P)
reach = (D0 - datetime.timedelta(minutes=120)).strftime('%H:%M')
gate = (D0 - datetime.timedelta(minutes=25)).strftime('%H:%M')
day = D0.strftime('%d %b %Y')
QR = qr(f'PNR {K["pnr"]} | {K["trainNo"]} {K["from"]["code"]}-{K["to"]["code"]} | {day} {D0:%H:%M} | {n} Pax')

mini = ''.join(f'''<div class="mp"><div class="ml"><span class="eb">Passenger {i+1:02d}</span><b>{html.escape(name(p["name"]))}</b><small>{"Male" if p.get("gender") == "M" else "Female" if p.get("gender") == "F" else "Adult"}</small></div>
<div class="mr"><span class="eb">Seat</span><b>{html.escape(p.get("seat") or "Web check-in")}</b><small>{"Confirmed" if p.get("seat") else "Check-in pe milegi"}</small></div></div>''' for i, p in enumerate(P))
notes = [('clock', f'<b>{reach} tak</b> airport pahunchein (2 ghante pehle)'),
         ('id', '<b>Original photo ID</b> (Aadhaar / PAN) saath rakhein'),
         ('bag', '<b>15 kg</b> check-in bag + <b>7 kg</b> hand bag per person'),
         ('seat', f'Boarding gate <b>{gate}</b> pe band ho jaata hai')]
nh = ''.join(f'<div class="nl"><i>{ic(k)}</i><span>{t}</span></div>' for k, t in notes)

CSS = '''* { box-sizing: border-box; margin: 0; padding: 0 }
@page { size: 210mm 297mm; margin: 0 }
html, body { width: 794px; height: 1123px; overflow: hidden; -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { font-family: Inter, Arial, sans-serif; color: #0F172A; background: #EDF0F4 }
.pg { width: 794px; height: 1123px; display: flex; flex-direction: column }
.eb { font-size: 9px; letter-spacing: .16em; text-transform: uppercase; font-weight: 700; color: #64748B }
.top { display: flex; justify-content: space-between; align-items: center; padding: 22px 40px 14px }
.top img { height: 50px } .top .tg { text-align: right } .top .tg b { display: block; font-size: 15px; font-weight: 800; margin-top: 2px }
.pass { margin: 0 40px; display: grid; grid-template-columns: 1fr 196px; border-radius: 24px; overflow: hidden; position: relative; box-shadow: 0 16px 36px rgba(12,26,46,.28) }
.mn { background: radial-gradient(130% 120% at 0% 0%, #1E3A62 0%, #0C1A2E 55%); color: #fff; padding: 22px 26px 20px }
.mn .h { display: flex; justify-content: space-between; align-items: center } .mn .h .eb { color: #8FA6C4 }
.mn .h .cl { font-size: 11px; font-weight: 700; background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.18); padding: 4px 10px; border-radius: 99px }
.rt { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 14px; margin: 18px 0 8px }
.rt .s b { display: block; font-size: 52px; font-weight: 800; letter-spacing: -.035em; line-height: .9 } .rt .s span { font-size: 12px; color: #A9BBD3; display: block; margin-top: 6px } .rt .s.r { text-align: right }
.rt .m { color: #F3B061; text-align: center } .rt .m .ln { height: 2px; background: repeating-linear-gradient(90deg, currentColor 0 6px, transparent 6px 12px); opacity: .7; margin-top: 4px }
.rt .m small { display: block; font-size: 10.5px; color: #F3B061; margin-top: 6px; font-weight: 600 }
.tm { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 14px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,.12) }
.tm .eb { color: #8FA6C4; font-size: 8.5px } .tm b { display: block; font-size: 20px; font-weight: 800; margin-top: 2px } .tm span { font-size: 10.5px; color: #A9BBD3 }
.stub { background: #fff; padding: 20px 18px; display: flex; flex-direction: column; align-items: center; text-align: center; position: relative }
.stub:before { content: ""; position: absolute; left: -1px; top: 18px; bottom: 18px; border-left: 2.5px dashed #CBD5E1 }
.stub .eb { color: #94A3B8 } .stub .pn { font-size: 22px; font-weight: 800; letter-spacing: .08em; margin: 2px 0 12px }
.stub .q { width: 112px; height: 112px; color: #0C1A2E }
.stub .cb { margin-top: 12px; background: ''' + ACC + '''; color: #fff; font-size: 15px; font-weight: 800; padding: 6px 12px; border-radius: 10px }
.n1, .n2 { position: absolute; right: 186px; width: 22px; height: 22px; border-radius: 50%; background: #EDF0F4; z-index: 2 } .n1 { top: -11px } .n2 { bottom: -11px }
.body { padding: 16px 40px 0; display: flex; flex-direction: column; gap: 12px; flex: 1 }
.mps { display: grid; grid-template-columns: 1fr 1fr; gap: 10px }
.mp { display: flex; background: #fff; border-radius: 14px; box-shadow: 0 0 0 1px rgba(15,23,42,.06); overflow: hidden }
.mp .ml { flex: 1.7; padding: 9px 14px; border-right: 1.5px dashed #D5DCE5 } .mp .mr { flex: 1; padding: 9px 14px; background: ''' + ACCL + ''' }
.mp b { display: block; font-size: 13.5px; font-weight: 800; margin-top: 2px } .mp small { font-size: 10.5px; color: #64748B } .mp .mr b { color: ''' + ACC + '''; font-size: 14px }
.nb { background: #fff; border-radius: 14px; padding: 12px 16px 8px; box-shadow: 0 0 0 1px rgba(15,23,42,.06) }
.nl { display: flex; gap: 9px; align-items: center; font-size: 12px; line-height: 1.35; color: #334155; padding: 5px 0 }
.nl i { flex: none; width: 28px; height: 28px; border-radius: 8px; display: flex; align-items: center; justify-content: center; background: #EEF2F7; color: ''' + NAVY + ''' }
.sp { flex: 1 }
.ft { display: flex; justify-content: space-between; font-size: 10px; color: #64748B; margin: 0 40px 20px; padding-top: 11px; border-top: 1px solid #D8DEE6 }
'''
body = f'''<div class="top"><img src="file://{LOGO}"><div class="tg"><div class="eb">Flight E-Ticket · Itinerary</div><b>{html.escape(K["trainNo"])} · {day}</b></div></div>
<div class="pass"><span class="n1"></span><span class="n2"></span><div class="mn"><div class="h"><span class="eb">{html.escape(K.get("trainName") or "Flight")} · {html.escape(K["trainNo"])}</span><span class="cl">{html.escape(K.get("cls") or "Economy")}</span></div>
<div class="rt"><div class="s"><b>{K["from"]["code"]}</b><span>{html.escape(K["from"]["name"])}</span></div><div class="m">{PLANE}<div class="ln"></div><small>{dur} · Non-stop</small></div><div class="s r"><b>{K["to"]["code"]}</b><span>{html.escape(K["to"]["name"])}</span></div></div>
<div class="tm"><div><span class="eb">Departure</span><b>{D0:%H:%M}</b><span>{D0:%a, %d %b}</span></div><div><span class="eb">Arrival</span><b>{A0:%H:%M}</b><span>{A0:%a, %d %b}</span></div><div><span class="eb">Flight</span><b>{html.escape(K["trainNo"])}</b><span>{html.escape(K.get("trainName") or "")}</span></div><div><span class="eb">Passengers</span><b>{n}</b><span>Confirmed</span></div></div></div>
<div class="stub"><span class="eb">PNR</span><div class="pn">{K["pnr"]}</div><div class="q">{QR}</div><div class="cb">{K["from"]["code"]} → {K["to"]["code"]}</div></div></div>
<div class="body"><div class="mps">{mini}</div><div class="nb"><div class="eb" style="margin-bottom:4px">Yaad rakhein</div>{nh}</div><div class="sp"></div></div>
<div class="ft"><span>Sanzari Tourism · Since 1990 · Bhuj, Kutch · Helpline: {HELP}</span><span>PNR {K["pnr"]}</span></div>'''
doc = f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="pg">{body}</div></body></html>'
work = tempfile.mkdtemp(prefix='szfl-')
h = os.path.join(work, 'f.html'); open(h, 'w').write(doc)
subprocess.run([CHROME, '--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer', f'--print-to-pdf={OUT}', f'file://{h}'], check=True, capture_output=True)

def original(src, dst):
    """The IndiGo booking mail itself (cleaned: no ads, no broken images), like the IRCTC pages behind a train ticket."""
    from bs4 import BeautifulSoup
    s = BeautifulSoup(open(src, encoding='utf-8', errors='ignore').read(), 'html.parser')
    for t in s.find_all(['img', 'script', 'style', 'link', 'meta']):
        if t.name == 'style': continue
        t.decompose()
    def drop(marker, keep):
        best = None
        for t in s.find_all(['table', 'div', 'td']):
            tx = t.get_text(' ', strip=True)
            if marker in tx and not any(k in tx for k in keep):
                if best is None or len(tx) > len(best.get_text(' ', strip=True)):
                    best = t
        if best: best.decompose()
    drop('Flyer exclusive rates', ['PNR', 'Travel and Baggage', 'Refer Section'])
    drop('Update Contact details', ['PNR', 'Travel and Baggage', 'Personal contact'])
    for a in s.find_all('a'):
        if a.get_text(strip=True) in ('Check-in now', 'Flight Status', 'Book Now', 'View all'): a.decompose()
    drop('Copyright', ['PNR', 'Travel and Baggage', 'Terms'])
    for t in s.find_all(True):
        for k in ('height', 'min-height'):
            if t.has_attr(k): del t[k]
        st = t.get('style', '')
        if st:
            st = re.sub(r'(min-)?height\s*:[^;]+;?', '', st, flags=re.I)
            st = re.sub(r'page-break-[a-z]+\s*:[^;]+;?', '', st, flags=re.I)
            t['style'] = st
    for td in s.find_all(['td', 'a']):
        if not td.get_text(strip=True) and not td.find(['table']) and 'background' in (td.get('style', '') + str(td.get('bgcolor', ''))): td.decompose()
    head = s.new_tag('style')
    head.string = '*{page-break-before:auto!important;page-break-after:auto!important;break-before:auto!important;break-after:auto!important} body{margin:0} @page{size:A4;margin:10mm}'
    (s.head or s).insert(0, head)
    open(dst, 'w').write(str(s))


ORIG = K.get('origHtml') or ''
if ORIG and os.path.exists(ORIG):
    try:
        from pypdf import PdfReader, PdfWriter
        ch = os.path.join(work, 'o.html'); op = os.path.join(work, 'o.pdf')
        original(ORIG, ch)
        subprocess.run([CHROME, '--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer', f'--print-to-pdf={op}', f'file://{ch}'], check=True, capture_output=True)
        w = PdfWriter()
        for f in (OUT, op):
            for pg in PdfReader(f).pages: w.add_page(pg)
        with open(OUT, 'wb') as fh: w.write(fh)
    except Exception as e:
        print('original mail page skipped:', e, file=sys.stderr)
print(OUT)
