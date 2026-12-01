"""Merge GSRTC official online-booking results + public GSRTC timetable pages into public/bus/kutch.json."""
import json, re, html, sys, datetime
import os
B = os.environ.get('BUS_WORK', '/tmp/claude-0/bus/')
PLACES = [  # display, gsrtc name, gujarati, depot phone
 ("Bhuj","BHUJ","ભુજ","02832-220002"),
 ("Mandvi","MANDVI (BHUJ)","માંડવી","02834-223004"),
 ("Mundra","MUNDRA","મુન્દ્રા","02838-222125"),
 ("Gandhidham","GANDHIDHAM","ગાંધીધામ","02836-220198"),
 ("Adipur","ADIPUR","આદિપુર","02836-260092"),
 ("Anjar","ANJAR","અંજાર","02836-242692"),
 ("Bhachau","BHACHAU","ભચાઉ","02837-224049"),
 ("Rapar","RAPAR","રાપર","02830-220002"),
 ("Nakhatrana","NAKHATRANA","નખત્રાણા","02835-222129"),
 ("Naliya","NALIYA","નલિયા","02831-222119"),
 ("Mata no Madh","MATA NA MADH","માતાનો મઢ",""),
 ("Narayan Sarovar","NARAYAN SAROVAR","નારાયણ સરોવર",""),
 ("Koteshwar","KOTESWAR","કોટેશ્વર",""),
 ("Dayapar","DAYAPAR","દયાપર",""),
 ("Khavda","KHAVADA","ખાવડા",""),
 ("Dhordo","DHORDO","ધોરડો",""),
 ("Gadhsisa","","ગઢશીશા",""),
 ("Dudhai","","દુધઈ",""),
 ("Ahmedabad","AHMEDABAD GITA MANDIR BUS PORT","અમદાવાદ","079-25463409"),
 ("Rajkot","RAJKOT BUSPORT","રાજકોટ",""),
 ("Jamnagar","JAMNAGAR","જામનગર",""),
 ("Morbi","MORBI NEW","મોરબી",""),
]
G2D = {g: d for d, g, _, _ in PLACES if g}
CODES = {'bhj':'Bhuj','bhuj':'Bhuj','gddm':'Gandhidham','nkt':'Nakhatrana','mtmd':'Mata no Madh','anj':'Anjar','mdv':'Mandvi','mdr':'Mundra',
 'bhc':'Bhachau','abd':'Ahmedabad','rjt':'Rajkot','mrv':'Morbi','dsa':'Deesa','rdn':'Radhanpur','mly':'Maliya','dhg':'Dhrangadhra',
 'srn':'Surendranagar','nly':'Naliya','rpr':'Rapar','jmn':'Jamnagar','plk':'Palanpur','pln':'Palanpur','msn':'Mehsana','hmt':'Himatnagar',
 'adpr':'Adipur','nsrv':'Narayan Sarovar','dyp':'Dayapar','dypr':'Dayapar','vrm':'Viramgam','smp':'Samakhiyali','smkh':'Samakhiyali',
 'ltd':'Limdi','lmd':'Limbdi','bgd':'Bagodara','ndd':'Nadiad','brd':'Vadodara','krd':'Kodinar','jgd':'Junagadh','tnk':'Tankara','hlvd':'Halvad','hlv':'Halvad',
 'gnr':'Gandhinagar','ptn':'Patan','skr':'Sankheswar','ktsw':'Koteshwar','khvd':'Khavda','khvda':'Khavda'}

def title(s):
    s = s.strip().lower()
    s = re.sub(r'\s*\(bhuj\)', '', s)
    s = re.sub(r'\s*bus ?port', '', s)
    s = s.replace('gita mandir', '').replace('central bus station', '')
    return ' '.join(w.capitalize() for w in s.split())

def via_text(v):
    parts = [x.strip() for x in re.split(r'[,]', v) if x.strip()]
    if len(parts) <= 1 and ' ' in v.strip():
        return ' '.join(CODES.get(w.lower(), w.capitalize()) for w in v.split())
    out = []
    for x in parts:
        k = x.lower()
        if k in CODES: out.append(CODES[k])
        elif len(k) > 4 and k.isalpha(): out.append(x.capitalize())
    seen = []
    for o in out:
        if o not in seen: seen.append(o)
    return ', '.join(seen)

def norm_type(t):
    t = t.strip().lower()
    if 'sleeper' in t: return 'Sleeper'
    if 'gurjar' in t: return 'Gurjar Nagari'
    if 'lux' in t: return 'Luxury'
    if 'volvo' in t or 'ac' == t or 'a/c' in t: return 'AC'
    if 'express' in t: return 'Express'
    if 'mini' in t: return 'Mini Bus'
    if 'local' in t or 'ordinary' in t: return 'Local'
    if 'electric' in t or 'e-bus' in t: return 'E-Bus'
    return t.title() or 'ST bus'

def hm(s):
    s = s.strip()
    m = re.match(r'(\d{1,2}):(\d{2})\s*([AP]M)?', s, re.I)
    h, mi = int(m.group(1)), int(m.group(2))
    if m.group(3):
        ap = m.group(3).upper()
        if ap == 'PM' and h != 12: h += 12
        if ap == 'AM' and h == 12: h = 0
    return h * 60 + mi

