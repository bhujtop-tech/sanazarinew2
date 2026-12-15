// Bank-statement style export (PDF + Excel) for the CRM Payments ledgers.
// Read only: it never writes to Firebase.
import { format } from 'date-fns';
import type { PaymentAccount, Transaction } from '@/lib/firebase/payments';

const GREEN = '#0B7A3E', SAFFRON = '#EF7B10';

export interface StatementOptions {
  from: Date;           // start of day
  to: Date;             // end of day
  accountIds: string[]; // ledgers to include
  mode: 'all' | 'online' | 'cash';
  title: string;        // e.g. "All active ledgers" or ledger name
}

export interface StatementRow {
  date: Date;
  ledger: string;
  customer: string;
  description: string;
  mode: 'Online' | 'Cash';
  cashIn: number;
  cashOut: number;
  balance: number;
}

export interface StatementData {
  opening: number;
  closing: number;
  totalIn: number;
  totalOut: number;
  onlineIn: number; onlineOut: number;
  cashIn: number; cashOut: number;
  rows: StatementRow[];
}

const txDate = (t: Transaction): Date | null =>
  t.timestamp && typeof (t.timestamp as any).toDate === 'function' ? t.timestamp.toDate() : null;

export function buildStatement(accounts: PaymentAccount[], transactions: Transaction[], o: StatementOptions): StatementData {
  const ids = new Set(o.accountIds);
  const names: Record<string, string> = {};
  accounts.forEach(a => { names[a.id] = a.name; });
  const lookup: Record<string, Transaction> = {};
  transactions.forEach(t => { lookup[t.id] = t; });

  const picked = transactions
    .filter(t => ids.has(t.accountId))
    .filter(t => o.mode === 'all' || (o.mode === 'online' ? t.paymentMode === 'online' : t.paymentMode !== 'online'))
    .map(t => ({ t, d: txDate(t) }))
    .filter((x): x is { t: Transaction; d: Date } => !!x.d)
    .sort((a, b) => a.d.getTime() - b.d.getTime());

  const signed = (t: Transaction) => (t.type === 'income' ? 1 : -1) * (t.amount || 0);
  let opening = 0;
  picked.forEach(({ t, d }) => { if (d < o.from) opening += signed(t); });

  let bal = opening;
  const s: StatementData = { opening, closing: opening, totalIn: 0, totalOut: 0, onlineIn: 0, onlineOut: 0, cashIn: 0, cashOut: 0, rows: [] };
  picked.forEach(({ t, d }) => {
    if (d < o.from || d > o.to) return;
    const amt = t.amount || 0;
    const online = t.paymentMode === 'online';
    const isIn = t.type === 'income';
    bal += isIn ? amt : -amt;
    if (isIn) { s.totalIn += amt; online ? (s.onlineIn += amt) : (s.cashIn += amt); }
    else { s.totalOut += amt; online ? (s.onlineOut += amt) : (s.cashOut += amt); }
    let desc = t.description || '';
    if (!isIn && t.relatedTransactionId && lookup[t.relatedTransactionId]) {
      const src = lookup[t.relatedTransactionId];
      desc += `${desc ? ' | ' : ''}From: ${src.customerName || 'Initial Setup'} (${inr(src.amount)})`;
    }
    s.rows.push({
      date: d,
      ledger: names[t.accountId] || '-',
      customer: t.customerName || 'Initial Setup',
      description: desc,
      mode: online ? 'Online' : 'Cash',
      cashIn: isIn ? amt : 0,
      cashOut: isIn ? 0 : amt,
      balance: bal,
    });
  });
  s.closing = bal;
  return s;
}

// jsPDF's built-in fonts have no ₹ sign, so the PDF uses "Rs."
const inr = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-IN')}`;

function fileBase(o: StatementOptions) {
  const safe = o.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 40) || 'ledgers';
  return `Sanzari-Statement-${safe}-${format(o.from, 'dd-MMM-yyyy')}-to-${format(o.to, 'dd-MMM-yyyy')}`;
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function logoData(): Promise<{ data: string; w: number; h: number } | null> {
  try {
    const blob = await (await fetch('/images/sanzari-logo.png')).blob();
    const data: string = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(blob); });
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = data; });
    return { data, w: img.width, h: img.height };
  } catch { return null; }
}

