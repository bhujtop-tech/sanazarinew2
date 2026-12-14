package com.sanzaritourism.app;

import android.content.Context;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.DashPathEffect;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.graphics.pdf.PdfDocument;
import android.net.Uri;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * Auto train ticket (IRCTC mail matched to this customer by name + age, see scripts/tickets/ingest.mjs):
 * a Sanzari boarding-pass card in My Trip with each passenger's coach + seat, and a branded A5 PDF
 * drawn on the phone. Colours: white + saffron #EF7B10 + green #0B7A3E.
 */
public class TicketCard {
    static final int SAFFRON = 0xFFEF7B10;
    static final int SAFFRON_LIGHT = 0xFFFFF1E4;
    static final int GREEN = 0xFF0B7A3E;
    static final int GREEN_LIGHT = 0xFFE7F4EC;

    static int dp(Context a, float v) { return U.dp(a, v); }

    /** "2026-12-06 07:00" -> "06 Dec · 07:00" */
    static String when(String s) {
        if (s == null || s.length() < 10) return "";
        String d = Data.pretty(s.substring(0, 10));
        return s.length() >= 16 ? d + " · " + s.substring(11, 16) : d;
    }

    /** ISO time -> "14 Dec, 8:35 PM" (India time); "" if missing. */
    static String updated(String iso) {
        if (iso == null || iso.length() < 19) return "";
        try {
            java.text.SimpleDateFormat in = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", java.util.Locale.US);
            in.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            java.util.Date d = in.parse(iso.substring(0, 19));
            java.text.SimpleDateFormat out = new java.text.SimpleDateFormat("d MMM, h:mm a", java.util.Locale.US);
            out.setTimeZone(java.util.TimeZone.getTimeZone("Asia/Kolkata"));
            return out.format(d);
        } catch (Exception e) { return ""; }
    }

    static String seatText(String[] p) {
        String st = p[3], coach = p[4], seat = p[5];
        if ("CNF".equals(st) && coach.length() > 0) return coach + " · " + seat;
        if (st.startsWith("RAC")) return st;
        return st.length() > 0 ? st : "WL";
    }

    static boolean confirmed(String[] p) { return "CNF".equals(p[3]) && p[4].length() > 0; }

    static boolean flight(Fire.Ticket tk) { return "flight".equals(tk.type); }

    /** "26 yrs · Male"; flights have no age on the IndiGo mail, so just "Male". */
    static String meta(String[] p) {
        String g = "M".equals(p[2]) ? "Male" : "F".equals(p[2]) ? "Female" : "";
        boolean age = p[1].length() > 0 && !"0".equals(p[1]);
        return (age ? p[1] + " yrs" : "") + (age && g.length() > 0 ? " · " : "") + g;
    }

    static View plane(Context a, int color, float size) {
        TextView t = U.text(a, "\u2708", size, color, U.BOLD);
        t.setIncludeFontPadding(false);
        return t;
    }

    static String title(String s) {
        StringBuilder b = new StringBuilder();
        for (String w : s.toLowerCase().split(" ")) {
            if (w.length() == 0) continue;
            if (b.length() > 0) b.append(' ');
            b.append(Character.toUpperCase(w.charAt(0))).append(w.substring(1));
        }
        return b.toString();
    }

