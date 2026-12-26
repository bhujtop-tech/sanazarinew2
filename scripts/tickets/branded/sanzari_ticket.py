# Copied from the sanzari-train-ticket skill (approved design). Used by scripts/tickets/ingest.mjs --pdf.
#!/usr/bin/env python3
"""Sanzari Tourism train ticket cover maker.
Usage: python3 -I sanzari_ticket.py <tickets_dir> <out_dir> <logo.png> [helpline]
Makes, for every IRCTC e-ticket PDF: page 1 = Sanzari boarding-pass cover, then the original ticket pages.
Also writes Sanzari_All_Tickets_<date>.pdf (all files in one, for printing)."""
import re, json, glob, subprocess, html, datetime, os, sys, shutil
from PIL import Image
from pypdf import PdfReader, PdfWriter
import qrcode, qrcode.image.svg
CHROME = os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium') or next(iter(sorted(glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'))), 'google-chrome')
TICKETS, OUTDIR, LOGO = [os.path.abspath(x) for x in sys.argv[1:4]]
HELP = sys.argv[4] if len(sys.argv) > 4 else '__________'
WORK = os.path.join(OUTDIR, '_work'); os.makedirs(WORK, exist_ok=True); os.chdir(WORK)
shutil.copy(LOGO, 'logo.png')
NAVY = '#0C1A2E'
LOCO = '<svg viewBox="0 0 120 40" width="96" height="32"><path d="M8 30V12a6 6 0 0 1 6-6h62c14 0 26 8 32 20l2 4z" fill="currentColor"/><rect x="16" y="11" width="12" height="9" rx="2" fill="#0C1A2E" opacity=".55"/><rect x="33" y="11" width="12" height="9" rx="2" fill="#0C1A2E" opacity=".55"/><rect x="50" y="11" width="12" height="9" rx="2" fill="#0C1A2E" opacity=".55"/><path d="M78 11h8c6 0 11 4 14 9H78z" fill="#0C1A2E" opacity=".55"/><rect x="8" y="23" width="104" height="2.4" fill="#D9A23A"/><circle cx="24" cy="33" r="4" fill="currentColor"/><circle cx="40" cy="33" r="4" fill="currentColor"/><circle cx="80" cy="33" r="4" fill="currentColor"/><circle cx="96" cy="33" r="4" fill="currentColor"/></svg>'
IC = {'train': '<rect x="5" y="3" width="14" height="14" rx="3.5"/><path d="M5 10.5h14"/><circle cx="9" cy="13.6" r=".8" fill="currentColor"/><circle cx="15" cy="13.6" r=".8" fill="currentColor"/><path d="M8.5 21l2-4M15.5 21l-2-4"/>', 'clock': '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 'id': '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><circle cx="9" cy="11" r="2"/><path d="M6 15.5c.6-1.4 1.7-2 3-2s2.4.6 3 2M14.5 10h3M14.5 13h3"/>', 'kid': '<circle cx="12" cy="7" r="2.6"/><path d="M7 20v-3.5a5 5 0 0 1 10 0V20"/>', 'pf': '<path d="M4 18h16"/><rect x="6" y="5" width="12" height="10" rx="2.5"/><path d="M9 15l-2 3M15 15l2 3M6 10h12"/>'}
def ic(k, s=18): return f'<svg viewBox="0 0 24 24" width="{s}" height="{s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{IC[k]}</svg>'
def qr(txt):
    s = qrcode.make(txt, image_factory=qrcode.image.svg.SvgPathImage, box_size=10, border=0).to_string(encoding='unicode')
    s = re.sub(r'width="[^"]+" height="[^"]+"', 'width="100%" height="100%"', s, count=1)
    return s.replace('<path ', '<path fill="currentColor" ', 1)
BASE = '<!doctype html><html><head><meta charset="utf-8"><style>\n* { box-sizing: border-box; margin: 0; padding: 0 }\nhtml, body { width: 794px; height: 1123px; overflow: hidden }\nbody { font-family: Inter, Arial, sans-serif; color: #0F172A; font-feature-settings: "tnum" 1, "cv11" 1 }\n.pg { width: 794px; height: 1123px; position: relative; overflow: hidden; display: flex; flex-direction: column; background: #EDF0F4 }\n.pg > * { flex-shrink: 0 }\n.eb { font-size: 9px; letter-spacing: .16em; text-transform: uppercase; font-weight: 700; color: #64748B }\n.prev { background: #fff; border-radius: 14px; padding: 10px; box-shadow: 0 6px 18px rgba(15,23,42,.08), 0 0 0 1px rgba(15,23,42,.05) }\n.prev img { display: block; width: 100%; height: 150px; object-fit: cover; object-position: top; border-radius: 6px; border: 1px solid #EEF0F3 }\n.prev .pl { display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; font-weight: 700; color: #334155; margin: 1px 2px 8px }\n.prev .pl span { font-size: 9px; color: #059669; background: #E7F6F0; padding: 3px 8px; border-radius: 99px }\n.nl { display: flex; gap: 9px; align-items: center; font-size: 11.2px; line-height: 1.35; color: #334155; padding: 4px 0 }\n.nl i { flex: none; width: 26px; height: 26px; border-radius: 8px; display: flex; align-items: center; justify-content: center }\n.track { height: 12px; position: relative } .track:before, .track:after { content: ""; position: absolute; left: 0; right: 0; height: 2px; background: currentColor; opacity: .55 } .track:before { top: 2px } .track:after { bottom: 2px }\n.track i { position: absolute; inset: 0; background: repeating-linear-gradient(90deg, currentColor 0 2.5px, transparent 2.5px 10px); opacity: .35 }\n.top { display: flex; justify-content: space-between; align-items: center; padding: 22px 40px 14px }\n.top img { height: 50px } .top .tg { text-align: right } .top .tg b { display: block; font-size: 15px; font-weight: 800; margin-top: 2px }\n.ft { display: flex; justify-content: space-between; font-size: 10px; color: #64748B; margin: 0 40px 20px; padding-top: 11px; border-top: 1px solid #D8DEE6 }\n@@CSS@@\n</style></head><body><div class="pg">@@BODY@@</div></body></html>'
CSS = '.cm { background: #fff; border-radius: 18px; padding: 11px 14px; box-shadow: 0 6px 18px rgba(15,23,42,.06), 0 0 0 1px rgba(15,23,42,.05) }\n.cmh { display: flex; justify-content: space-between; align-items: center; margin-bottom: 7px } .cmh b { font-size: 13px; font-weight: 800 } .cmh span { font-size: 10.5px; color: #64748B; display: flex; align-items: center; gap: 6px } .cmh i { width: 12px; height: 12px; border-radius: 3px; background: #059669 }\n.coach { display: flex; align-items: stretch; gap: 6px; border: 2px solid #CBD5E1; border-radius: 14px; padding: 8px; background: #F8FAFC }\n.coach .end { writing-mode: vertical-rl; transform: rotate(180deg); font-size: 8.5px; letter-spacing: .1em; text-transform: uppercase; color: #94A3B8; text-align: center } .coach .end.r { transform: none }\n.bay { flex: 1; display: flex; flex-direction: column; gap: 3px; padding: 5px; border-radius: 10px } .bay.hl { background: #E7F6F0; box-shadow: inset 0 0 0 1.5px #059669 }\n.bay .r { display: flex; gap: 3px } .bay .ai { height: 3px }\n.bc { flex: 1; height: 23px; border-radius: 5px; background: #fff; border: 1px solid #E2E8F0; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1 }\n.bc b { font-size: 10px; color: #475569 } .bc small { font-size: 6.5px; color: #94A3B8; margin-top: 1px; font-weight: 600 }\n.bc.on { background: #059669; border-color: #059669 } .bc.on b, .bc.on small { color: #fff }\n.pass { margin: 0 40px; display: grid; grid-template-columns: 1fr 196px; border-radius: 24px; overflow: hidden; position: relative; box-shadow: 0 16px 36px rgba(12,26,46,.28) }\n.mn { background: radial-gradient(130% 120% at 0% 0%, #1E3A62 0%, #0C1A2E 55%); color: #fff; padding: 22px 26px 20px; position: relative }\n.mn .h { display: flex; justify-content: space-between; align-items: center } .mn .h .eb { color: #8FA6C4 } .mn .h .cl { font-size: 11px; font-weight: 700; background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.18); padding: 4px 10px; border-radius: 99px }\n.rt { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 14px; margin: 16px 0 6px }\n.rt .s b { display: block; font-size: 50px; font-weight: 800; letter-spacing: -.035em; line-height: .9 } .rt .s span { font-size: 12px; color: #A9BBD3; display: block; margin-top: 6px } .rt .s.r { text-align: right }\n.rt .m { color: #D9A23A; text-align: center } .rt .m .loco { color: #F3D27A; margin-bottom: -2px } .rt .m small { display: block; font-size: 10.5px; color: #E9C46A; margin-top: 5px; font-weight: 600 }\n.tm { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 14px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,.12) }\n.tm .eb { color: #8FA6C4; font-size: 8.5px } .tm b { display: block; font-size: 20px; font-weight: 800; margin-top: 2px } .tm span { font-size: 10.5px; color: #A9BBD3 }\n.stub { background: #fff; padding: 20px 18px; display: flex; flex-direction: column; align-items: center; text-align: center; position: relative }\n.stub:before { content: ""; position: absolute; left: -1px; top: 18px; bottom: 18px; border-left: 2.5px dashed #CBD5E1 }\n.stub .eb { color: #94A3B8 } .stub .pn { font-size: 19px; font-weight: 800; letter-spacing: .04em; margin: 2px 0 12px }\n.stub .q { width: 108px; height: 108px; color: #0C1A2E }\n.stub .cb { margin-top: 12px; display: flex; gap: 8px; align-items: center } .stub .cb b { background: #059669; color: #fff; font-size: 20px; font-weight: 800; padding: 5px 12px; border-radius: 10px } .stub .cb span { font-size: 11px; color: #64748B; text-align: left; line-height: 1.3 }\n.n1, .n2 { position: absolute; right: 186px; width: 22px; height: 22px; border-radius: 50%; background: #EDF0F4; z-index: 2 } .n1 { top: -11px } .n2 { bottom: -11px }\n.body { padding: 14px 40px 0; display: flex; flex-direction: column; gap: 12px; flex: 1 }\n.mps { display: grid; grid-template-columns: 1fr 1fr; gap: 10px }\n.mp { display: flex; background: #fff; border-radius: 14px; box-shadow: 0 0 0 1px rgba(15,23,42,.06); overflow: hidden; position: relative }\n.mp:before, .mp:after { content: ""; position: absolute; left: 63%; width: 14px; height: 14px; border-radius: 50%; background: #EDF0F4; transform: translateX(-50%) } .mp:before { top: -7px } .mp:after { bottom: -7px }\n.mp .ml { flex: 1.7; padding: 8px 14px; border-right: 1.5px dashed #D5DCE5 } .mp .mr { flex: 1; padding: 8px 14px; background: #E7F6F0 }\n.mp b { display: block; font-size: 13.5px; font-weight: 800; margin-top: 2px } .mp small { font-size: 10.5px; color: #64748B } .mp .mr b { color: #059669; font-size: 16px }\n.mp.ns .mr { background: #FEF2F2 } .mp.ns .mr b { color: #DC2626 }\n.row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start }\n.nb { background: #fff; border-radius: 14px; padding: 12px 16px 8px; box-shadow: 0 0 0 1px rgba(15,23,42,.06) }\n.sp { flex: 1 }\n.track.t { color: #94A3B8; margin: 0 40px 12px }\n\n@page { size: 210mm 297mm; margin: 0 }\nhtml, body, .pg { -webkit-print-color-adjust: exact; print-color-adjust: exact }\n.next { margin: 0 40px 12px; display: flex; align-items: center; gap: 16px; background: #fff; border: 2px dashed #B9C4D3; border-radius: 18px; padding: 14px 18px }\n.next .ni { width: 54px; height: 54px; flex: none; border-radius: 14px; background: #0C1A2E; color: #F3D27A; display: flex; align-items: center; justify-content: center }\n.next .tx { flex: 1 } .next .tx b { display: block; font-size: 16px; font-weight: 800; letter-spacing: -.01em } .next .tx span { font-size: 11.5px; color: #475569 }\n.next .na { display: flex; align-items: center; gap: 8px; background: #0C1A2E; color: #fff; border-radius: 99px; padding: 10px 16px 10px 18px; font-size: 13px; font-weight: 800; white-space: nowrap }\n.next .na i { width: 24px; height: 24px; border-radius: 50%; background: #F3D27A; color: #0C1A2E; display: flex; align-items: center; justify-content: center; font-style: normal }\n.bdg { display: inline-block; margin-left: 6px; font-size: 9.5px; font-weight: 800; color: #92400E; background: #FEF3C7; padding: 2px 7px; border-radius: 99px; letter-spacing: .02em; vertical-align: 2px }\n.coach .end { display: none }\n\n.mp .ml, .mp .mr { padding-top: 6px !important; padding-bottom: 6px !important } .mps { gap: 8px !important }\n.body { gap: 10px !important; padding-top: 12px !important }\n.prev img { height: 112px !important } .nl { padding: 3px 0 !important } .nb { padding: 10px 14px 6px !important } .prev { padding: 8px !important }\n.top { padding: 18px 40px 11px !important } .top img { height: 46px !important }\n.next { padding: 10px 16px !important; margin-bottom: 10px !important } .next .ni { width: 44px !important; height: 44px !important; border-radius: 12px !important }\n.tm { margin-top: 10px !important; padding-top: 11px !important } .rt { margin: 12px 0 4px !important }\n.cm { padding: 10px 14px !important } .bc { height: 22px !important }\n.track.t { margin-bottom: 9px !important } .ft { margin-bottom: 16px !important }\n'
COL = {'M1': ('#2563EB', '#EAF1FE'), 'M2': ('#059669', '#E7F6F0'), 'M3': ('#0891B2', '#E6F6FA'), 'M4': ('#DB2777', '#FCE7F3'),
       'B1': ('#2563EB', '#EAF1FE'), 'B2': ('#059669', '#E7F6F0'), 'B3': ('#0891B2', '#E6F6FA'), 'A1': ('#0F766E', '#E6F4F2'),
       'S1': ('#EA580C', '#FFF0E6'), 'S2': ('#CA8A04', '#FDF6DC'), 'S3': ('#DC2626', '#FDECEC'), 'S4': ('#0891B2', '#E6F6FA'),
       'S5': ('#7C3AED', '#F2ECFE'), 'S6': ('#DB2777', '#FCE7F3'), 'S7': ('#4F46E5', '#EEF0FE'), 'S8': ('#65A30D', '#F0F7E4')}
BERTH = {'LB': 'Lower', 'MB': 'Middle', 'UB': 'Upper', 'SL': 'Side Lower', 'SU': 'Side Upper'}
PAGEIC = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>'
DOWN = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>'

def st(s):
    m = re.match(r'(.+?)\s*\((\w+)\)', s.strip()); name = m.group(1).title().replace(' Jn', ' Jn')
    if 'JODHPUR' in name.upper(): name = m.group(2)  # Sanzari rule: never show this city name
    return name, m.group(2)
SB = ['SU', 'LB', 'MB', 'UB', 'LB', 'MB', 'UB', 'SL']  # seat % 8 -> berth (sleeper / 3AC / 3E coaches)
def override(f, pax):
    """Status after booking (RAC / waiting -> confirmed), from <ticket>.pdf.status.json:
    {"updated": "14 Dec", "pax": [{name, age, status, coach, seat}]}. The IRCTC pages behind stay as booked."""
    if not os.path.exists(f + '.status.json'): return ''
    J = json.load(open(f + '.status.json'))
    for p in pax:
        q = next((q for q in J.get('pax', []) if q.get('name', '').strip().lower() == p['name'].lower() and int(q.get('age') or 0) in (p['age'], 0)), None)
        if not q: continue
        stt = str(q.get('status') or '').upper().strip(); c = str(q.get('coach') or '').upper().strip(); n = str(q.get('seat') or '').strip()
        if c and n.isdigit():
            p.update(coach=c, seat=int(n), st='CNF' if stt in ('', 'CNF') else stt, berth=SB[int(n) % 8] if c[:1] in ('S', 'B', 'M') else None)
        elif stt and stt != p['st']:
            p.update(st=stt)
    return J.get('updated', '')
def parse(f):
    t = subprocess.run(['pdftotext', '-layout', f, '-'], capture_output=True, text=True).stdout
    pnr = re.search(r'^\s*(\d{10})\s+\d{5}\s*/', t, re.M).group(1)
    tr = re.search(r'^\s*\d{10}\s+(\d{5})\s*/\s*(.+?)\s{2,}(.+?)\s*$', t, re.M)
    row = re.search(r'Booked From.*\n\s*(.+?)\s{2,}(.+?)\s{2,}(.+?)\s*$', t, re.M)
    dep = re.search(r'Departure\*\s*(\d\d:\d\d)\s+(\d\d-\w{3}-\d{4})', t); arr = re.search(r'Arrival\*\s*(\d\d:\d\d)\s+(\d\d-\w{3}-\d{4})', t)
    km = re.search(r'(\d+)\s*KM', t).group(1)
    pax = []
    for m in re.finditer(r'^\s*(\d+)\.\s+(.+?)\s{2,}(\d+)\s+(MALE|FEMALE|TRANSGENDER)\s+(.+?)\s{2,}(.+?)\s*$', t, re.M):
        cur = m.group(6).strip()
        stt = 'NOSEAT'
        if cur.startswith('CNF') and cur.count('/') >= 3:
            _, c, s, bt = [x.strip() for x in cur.split('/')[:4]]; seat, berth, coach, stt = int(s), bt, c, 'CNF'
        else:
            seat = berth = coach = None
            m2 = re.match(r'(RAC|RLWL|PQWL|WL|GNWL|RSWL)\s*/\s*(\d+)', cur)
            if m2: stt = f'{m2.group(1)} {m2.group(2)}'
        pax.append(dict(name=m.group(2).strip().title(), age=int(m.group(3)), g=m.group(4)[0], seat=seat, berth=berth, coach=coach, st=stt))
    upd = override(f, pax)
    coach = next((p['coach'] for p in pax if p['coach']), None) or ('RAC' if any(p['st'].startswith('RAC') for p in pax) else 'WL')
    cls = tr.group(3); clsc = re.search(r'\((\w+)\)', cls).group(1); clsn = re.sub(r'\s*\(.*', '', cls).title().replace('Ac ', 'AC ')
    tn = tr.group(2).strip().split(); tname = f'{tn[0]} – {tn[1]} Express' if len(tn) >= 3 else tr.group(2).title()
    fn, fc = st(row.group(2)); tnm, tc = st(row.group(3))
    na = not (dep and arr)  # far-off journeys: "Departure* N.A" (timetable not out yet) -> use the ERS Start Date, times shown as N.A
    if na:
        D0 = A0 = datetime.datetime.strptime(re.search(r'Start Date\s+(\d\d-\w{3}-\d{4})', t).group(1), '%d-%b-%Y'); dur = 'Time N.A'
    else:
        D0 = datetime.datetime.strptime(dep.group(2) + ' ' + dep.group(1), '%d-%b-%Y %H:%M'); A0 = datetime.datetime.strptime(arr.group(2) + ' ' + arr.group(1), '%d-%b-%Y %H:%M')
        mins = int((A0 - D0).total_seconds() // 60); dur = f'{mins // 60}h {mins % 60:02d}m'
    return dict(f=f, pnr=pnr, tno=tr.group(1), tname=tname, cls=clsn, clsc=clsc, coach=coach, fn=fn, fc=fc, tn=tnm, tc=tc, D0=D0, A0=A0,
                dur=dur, km=f'{km} km', pax=pax, ju=False, upd=upd, na=na)

def coachmap(K, A):
    mine = {p['seat'] for p in K['pax'] if p['seat']}
    if not mine: return ''
    bays = sorted({(s - 1) // 8 + 1 for s in mine}); lo, hi = bays[0], bays[-1]
    maxb = 9 if K['clsc'] == 'SL' else 11
    while hi - lo < 2:
        if lo > 1: lo -= 1
        if hi - lo < 2 and hi < maxb: hi += 1
        if lo == 1 and hi == maxb: break
    def cell(n, lab): return f'<div class="bc{" on" if n in mine else ""}"><b>{n}</b><small>{lab}</small></div>'
    out = ''
    for bnum in range(lo, hi + 1):
        s0 = (bnum - 1) * 8
        out += f'<div class="bay{" hl" if bnum in bays else ""}"><div class="r">{cell(s0+1,"LB")}{cell(s0+2,"MB")}{cell(s0+3,"UB")}</div><div class="r">{cell(s0+4,"LB")}{cell(s0+5,"MB")}{cell(s0+6,"UB")}</div><div class="ai"></div><div class="r sd">{cell(s0+7,"SL")}{cell(s0+8,"SU")}</div></div>'
    return f'<div class="cm"><div class="cmh"><b>Coach {K["coach"]} · Seat map</b><span><i></i>Aapki seats</span></div><div class="coach">{out}</div></div>'

def build(K):
    A, T = COL.get(K['coach'], ('#0F766E', '#E6F4F2')); P = K['pax']; n = len(P)
    seats = [p['seat'] for p in P if p['seat']]; kids = [p for p in P if p['st'] == 'NOSEAT']; wait = [p for p in P if p['st'] not in ('CNF', 'NOSEAT')]
    rng = (f'{min(seats)} – {max(seats)}' if len(seats) > 1 else str(seats[0])) if seats else 'After chart'
    sub = (f'{len(seats)} berths' if seats else '') + (f' · {len(wait)} {wait[0]["st"].split()[0]}' if wait else '')
    sub = sub.strip(' ·')
    sub = sub + (f' · {len(kids)} child' if len(kids) == 1 else f' · {len(kids)} children' if kids else '')
    dd = K['D0'].strftime('%a, %d %b'); ad = '' if K.get('na') else K['A0'].strftime('%a, %d %b'); day = K['D0'].strftime('%d %b %Y')
    reach = 'N.A' if K.get('na') else (K['D0'] - datetime.timedelta(minutes=45)).strftime('%H:%M')
    dt = 'N.A' if K.get('na') else f'{K["D0"]:%H:%M}'; at = 'N.A' if K.get('na') else f'{K["A0"]:%H:%M}'
    QR = qr(f'PNR {K["pnr"]} | Train {K["tno"]} {K["fc"]}-{K["tc"]} | {day} {dt} | Coach {K["coach"]} | {n} Pax')
    mini = ''.join(f'''<div class="mp{" ns" if not p["seat"] else ""}"><div class="ml"><span class="eb">Passenger {i+1:02d}</span><b>{html.escape(p["name"])}</b><small>{p["age"]} yrs · {"Male" if p["g"]=="M" else "Female"}</small></div>
<div class="mr"><span class="eb">{"Coach · Berth" if p["seat"] else "Berth"}</span><b>{(K["coach"] + " · " + str(p["seat"])) if p["seat"] else (p["st"] if p["st"] != "NOSEAT" else "No seat")}</b><small>{BERTH.get(p["berth"], "Child · with family" if p["st"] == "NOSEAT" else "Confirmed" if p["seat"] else "Chart ke baad milega")}</small></div></div>''' for i, p in enumerate(P))
    notes = [('clock', '<b>Train time</b> abhi IRCTC par N.A hai, baad mein update hoga' if K.get('na') else f'<b>{reach} tak</b> {K["fn"] + " station" if K["ju"] else "station"} pahunchein'), ('id', '<b>Original photo ID</b> saath rakhein')]
    if kids: notes.append(('kid', '<b>' + ', '.join(f'{html.escape(p["name"])} ({p["age"]})' for p in kids) + '</b>: berth nahi, family ke saath'))
    elif wait: notes.append(('kid', f'<b>{wait[0]["st"].split()[0]}</b> ticket hai, chart ke baad berth check karein'))
    else: notes.append(('kid', f'Coach <b>{K["coach"]}</b> mein berth <b>{rng}</b>'))
    notes.append(('pf', f'Boarding <b>{K["fn"]} ({K["fc"]})</b> se hai' if K['ju'] else 'Platform <b>NTES / display board</b> par'))
    nh = ''.join(f'<div class="nl"><i style="background:#EEF2F7;color:{NAVY}">{ic(k, 15)}</i><span>{t}</span></div>' for k, t in notes)
    prev = f'<div class="prev"><div class="pl">Original IRCTC E-Ticket <span>Page 2</span></div><img src="prev_{K["pnr"]}.png"></div>'
    top = f'<div class="top"><img src="logo.png"><div class="tg"><div class="eb">{("Status updated · " + K["upd"]) if K.get("upd") else "Rail E-Ticket · Boarding Pass"}</div><b>Train {K["tno"]} · {day}</b></div></div>'
    body = top + f'''<div class="pass"><span class="n1"></span><span class="n2"></span><div class="mn"><div class="h"><span class="eb">Train {K["tno"]} · {K["tname"]}</span><span class="cl">{K["cls"]} · {K["clsc"]}</span></div>
<div class="rt"><div class="s"><b>{K["fc"]}</b><span>{K["fn"]}</span></div><div class="m"><div class="loco">{LOCO}</div><div class="track"><i></i></div><small>{K["dur"]} · {K["km"]}</small></div><div class="s r"><b>{K["tc"]}</b><span>{K["tn"]}</span></div></div>
<div class="tm"><div><span class="eb">Departure{'<span class="bdg">From ' + K["fc"] + '</span>' if K["ju"] else ''}</span><b>{dt}</b><span>{dd}</span></div><div><span class="eb">Arrival</span><b>{at}</b><span>{ad}</span></div><div><span class="eb">Coach</span><b>{K["coach"]}</b><span>{K["cls"]}</span></div><div><span class="eb">Passengers</span><b>{n}</b><span>{sub}</span></div></div></div>
<div class="stub"><span class="eb">PNR</span><div class="pn">{K["pnr"]}</div><div class="q">{QR}</div><div class="cb"><b>{K["coach"]}</b><span>Berths<br><strong>{rng}</strong></span></div></div></div>
<div class="body"><div class="mps">{mini}</div>{coachmap(K, A)}<div class="row2"><div class="nb"><div class="eb" style="margin-bottom:4px">Yaad rakhein</div>{nh}</div>{prev}</div><div class="sp"></div></div>
<div class="next"><div class="ni">{PAGEIC}</div><div class="tx"><b>Original IRCTC E-Ticket agle page par hai</b><span>{"Usme booking ke time ka status hai; nayi seat upar wali hai. " if K.get("upd") else ""}Station par TT ko Page 2 wala ticket aur photo ID dikhayein.</span></div><div class="na">Page 2 <i>{DOWN}</i></div></div>
<div class="track t"><i></i></div><div class="ft"><span>Sanzari Tourism · Since 1990 · Bhuj, Kutch · Helpline: {HELP}</span><span>Page 1</span></div>'''
    doc = BASE.replace('@@CSS@@', CSS).replace('@@BODY@@', body)
    doc = doc.replace('#059669', A).replace('#E7F6F0', T)
    return doc

tks = sorted((parse(f) for f in glob.glob(os.path.join(TICKETS, '*.pdf'))), key=lambda k: (k['coach'], min([p['seat'] for p in k['pax'] if p['seat']] or [999])))
from collections import Counter
MAIN = Counter(k['fc'] for k in tks).most_common(1)[0][0]
for k in tks: k['ju'] = k['fc'] != MAIN  # boards at a different station than most of the group
res = []
for K in tks:
    subprocess.run(['pdftoppm', '-r', '110', '-f', '1', '-l', '1', '-png', '-singlefile', K['f'], f'tkp_{K["pnr"]}'], check=True)
    Image.open(f'tkp_{K["pnr"]}.png').crop((60, 55, 850, 525)).save(f'prev_{K["pnr"]}.png')
    h = f'c_{K["pnr"]}.html'; open(h, 'w').write(build(K))
    subprocess.run([CHROME, '--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer', f'--print-to-pdf={WORK}/cov_{K["pnr"]}.pdf', f'file://{WORK}/{h}'], check=True, capture_output=True)
    lead = re.sub(r'[^A-Za-z]+', '_', K['pax'][0]['name']).strip('_')
    out = f'{OUTDIR}/Sanzari_Ticket_{K["coach"]}_{K["pnr"]}_{lead}.pdf'
    w = PdfWriter(); cov = PdfReader(f'cov_{K["pnr"]}.pdf'); orig = PdfReader(K['f'])
    assert len(cov.pages) == 1, (K['pnr'], len(cov.pages))
    w.add_page(cov.pages[0])
    for pg in orig.pages: w.add_page(pg)
    w.add_metadata({'/Title': f'Sanzari Tourism – Train {K["tno"]} – PNR {K["pnr"]}'}); w.write(out)
    res.append((out, K['coach'], len(K['pax']), K['fc'], len(orig.pages)))
for r in res: print(r)
print(sum(r[2] for r in res), 'pax')

w = PdfWriter(); day = tks[0]['D0'].strftime('%d-%b-%Y')
for r in sorted(res, key=lambda r: r[0]):
    for p in PdfReader(r[0]).pages: w.add_page(p)
w.write(f'{OUTDIR}/Sanzari_All_Tickets_{day}.pdf')