export async function downloadStatementPdf(s: StatementData, o: StatementOptions) {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const W = doc.internal.pageSize.getWidth();
  const M = 32;

  const logo = await logoData();
  if (logo) { const lh = 40; doc.addImage(logo.data, 'PNG', M, 24, (logo.w * lh) / logo.h, lh); }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(GREEN);
  doc.text('Account Statement', W - M, 40, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor('#475569');
  doc.text(`Period: ${format(o.from, 'dd MMM yyyy')} to ${format(o.to, 'dd MMM yyyy')}`, W - M, 56, { align: 'right' });
  doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy, h:mm a')}`, W - M, 68, { align: 'right' });

  doc.setDrawColor(SAFFRON); doc.setLineWidth(2); doc.line(M, 80, W - M, 80);

  doc.setFontSize(10); doc.setTextColor('#0f172a'); doc.setFont('helvetica', 'bold');
  doc.text(`Ledger / Group: ${o.title}`, M, 98);
  doc.setFont('helvetica', 'normal'); doc.setTextColor('#475569');
  doc.text(`Payment mode: ${o.mode === 'all' ? 'Online + Cash' : o.mode === 'online' ? 'Online (UPI/Bank) only' : 'Cash only'}   |   Entries: ${s.rows.length}`, M, 112);

  // Summary boxes
  const boxes: [string, string, string?][] = [
    ['Opening balance', inr(s.opening)],
    ['Total Cash In', inr(s.totalIn), `Online ${inr(s.onlineIn)}  |  Cash ${inr(s.cashIn)}`],
    ['Total Cash Out', inr(s.totalOut), `Online ${inr(s.onlineOut)}  |  Cash ${inr(s.cashOut)}`],
    ['Closing balance', inr(s.closing)],
  ];
  const gap = 10, bw = (W - 2 * M - gap * 3) / 4, by = 124, bh = 54;
  boxes.forEach(([label, val, sub], i) => {
    const x = M + i * (bw + gap);
    doc.setFillColor(i === 3 ? '#E7F4EC' : '#F8FAFC'); doc.setDrawColor('#E2E8F0'); doc.setLineWidth(0.6);
    doc.roundedRect(x, by, bw, bh, 6, 6, 'FD');
    doc.setFontSize(8); doc.setTextColor('#64748b'); doc.setFont('helvetica', 'bold');
    doc.text(label.toUpperCase(), x + 10, by + 15);
    doc.setFontSize(13); doc.setTextColor(i === 2 ? '#BE123C' : i === 1 ? GREEN : '#0f172a');
    doc.text(val, x + 10, by + 33);
    if (sub) { doc.setFontSize(7.5); doc.setFont('helvetica', 'normal'); doc.setTextColor('#64748b'); doc.text(sub, x + 10, by + 46); }
  });

  autoTable(doc, {
    startY: by + bh + 14,
    margin: { left: M, right: M, bottom: 36 },
    head: [['#', 'Date & time', 'Ledger / Group', 'Customer', 'Description', 'Mode', 'Cash In', 'Cash Out', 'Balance']],
    body: s.rows.map((r, i) => [
      String(i + 1),
      format(r.date, 'dd MMM yyyy, h:mm a'),
      r.ledger,
      r.customer,
      r.description,
      r.mode,
      r.cashIn ? inr(r.cashIn) : '',
      r.cashOut ? inr(r.cashOut) : '',
      inr(r.balance),
    ]),
    foot: [['', '', '', '', 'Total', '', inr(s.totalIn), inr(s.totalOut), inr(s.closing)]],
    showFoot: 'lastPage',
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 4, textColor: '#1e293b', lineColor: '#E2E8F0', lineWidth: 0.4, overflow: 'linebreak' },
    headStyles: { fillColor: GREEN, textColor: '#ffffff', fontStyle: 'bold' },
    footStyles: { fillColor: '#FFF4E8', textColor: '#0f172a', fontStyle: 'bold' },
    alternateRowStyles: { fillColor: '#F8FAFC' },
    columnStyles: {
      0: { cellWidth: 22, halign: 'right' },
      1: { cellWidth: 92 },
      2: { cellWidth: 110 },
      3: { cellWidth: 100 },
      5: { cellWidth: 44 },
      6: { cellWidth: 68, halign: 'right', textColor: GREEN },
      7: { cellWidth: 68, halign: 'right', textColor: '#BE123C' },
      8: { cellWidth: 74, halign: 'right', fontStyle: 'bold' },
    },
    didDrawPage: () => {
      const H = doc.internal.pageSize.getHeight();
      doc.setFontSize(7.5); doc.setTextColor('#94a3b8'); doc.setFont('helvetica', 'normal');
      doc.text('Sanzari Tourism  |  Internal payments statement', M, H - 16);
      doc.text(`Page ${doc.getNumberOfPages()}`, W - M, H - 16, { align: 'right' });
    },
  });

  if (!s.rows.length) {
    doc.setFontSize(10); doc.setTextColor('#64748b');
    doc.text('No entries in this period.', M, (doc as any).lastAutoTable.finalY + 20);
  }

  save(doc.output('blob'), `${fileBase(o)}.pdf`);
}