    public static View card(final Context a, final Fire.Ticket tk) {
        LinearLayout c = U.col(a);
        c.setBackground(U.round(Color.WHITE, dp(a, 20)));
        U.soft(c);
        U.clip(c, dp(a, 20));

        // header strip
        LinearLayout h = U.row(a);
        h.setGravity(Gravity.CENTER_VERTICAL);
        h.setBackgroundColor(GREEN);
        h.setPadding(dp(a, 14), dp(a, 10), dp(a, 12), dp(a, 10));
        final boolean fl = flight(tk);
        h.addView(fl ? plane(a, Color.WHITE, 16) : U.icon(a, R.drawable.ic_train, Color.WHITE, 18));
        TextView tn = U.text(a, tk.trainNo + "  " + (fl ? tk.trainName : title(tk.trainName)), 14, Color.WHITE, U.BOLD);
        tn.setPadding(dp(a, 8), 0, dp(a, 8), 0);
        tn.setSingleLine(true);
        h.addView(tn, new LinearLayout.LayoutParams(0, -2, 1));
        TextView cls = U.text(a, tk.cls, 11, GREEN, U.BOLD);
        cls.setBackground(U.round(Color.WHITE, dp(a, 10)));
        cls.setPadding(dp(a, 8), dp(a, 3), dp(a, 8), dp(a, 3));
        h.addView(cls);
        c.addView(h);

        // route
        LinearLayout r = U.row(a);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(dp(a, 16), dp(a, 14), dp(a, 16), dp(a, 6));
        r.addView(stationCol(a, tk.fromCode, tk.fromName, when(tk.dep), Gravity.START), new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout mid = U.col(a);
        mid.setGravity(Gravity.CENTER_HORIZONTAL);
        mid.addView(fl ? plane(a, SAFFRON, 18) : U.icon(a, R.drawable.ic_train, SAFFRON, 20));
        mid.addView(new Dash(a, SAFFRON), new LinearLayout.LayoutParams(dp(a, 64), dp(a, 6)));
        r.addView(mid);
        r.addView(stationCol(a, tk.toCode, tk.toName, when(tk.arr), Gravity.END), new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(r);

        View cut = new Dash(a, U.LINE);
        c.addView(cut, U.lpm(a, -1, dp(a, 6), 14, 8, 14, 4));

        // passengers: each sees their own coach + seat
        for (String[] p : tk.pax) {
            LinearLayout pr = U.row(a);
            pr.setGravity(Gravity.CENTER_VERTICAL);
            pr.setPadding(dp(a, 16), dp(a, 7), dp(a, 14), dp(a, 7));
            LinearLayout nm = U.col(a);
            TextView n = U.text(a, title(p[0]), 15, U.INK, U.BOLD);
            n.setSingleLine(true);
            nm.addView(n);
            nm.addView(U.small(a, meta(p)));
            pr.addView(nm, new LinearLayout.LayoutParams(0, -2, 1));
            boolean ok = fl || confirmed(p);
            LinearLayout seat = U.col(a);
            seat.setGravity(Gravity.CENTER_HORIZONTAL);
            seat.setBackground(U.round(ok ? SAFFRON_LIGHT : 0xFFF3F4F6, dp(a, 12)));
            seat.setPadding(dp(a, 12), dp(a, 5), dp(a, 12), dp(a, 5));
            seat.addView(U.text(a, fl ? L.t("Seat") : ok ? L.t("Coach · Seat") : L.t("Status"), 9.5f, ok ? 0xFF9A4A06 : U.MUTED, U.MEDIUM));
            String sv = fl ? (p[5].length() > 0 ? p[5] : L.t("Web check-in")) : seatText(p);
            seat.addView(U.text(a, sv, fl && p[5].length() == 0 ? 14 : 17, ok ? SAFFRON : U.MUTED, U.BOLD));
            pr.addView(seat);
            c.addView(pr);
        }
        boolean waiting = false;
        for (String[] p : tk.pax) if (!fl && !confirmed(p)) waiting = true;
        if (fl) {
            TextView w = U.small(a, L.t("Seat web check-in pe milegi. Flight se 2 ghante pehle airport pahunchein."));
            w.setPadding(dp(a, 16), dp(a, 2), dp(a, 16), dp(a, 4));
            c.addView(w);
        } else if (waiting) {
            TextView w = U.small(a, L.t("Status roz apne aap check hota hai. Seat chart banne ke baad final hogi."));
            w.setPadding(dp(a, 16), dp(a, 2), dp(a, 16), dp(a, 4));
            c.addView(w);
        }

        // live PNR check (pnr.mjs): when the status last changed / chart is out
        String upd = updated(tk.statusUpdatedAt);
        if (!fl && (upd.length() > 0 || (tk.chartPrepared && !waiting))) {
            TextView u = U.text(a, "", 12.5f, GREEN, U.BOLD);
            u.setText(tk.chartPrepared && !waiting ? L.t("Chart ban gaya, seat final hai") + (upd.length() > 0 ? " · " + upd : "")
                    : "● " + L.t("Status update hua") + " · " + upd);
            u.setBackground(U.round(GREEN_LIGHT, dp(a, 10)));
            u.setPadding(dp(a, 10), dp(a, 5), dp(a, 10), dp(a, 5));
            c.addView(u, U.lpm(a, -2, -2, 16, 2, 16, 4));
        }

        // footer
        LinearLayout f = U.row(a);
        f.setGravity(Gravity.CENTER_VERTICAL);
        f.setBackgroundColor(GREEN_LIGHT);
        f.setPadding(dp(a, 16), dp(a, 10), dp(a, 10), dp(a, 10));
        LinearLayout pn = U.col(a);
        pn.addView(U.text(a, "PNR", 10, U.MUTED, U.MEDIUM));
        pn.addView(U.text(a, tk.pnr, 15, U.INK, U.BOLD));
        f.addView(pn, new LinearLayout.LayoutParams(0, -2, 1));
        if (waiting) {
            // RAC / waiting list: open live PNR status in the browser (PNR is in the link and copied too)
            TextView ck = U.text(a, L.t("Check PNR"), 13, SAFFRON, U.BOLD);
            android.graphics.drawable.GradientDrawable ob = U.round(Color.WHITE, dp(a, 16));
            ob.setStroke(dp(a, 1.5f), SAFFRON);
            ck.setBackground(U.ripple(ob, 0x22EF7B10));
            ck.setPadding(dp(a, 12), dp(a, 8), dp(a, 12), dp(a, 8));
            ck.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { checkPnr(a, tk); }
            });
            f.addView(ck, U.lpm(a, -2, -2, 0, 0, 8, 0));
        }
        TextView dl = U.text(a, L.t(waiting ? "Download PDF" : "Download ticket (PDF)"), 13, Color.WHITE, U.BOLD);
        dl.setBackground(U.ripple(U.round(GREEN, dp(a, 16)), 0x33FFFFFF));
        dl.setPadding(dp(a, 14), dp(a, 9), dp(a, 14), dp(a, 9));
        dl.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { pdf(a, tk); }
        });
        f.addView(dl);
        c.addView(f, U.lpm(a, -1, -2, 0, 8, 0, 0));

        c.setLayoutParams(U.lpm(a, -1, -2, 16, 10, 16, 0));
        return c;
    }

    static View stationCol(Context a, String code, String name, String time, int gravity) {
        LinearLayout s = U.col(a);
        TextView[] t = {U.text(a, code, 26, U.INK, U.BOLD), U.small(a, name), U.text(a, time, 12.5f, GREEN, U.BOLD)};
        for (TextView v : t) {
            v.setMaxLines(1);
            v.setEllipsize(android.text.TextUtils.TruncateAt.END);
            v.setGravity(gravity);
            s.addView(v, new LinearLayout.LayoutParams(-1, -2));
        }
        return s;
    }

    /** A dashed horizontal line. */
    static class Dash extends View {
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        Dash(Context a, int color) {
            super(a);
            p.setColor(color);
            p.setStrokeWidth(U.dp(a, 1.5f));
            p.setStyle(Paint.Style.STROKE);
            p.setPathEffect(new DashPathEffect(new float[]{U.dp(a, 5), U.dp(a, 4)}, 0));
        }
        @Override protected void onDraw(Canvas c) {
            float y = getHeight() / 2f;
            c.drawLine(0, y, getWidth(), y, p);
        }
    }

    /** "2026-12-12 08:40" style key; old tickets without a time use their date. */
    static String when(Fire.Ticket t, boolean arrival) {
        String s = arrival && t.arr.length() > 0 ? t.arr : t.dep;
        return s.length() > 0 ? s : t.date + " 00:00";
    }

    /** Trains in travel order: onward, return, then the last leg home. */
    public static java.util.List<Fire.Ticket> byTime(java.util.List<Fire.Ticket> all) {
        java.util.List<Fire.Ticket> out = new java.util.ArrayList<Fire.Ticket>(all);
        java.util.Collections.sort(out, new java.util.Comparator<Fire.Ticket>() {
            public int compare(Fire.Ticket a, Fire.Ticket b) { return when(a, false).compareTo(when(b, false)); }
        });
        return out;
    }

    /** "S1 · 58, 61" for the train that is next (not yet arrived), else the last one, for the boarding pass card. */
    public static String seatSummary(java.util.List<Fire.Ticket> all) {
        String now = new java.text.SimpleDateFormat("yyyy-MM-dd HH:mm", java.util.Locale.US).format(new java.util.Date());
        Fire.Ticket pick = null, last = null;
        for (Fire.Ticket t : byTime(all)) {
            if (!t.auto || t.pax.isEmpty()) continue;
            last = t;
            if (pick == null && when(t, true).compareTo(now) > 0) pick = t;
        }
        if (pick == null) pick = last;
        if (pick == null) return "";
        if (flight(pick)) return "\u2708 " + pick.trainNo;
        java.util.LinkedHashMap<String, StringBuilder> by = new java.util.LinkedHashMap<String, StringBuilder>();
        int waiting = 0;
        for (String[] p : pick.pax) {
            if (!confirmed(p)) { waiting++; continue; }
            StringBuilder b = by.get(p[4]);
            if (b == null) by.put(p[4], b = new StringBuilder());
            if (b.length() > 0) b.append(", ");
            b.append(p[5]);
        }
        StringBuilder out = new StringBuilder();
        for (java.util.Map.Entry<String, StringBuilder> e : by.entrySet()) {
            if (out.length() > 0) out.append("\n");
            out.append(e.getKey()).append(" · ").append(e.getValue());
        }
        if (waiting > 0) {
            if (out.length() > 0) out.append(" +").append(waiting).append(" WL");
            else out.append(pick.pax.get(0)[3]);
        }
        return out.toString();
    }

    static final String PNR_URL = "https://www.confirmtkt.com/pnr-status/";

    static void checkPnr(Context a, Fire.Ticket tk) {
        Ga.event(a, "ticket_check_pnr", "ticket_type", tk.type);
        try {
            android.content.ClipboardManager cm = (android.content.ClipboardManager) a.getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(android.content.ClipData.newPlainText("PNR", tk.pnr));
            Toast.makeText(a, L.t("PNR copy ho gaya") + ": " + tk.pnr, Toast.LENGTH_SHORT).show();
        } catch (Exception ignored) { }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(PNR_URL + tk.pnr));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            a.startActivity(i);
        } catch (Exception e) {
            Toast.makeText(a, L.t("Browser nahi khul paya"), Toast.LENGTH_SHORT).show();
        }
    }

    // ---------------- download ----------------

    /** The office's branded ticket (cover + original IRCTC pages) when it exists, else one drawn on the phone. */
    public static void pdf(final Context a, final Fire.Ticket tk) {
        Ga.event(a, "ticket_download", "ticket_type", tk.type, "ticket_source", tk.auto ? "auto" : "manual");
        if (tk.pdfFile.length() == 0 || tk.pdfParts <= 0) { drawn(a, tk); return; }
        Toast.makeText(a, L.t("Ticket download ho rahi hai..."), Toast.LENGTH_SHORT).show();
        final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
        new Thread(new Runnable() {
            public void run() {
                try {
                    java.io.ByteArrayOutputStream all = new java.io.ByteArrayOutputStream();
                    for (int i = 0; i < tk.pdfParts; i++) {
                        org.json.JSONObject d = Fire.getDoc("appTicketFiles/" + tk.pdfFile + "-" + i);
                        if (d == null) throw new Exception("missing part " + i);
                        all.write(android.util.Base64.decode(d.optString("data"), android.util.Base64.DEFAULT));
                    }
                    final byte[] bytes = all.toByteArray();
                    h.post(new Runnable() { public void run() { open(a, tk, bytes); } });
                } catch (final Throwable e) {
                    h.post(new Runnable() { public void run() { drawn(a, tk); } });
                }
            }
        }).start();
    }

    static void open(Context a, Fire.Ticket tk, byte[] bytes) {
        try {
            String file = ("Sanzari-Ticket-" + tk.fromCode + "-" + tk.toCode + "-" + tk.pnr).replaceAll("[^A-Za-z0-9-]+", "-") + ".pdf";
            Uri uri = save(a, file, bytes);
            Toast.makeText(a, L.t("Ticket Downloads me save ho gayi"), Toast.LENGTH_LONG).show();
            if (uri != null) {
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "application/pdf");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                try { a.startActivity(i); } catch (Throwable ignored) {}
            }
        } catch (Throwable e) {
            Toast.makeText(a, L.t("PDF nahi ban payi. Office se ticket maango."), Toast.LENGTH_LONG).show();
        }
    }

    // ---------------- fallback PDF (A5, drawn on the phone) ----------------

    static void drawn(Context a, Fire.Ticket tk) {
        try {
            open(a, tk, draw(a, tk));
        } catch (Throwable e) {
            Toast.makeText(a, L.t("PDF nahi ban payi. Office se ticket maango."), Toast.LENGTH_LONG).show();
        }
    }

    /** Android 10+: public Downloads/Sanzari (no permission needed). Older phones: the app's own Downloads folder. */
    static Uri save(Context a, String name, byte[] bytes) throws Exception {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put("_display_name", name);
            v.put("mime_type", "application/pdf");
            v.put("relative_path", "Download/Sanzari");
            Uri u = a.getContentResolver().insert(Uri.parse("content://media/external_primary/downloads"), v);
            if (u != null) {
                OutputStream o = a.getContentResolver().openOutputStream(u);
                o.write(bytes);
                o.close();
                return u;
            }
        }
        File dir = a.getExternalFilesDir(android.os.Environment.DIRECTORY_DOWNLOADS);
        if (dir == null) dir = a.getFilesDir();
        dir.mkdirs();
        FileOutputStream o = new FileOutputStream(new File(dir, name));
        o.write(bytes);
        o.close();
        return null;
    }

    static Paint paint(int color, float size, Typeface tf) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(color);
        p.setTextSize(size);
        p.setTypeface(tf);
        return p;
    }

    public static byte[] draw(Context a, Fire.Ticket tk) throws Exception {
        PdfDocument doc = new PdfDocument();
        PdfDocument.Page page = doc.startPage(new PdfDocument.PageInfo.Builder(W, H, 1).create());
        drawPage(a, page.getCanvas(), tk);
        doc.finishPage(page);
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        doc.writeTo(out);
        doc.close();
        return out.toByteArray();
    }

    static final int W = 420, H = 595; // A5 in points

    /** The PDF page, drawn on any canvas (also used for previews). */
    public static void drawPage(Context a, Canvas c, Fire.Ticket tk) {
        Typeface B = Typeface.create("sans-serif", Typeface.BOLD), R = Typeface.create("sans-serif", Typeface.NORMAL);
        c.drawColor(Color.WHITE);

        // header: logo + "Train ticket"
        Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
        try {
            Bitmap logo = BitmapFactory.decodeStream(a.getAssets().open("logo.png"));
            float lh = 44, lw = logo.getWidth() * lh / logo.getHeight();
            c.drawBitmap(logo, null, new RectF(24, 20, 24 + lw, 20 + lh), fill);
        } catch (Throwable ignored) {}
        Paint eb = paint(0xFF6B7280, 8, B);
        eb.setTextAlign(Paint.Align.RIGHT);
        eb.setLetterSpacing(0.15f);
        c.drawText("SANZARI TOURISM", W - 24, 36, eb);
        Paint ht = paint(GREEN, 16, B);
        ht.setTextAlign(Paint.Align.RIGHT);
        c.drawText("Train Ticket", W - 24, 56, ht);

        // green pass
        float top = 80;
        fill.setColor(GREEN);
        c.drawRoundRect(new RectF(24, top, W - 24, top + 150), 16, 16, fill);
        c.drawText(tk.trainNo + "  " + title(tk.trainName), 40, top + 26, paint(Color.WHITE, 11, B));
        Paint cl = paint(0xFFCDEBD9, 9, B);
        cl.setTextAlign(Paint.Align.RIGHT);
        c.drawText(tk.cls.toUpperCase(), W - 40, top + 26, cl);
        c.drawText(tk.fromCode, 40, top + 72, paint(Color.WHITE, 34, B));
        Paint to = paint(Color.WHITE, 34, B);
        to.setTextAlign(Paint.Align.RIGHT);
        c.drawText(tk.toCode, W - 40, top + 72, to);
        Paint dash = new Paint(Paint.ANTI_ALIAS_FLAG);
        dash.setColor(SAFFRON);
        dash.setStrokeWidth(2);
        dash.setPathEffect(new DashPathEffect(new float[]{6, 5}, 0));
        c.drawLine(W / 2f - 50, top + 60, W / 2f + 50, top + 60, dash);
        fill.setColor(SAFFRON);
        c.drawCircle(W / 2f, top + 60, 5, fill);
        Paint sm = paint(0xFFCDEBD9, 9, R);
        c.drawText(tk.fromName, 40, top + 90, sm);
        Paint smr = paint(0xFFCDEBD9, 9, R);
        smr.setTextAlign(Paint.Align.RIGHT);
        c.drawText(tk.toName, W - 40, top + 90, smr);
        c.drawText(when(tk.dep), 40, top + 108, paint(Color.WHITE, 12, B));
        Paint tr = paint(Color.WHITE, 12, B);
        tr.setTextAlign(Paint.Align.RIGHT);
        c.drawText(when(tk.arr), W - 40, top + 108, tr);
        c.drawText("PNR  " + tk.pnr, 40, top + 136, paint(0xFFFFE2C4, 11, B));

        // passengers
        float y = top + 178;
        Paint lab = paint(0xFF6B7280, 8, B);
        lab.setLetterSpacing(0.15f);
        c.drawText("PASSENGERS", 24, y, lab);
        y += 10;
        Paint name = paint(0xFF111827, 12, B), meta = paint(0xFF6B7280, 9, R);
        for (String[] p : tk.pax) {
            boolean ok = confirmed(p);
            fill.setColor(0xFFF8FAF9);
            c.drawRoundRect(new RectF(24, y, W - 24, y + 40), 10, 10, fill);
            c.drawText(title(p[0]), 36, y + 18, name);
            c.drawText(meta(p), 36, y + 32, meta);
            fill.setColor(ok ? SAFFRON : 0xFFE5E7EB);
            RectF pill = new RectF(W - 140, y + 7, W - 32, y + 33);
            c.drawRoundRect(pill, 9, 9, fill);
            Paint sp = paint(ok ? Color.WHITE : 0xFF6B7280, 13, B);
            sp.setTextAlign(Paint.Align.CENTER);
            c.drawText(seatText(p), pill.centerX(), y + 25, sp);
            y += 46;
            if (y > H - 130) break;
        }

        // notes
        y += 8;
        Paint nt = paint(0xFF374151, 9.5f, R);
        String[] notes = {
            "Station par train time se 45 minute pehle pahunchein.",
            "Safar me apna original photo ID (Aadhaar etc.) saath rakhein.",
            "Ye Sanzari pass hai; IRCTC ki SMS / e-ticket bhi valid hai.",
        };
        for (String n : notes) {
            fill.setColor(SAFFRON);
            c.drawCircle(30, y - 3, 2.5f, fill);
            c.drawText(n, 38, y, nt);
            y += 15;
        }

        // footer
        fill.setColor(GREEN_LIGHT);
        c.drawRect(0, H - 40, W, H, fill);
        c.drawText("Sanzari Tourism, Bhuj  ·  sanzaritourism.com", 24, H - 17, paint(GREEN, 9.5f, B));
    }
}