def dur(s):
    s = s.strip()
    m = re.match(r'^(\d+):(\d+)$', s)
    if m: return int(m.group(1)) * 60 + int(m.group(2))
    h = re.search(r'(\d+)\s*h', s); mm = re.search(r'(\d+)\s*min', s)
    return (int(h.group(1)) * 60 if h else 0) + (int(mm.group(1)) if mm else 0)

routes = {}
def add(a, b, trip):
    routes.setdefault(a + '>' + b, []).append(trip)

# 1) official GSRTC booking search
oprs = json.load(open(B + 'pw/oprs.json'))
for key, v in oprs.items():
    fa, fb = key.split('|')
    a, b = G2D[fa], G2D[fb]
    for t in v['trips']:
        name = title(t['origin']) + ' → ' + title(t['dest'])
        add(a, b, dict(dep=hm(t['dep']), type=norm_type(t['cls']), name=name, via=via_text(t['via']), dur=dur(t['dur']), fare=t['fare'] or 0, book=1, src='gsrtc'))

# 2) GSRTC timetable pages (all buses incl. local/non-reserved)
def detail_page(path):
    t = open(path).read()
    out = []
    cur = None
    for m in re.finditer(r'<h2[^>]*>(.*?)</h2>|<tr><td class="tt-time">(.*?)</td><td>(.*?)</td><td>(.*?)(?:<span class="tt-dur">(.*?)</span>)?</td></tr>', t, re.S):
        if m.group(1):
            h = html.unescape(re.sub('<[^>]+>', '', m.group(1)))
            mm = re.match(r'(.+?) to (.+?) bus timings', h)
            cur = (mm.group(1).strip(), mm.group(2).strip()) if mm else None
        elif cur:
            out.append((cur, m.group(2), html.unescape(m.group(3)), html.unescape(re.sub('<[^>]+>', '', m.group(4))), m.group(5) or ''))
    return out

for f in ['bm.html', 'pages/bhuj-gandhidham-bus.html', 'pages/ahmedabad-bhuj-bus.html']:
    for (a, b), tm, typ, route, d in detail_page(B + f):
        r = route.strip()
        via = ''
        mv = re.match(r'(.+?)\s+[Vv]ia\s+(.+)', r)
        if mv: r, via = mv.group(1), mv.group(2)
        r = re.sub(r'\s+[Tt]o\s+', ' → ', r.strip())
        r = r.replace('Mandavi', 'Mandvi')
        add(a, b, dict(dep=hm(tm), type=norm_type(typ), name=r, via=via.strip(), dur=dur(d), fare=0, book=0, src='tt'))

# 3) Bhuj bus stand board (times only)
t = open(B + 'e57e7ebd.html').read()
s = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' | ', re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S))))
for m in re.finditer(r'Bhuj to ([A-Za-z ()]+?)\s+\| · (\d+) departures \|(.*?)\| (Mostly [^|]*?)·\s*usually ([^|·]+)', s):
    dest = m.group(1).strip()
    if dest.startswith('Dudhai'): dest = 'Dudhai'
    times = re.findall(r'\d{1,2}:\d{2} [AP]M', m.group(3))
    usual = dur(m.group(5))
    for tm in times:
        add('Bhuj', dest, dict(dep=hm(tm), type='ST bus', name='Bhuj → ' + dest, via='', dur=usual, fare=0, book=0, src='board'))

# merge: prefer official (fare, bookable), then timetable pages, then board times
out = {}
for k, lst in routes.items():
    rank = {'gsrtc': 0, 'tt': 1, 'board': 2}
    lst.sort(key=lambda x: (rank[x['src']], x['dep']))
    kept, seen = [], []
    frm = k.split('>')[0].lower()
    def same_bus(x, t):
        if x['src'] == t['src']:
            return t['src'] == 'gsrtc' and x['dep'] == t['dep'] and x['name'] == t['name']
        d = abs(x['dep'] - t['dep'])
        o1, o2 = x['name'].split(' → ')[0].split()[0].lower(), t['name'].split(' → ')[0].split()[0].lower()
        return d <= 4 or (d <= 25 and o1 == o2 and o1 != frm)
    for t in lst:
        dup = None
        for x in seen:
            if same_bus(x, t): dup = x; break
        seen.append(t)
        if dup:
            while dup.get('into'): dup = dup['into']
            t['into'] = dup
            if t['src'] == 'gsrtc' and t['fare'] and (not dup['fare'] or t['fare'] < dup['fare']): dup['fare'] = t['fare']
            if not dup['via'] and t['via']: dup['via'] = t['via']
            if not dup['dur'] and t['dur']: dup['dur'] = t['dur']
            continue
        kept.append(t)
    kept.sort(key=lambda x: x['dep'])
    if kept:
        out[k] = [['%02d:%02d' % (t['dep'] // 60, t['dep'] % 60), t['type'], t['name'], t['via'], t['dur'], t['fare'], t['book']] for t in kept]

# fill missing fares on a route with the cheapest known fare of the same type
for k, rows in out.items():
    byt = {}
    for r in rows:
        if r[5]: byt[r[1]] = min(byt.get(r[1], 10**6), r[5])
    for r in rows:
        if not r[5] and r[1] in byt: r[5] = byt[r[1]]

used = set()
for k in out: used.update(k.split('>'))
data = dict(updated=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=5,minutes=30)).strftime('%-d %b %Y'), note='',
            places=[dict(n=d, gu=g, tel=tel) for d, _, g, tel in PLACES if d in used],
            routes=out)
json.dump(data, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'routes', sum(len(v) for v in out.values()), 'trips')
for k in sorted(out): print(k, len(out[k]))