export async function downloadStatementExcel(s: StatementData, o: StatementOptions) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Sanzari Tourism';
  const ws = wb.addWorksheet('Statement', { views: [{ state: 'frozen', ySplit: 9 }] });
  const money = '"₹"#,##,##0;[Red]-"₹"#,##,##0';

  ws.columns = [
    { width: 6 }, { width: 20 }, { width: 28 }, { width: 24 }, { width: 40 }, { width: 10 }, { width: 14 }, { width: 14 }, { width: 16 },
  ];
  ws.mergeCells('A1:I1');
  ws.getCell('A1').value = 'Sanzari Tourism - Account Statement';
  ws.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF0B7A3E' } };
  ws.getCell('A2').value = `Period: ${format(o.from, 'dd MMM yyyy')} to ${format(o.to, 'dd MMM yyyy')}`;
  ws.getCell('A3').value = `Ledger / Group: ${o.title}`;
  ws.getCell('A4').value = `Payment mode: ${o.mode === 'all' ? 'Online + Cash' : o.mode === 'online' ? 'Online only' : 'Cash only'}`;
  ws.getCell('A5').value = `Generated: ${format(new Date(), 'dd MMM yyyy, h:mm a')}`;
  ['A2', 'A3', 'A4', 'A5'].forEach(c => { ws.getCell(c).font = { color: { argb: 'FF475569' } }; });

  const sum: [string, number][] = [
    ['Opening balance', s.opening], ['Total Cash In', s.totalIn], ['Total Cash Out', s.totalOut], ['Closing balance', s.closing],
  ];
  ws.getRow(6).values = ['', 'Online In', s.onlineIn, 'Cash In', s.cashIn, 'Online Out', s.onlineOut, 'Cash Out', s.cashOut];
  ws.getRow(7).values = ['', sum[0][0], sum[0][1], sum[1][0], sum[1][1], sum[2][0], sum[2][1], sum[3][0], sum[3][1]];
  [6, 7].forEach(r => {
    const row = ws.getRow(r);
    [3, 5, 7, 9].forEach(c => { row.getCell(c).numFmt = money; row.getCell(c).font = { bold: true }; });
    [2, 4, 6, 8].forEach(c => { row.getCell(c).font = { color: { argb: 'FF64748B' } }; });
  });

  const head = ws.getRow(9);
  head.values = ['#', 'Date & time', 'Ledger / Group', 'Customer', 'Description', 'Mode', 'Cash In', 'Cash Out', 'Balance'];
  head.eachCell(c => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B7A3E' } };
  });

  s.rows.forEach((r, i) => {
    // Excel has no time zone: store the local (IST) clock time
    const local = new Date(r.date.getTime() - r.date.getTimezoneOffset() * 60000);
    const row = ws.addRow([i + 1, local, r.ledger, r.customer, r.description, r.mode, r.cashIn || null, r.cashOut || null, r.balance]);
    row.getCell(2).numFmt = 'dd mmm yyyy, h:mm AM/PM';
    [7, 8, 9].forEach(c => { row.getCell(c).numFmt = money; });
    row.getCell(7).font = { color: { argb: 'FF0B7A3E' } };
    row.getCell(8).font = { color: { argb: 'FFBE123C' } };
    row.getCell(5).alignment = { wrapText: true, vertical: 'top' };
  });
  const total = ws.addRow(['', '', '', '', 'Total', '', s.totalIn, s.totalOut, s.closing]);
  total.eachCell(c => { c.font = { bold: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF4E8' } }; });
  [7, 8, 9].forEach(c => { total.getCell(c).numFmt = money; });
  if (s.rows.length) ws.autoFilter = { from: 'A9', to: `I${9 + s.rows.length}` };

  const buf = await wb.xlsx.writeBuffer();
  save(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${fileBase(o)}.xlsx`);
}
