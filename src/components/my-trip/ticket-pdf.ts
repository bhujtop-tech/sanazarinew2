// Fallback branded A5 ticket, drawn in the browser when the office's branded PDF is not stored.
// Same layout as the app (TicketCard.drawPage). Colours: white + saffron #EF7B10 + green #0B7A3E.
import { confirmed, paxMeta, seatText, titleCase, when, type Ticket } from './data';

const GREEN = '#0B7A3E', SAFFRON = '#EF7B10', GREEN_LIGHT = '#E7F4EC';

async function logoData(): Promise<{ data: string; w: number; h: number } | null> {
  try {
    const blob = await (await fetch('/images/sanzari-logo.png')).blob();
    const data: string = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(blob); });
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = data; });
    return { data, w: img.width, h: img.height };
  } catch { return null; }
}

export async function drawTicket(tk: Ticket): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const W = 420, H = 595;
  const doc = new jsPDF({ unit: 'pt', format: [W, H] });
  const fl = tk.type === 'flight';
  const logo = await logoData();
  if (logo) { const lh = 44; doc.addImage(logo.data, 'PNG', 24, 20, (logo.w * lh) / logo.h, lh); }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8); doc.setTextColor('#6B7280');
  doc.text('SANZARI TOURISM', W - 24, 36, { align: 'right', charSpace: 1 });
  doc.setFontSize(16); doc.setTextColor(GREEN);
  doc.text(fl ? 'Flight Ticket' : 'Train Ticket', W - 24, 56, { align: 'right' });

  const top = 80;
  doc.setFillColor(GREEN); doc.roundedRect(24, top, W - 48, 150, 16, 16, 'F');
  doc.setFontSize(11); doc.setTextColor('#FFFFFF');
  doc.text(`${tk.trainNo}  ${fl ? tk.trainName : titleCase(tk.trainName)}`, 40, top + 26);
  doc.setFontSize(9); doc.setTextColor('#CDEBD9');
  doc.text(tk.cls.toUpperCase(), W - 40, top + 26, { align: 'right' });
  doc.setFontSize(34); doc.setTextColor('#FFFFFF');
  doc.text(tk.fromCode, 40, top + 72);
  doc.text(tk.toCode, W - 40, top + 72, { align: 'right' });
  doc.setDrawColor(SAFFRON); doc.setLineWidth(2); doc.setLineDashPattern([6, 5], 0);
  doc.line(W / 2 - 50, top + 60, W / 2 + 50, top + 60);
  doc.setLineDashPattern([], 0);
  doc.setFillColor(SAFFRON); doc.circle(W / 2, top + 60, 5, 'F');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor('#CDEBD9');
  doc.text(tk.fromName, 40, top + 90);
  doc.text(tk.toName, W - 40, top + 90, { align: 'right' });
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor('#FFFFFF');
  doc.text(when(tk.dep).replace('·', '-'), 40, top + 108);
  doc.text(when(tk.arr).replace('·', '-'), W - 40, top + 108, { align: 'right' });
  doc.setFontSize(11); doc.setTextColor('#FFE2C4');
  doc.text(`PNR  ${tk.pnr}`, 40, top + 136);

  let y = top + 178;
  doc.setFontSize(8); doc.setTextColor('#6B7280');
  doc.text('PASSENGERS', 24, y, { charSpace: 1 });
  y += 10;
  for (const p of tk.pax) {
    const ok = fl || confirmed(p);
    doc.setFillColor('#F8FAF9'); doc.roundedRect(24, y, W - 48, 40, 10, 10, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor('#111827');
    doc.text(titleCase(p.name), 36, y + 18);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor('#6B7280');
    doc.text(paxMeta(p), 36, y + 32);
    doc.setFillColor(ok ? SAFFRON : '#E5E7EB'); doc.roundedRect(W - 140, y + 7, 108, 26, 9, 9, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(ok ? '#FFFFFF' : '#6B7280');
    doc.text(fl ? p.seat || 'Web check-in' : seatText(p).replace('·', '-'), W - 86, y + 25, { align: 'center' });
    y += 46;
    if (y > H - 130) break;
  }
  y += 8;
  const notes = fl
    ? ['Flight se 2 ghante pehle airport pahunchein.', 'Apna original photo ID saath rakhein.', 'Seat web check-in pe milegi.']
    : ['Station par train time se 45 minute pehle pahunchein.', 'Safar me apna original photo ID (Aadhaar etc.) saath rakhein.', 'Ye Sanzari pass hai; IRCTC ki SMS / e-ticket bhi valid hai.'];
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor('#374151');
  for (const n of notes) { doc.setFillColor(SAFFRON); doc.circle(30, y - 3, 2.5, 'F'); doc.text(n, 38, y); y += 15; }
  doc.setFillColor(GREEN_LIGHT); doc.rect(0, H - 40, W, 40, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(GREEN);
  doc.text('Sanzari Tourism, Bhuj  -  sanzaritourism.com', 24, H - 17);
  return doc.output('blob');
}
