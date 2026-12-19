package com.sanzaritourism.app;

import android.content.ContentValues;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Branded payment receipt image for one booking (shared on WhatsApp). Never changes any data.
 * Four designs; the staff member picks one in More > Receipt design (saved on the phone as "receiptStyle").
 */
final class Receipt {
    private Receipt() {}

    static final int W = 1080;

    /** Names shown in the picker, same order as the style numbers. */
    static final String[] STYLES = {"1 · Cut slip", "2 · Ticket pass (photo)", "3 · Payment timeline", "4 · Orange card"};

    static final int GREY = 0xFF8D8A83, GREY_L = 0xFFB0ACA4, LINE = 0xFFE7E3DC, AMBER = 0xFFB4560A, AMBER_SOFT = 0xFFFDF0E3;

    // ---------------- data ----------------

    /** Everything a receipt shows, read once from the booking. */
    static final class D {
        String name = "", number = "", date = "", tour = "", travel = "", now = "", photo = "kashmir-winter";
        int pax;
        double total, got, due;
        boolean paid;
        final List<String[]> pays = new ArrayList<String[]>(); // {date, mode, amount}
    }

    static D data(JSONObject b) {
        D d = new D();
        d.name = StaffKit.cap(StaffData.str(b, "customerName"));
        d.number = StaffData.str(b, "bookingNumber");
        d.date = longDate(StaffData.str(b, "tourDate"));
        String dest = StaffKit.shortDest(StaffData.str(b, "destination"));
        if (dest.length() == 0) dest = StaffKit.shortDest(StaffData.str(b, "tourTitle"));
        if (dest.length() == 0) dest = "Kashmir";
        d.tour = dest.toLowerCase(Locale.US).contains("tour") ? dest : dest + " Tour";
        d.travel = travel(b);
        d.pax = StaffKit.pax(b);
        d.total = StaffData.num(b, "totalAmount");
        d.got = StaffData.paid(b);
        d.due = StaffData.due(b);
        d.paid = d.due <= 0.5;
        d.now = new java.text.SimpleDateFormat("d MMM yyyy, h:mm a", Locale.US).format(new java.util.Date());
        try { d.photo = StaffKit.batchPhoto(StaffData.batch(StaffData.str(b, "tourBatchId"))); } catch (Throwable ignored) {}
        JSONArray h = b.optJSONArray("paymentHistory");
        int rows = h == null ? 0 : h.length();
        if (rows == 0 && d.got > 0) d.pays.add(new String[]{StaffData.nice(StaffData.day(StaffData.str(b, "createdAt"))), T("Advance"), StaffData.money(d.got)});
        for (int i = 0; i < rows; i++) {
            JSONObject x = h.optJSONObject(i);
            if (x == null) continue;
            String md = StaffData.str(x, "paymentMode");
            d.pays.add(new String[]{StaffData.nice(StaffData.day(StaffData.str(x, "date"))), md.length() > 0 ? md : T("Payment"), StaffData.money(StaffData.num(x, "amount"))});
        }
        return d;
    }

    static String longDate(String ymd) {
        try {
            java.util.Date t = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(StaffData.day(ymd));
            return new java.text.SimpleDateFormat("d MMM yyyy", Locale.US).format(t);
        } catch (Exception e) { return ymd == null ? "" : ymd; }
    }

    static String travel(JSONObject b) {
        String c = StaffData.str(b, "travelClass").toLowerCase(Locale.US);
        if (c.contains("flight")) return "Flight";
        if (c.contains("sleeper") || c.contains("non")) return "Non-AC";
        return c.length() > 0 ? "AC" : "";
    }

    // ---------------- entry ----------------

    static Bitmap draw(JSONObject b) { return draw(b, 0); }

    /** Draws the receipt in the chosen design (0-3). Height grows with the number of payments. */
    /** Language of the receipt texts (en, hi, gu, hl); see StaffLang. */
    static String LANG = "en";
    static String T(String en) { return StaffLang.t(LANG, en); }

    static Bitmap draw(JSONObject b, int style, String lang) {
        String was = LANG;
        LANG = lang == null ? "en" : lang;
        try { return draw(b, style); } finally { LANG = was; }
    }

    static Bitmap draw(JSONObject b, int style) {
        D d = data(b);
        switch (style) {
            case 1: return ticket(d);
            case 2: return timeline(d);
            case 3: return orange(d);
            default: return slip(d);
        }
    }

    // ---------------- 1: torn paper slip ----------------

    static Bitmap slip(D d) {
        int est = 2300 + d.pays.size() * 110;
        Bitmap layer = Bitmap.createBitmap(W, est, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(layer);
        float L = 160, R = W - 160, cx = W / 2f;
        float y = 150;
        Bitmap lg = img("staffimg/logo.png");
        if (lg != null) {
            float lw = 300, lh = lw * lg.getHeight() / lg.getWidth();
            c.drawBitmap(lg, null, new RectF(cx - lw / 2, y, cx + lw / 2, y + lh), new Paint(Paint.FILTER_BITMAP_FLAG));
            y += lh + 56;
        } else y += 120;
        c.drawText(T("PAYMENT RECEIPT"), cx, y, sp(GREY, 26, Px.SEMI, 0.28f, Paint.Align.CENTER));
        y += 44;
        c.drawText(d.now, cx, y, p(GREY_L, 26, Px.REG, Paint.Align.CENTER));
        y += 54;
        dots(c, L, R, y);
        y += 96;
        c.drawText(T("Total received"), cx, y, p(GREY, 30, Px.MED, Paint.Align.CENTER));
        y += 118;
        Paint big = p(Px.INK, 112, Px.DISPLAY, Paint.Align.CENTER);
        big.setLetterSpacing(-0.03f);
        c.drawText(StaffData.money(d.got), cx, y, big);
        y += 70;
        String pill = d.paid ? T("FULLY PAID") : T("DUE ") + StaffData.money(d.due);
        pill(c, pill, cx, y, d.paid ? Px.GREEN_SOFT : AMBER_SOFT, d.paid ? Px.GREEN : AMBER, 26);
        y += 86;
        dots(c, L, R, y);
        y += 82;
        y = kv(c, T("Customer"), fit(d.name, p(Px.INK, 32, Px.SEMI, null), 470), L, R, y, true);
        y = kv(c, T("Booking no."), d.number, L, R, y, false);
        y = kv(c, T("Tour"), d.tour, L, R, y, false);
        y = kv(c, T("Tour date"), d.date, L, R, y, false);
        y = kv(c, T("Passengers"), d.pax + T(" pax") + (d.travel.length() > 0 ? " · " + d.travel : ""), L, R, y, false);
        y -= 16;
        dots(c, L, R, y);
        y += 76;
        c.drawText(T("PAYMENTS"), L, y, sp(GREY, 24, Px.SEMI, 0.2f, null));
        y += 66;
        if (d.pays.isEmpty()) { c.drawText(T("No payments yet"), L, y, p(GREY, 30, Px.REG, null)); y += 86; }
        for (String[] r : d.pays) {
            c.drawText(r[0], L, y, p(Px.INK, 32, Px.MED, null));
            c.drawText(r[1], L, y + 40, p(GREY, 26, Px.REG, null));
            c.drawText(r[2], R, y + 14, p(Px.INK, 34, Px.SEMI, Paint.Align.RIGHT));
            y += 104;
        }
        y -= 20;
        dots(c, L, R, y);
        y += 76;
        y = kv(c, T("Total"), StaffData.money(d.total), L, R, y, false);
        y = kv(c, T("Received"), StaffData.money(d.got), L, R, y, false);
        c.drawText(T("Due"), L, y + 6, p(Px.INK, 36, Px.BOLD, null));
        c.drawText(d.due > 0 ? StaffData.money(d.due) : "₹0", R, y + 6, p(d.paid ? Px.GREEN : Px.RED, 44, Px.DISPLAY, Paint.Align.RIGHT));
        y += 60;
        dots(c, L, R, y);
        y += 60;
        barcode(c, cx - 300, y, 600, 120, d.number + d.name);
        y += 166;
        c.drawText(d.number.length() > 0 ? d.number : "SANZARI", cx, y, sp(Px.INK2, 26, Px.MED, 0.3f, Paint.Align.CENTER));
        y += 76;
        c.drawText(d.paid ? T("Thank you! Have a great trip.") : T("Please clear the due amount before the tour. Thank you!"), cx, y, p(Px.INK, 30, Px.SEMI, Paint.Align.CENTER));
        y += 46;
        c.drawText("Sanzari Tourism  ·  sanzaritourism.com", cx, y, p(GREY, 26, Px.REG, Paint.Align.CENTER));
        y += 90;

        int fh = (int) (y + 70);
        Bitmap bm = Bitmap.createBitmap(W, fh, Bitmap.Config.ARGB_8888);
        Canvas o = new Canvas(bm);
        o.drawColor(0xFFE9E6E0);
        Path paper = torn(100, 60, W - 100, y, 34, 16);
        for (int i = 4; i >= 1; i--) {
            o.save();
            o.translate(0, i * 5);
            o.drawPath(paper, p(0x0A000000, 0, null, null));
            o.restore();
        }
        o.drawPath(paper, p(0xFFFFFFFF, 0, null, null));
        o.drawBitmap(layer, 0, 0, null);
        layer.recycle();
        return bm;
    }

    /** Label left, value right; returns the next y. */
    static float kv(Canvas c, String k, String v, float L, float R, float y, boolean strong) {
        c.drawText(k, L, y, p(GREY, 30, Px.REG, null));
        c.drawText(v, R, y, p(Px.INK, strong ? 32 : 30, strong ? Px.SEMI : Px.MED, Paint.Align.RIGHT));
        return y + 66;
    }

    /** Paper with zig-zag (torn) top and bottom edges. */
    static Path torn(float l, float t, float r, float b, float tooth, float depth) {
        Path p = new Path();
        int n = Math.max(2, Math.round((r - l) / tooth));
        float step = (r - l) / n;
        p.moveTo(l, t + depth);
        for (int i = 0; i < n; i++) {
            p.lineTo(l + step * i + step / 2, t);
            p.lineTo(l + step * (i + 1), t + depth);
        }
        p.lineTo(r, b - depth);
        for (int i = n; i > 0; i--) {
            p.lineTo(l + step * i - step / 2, b);
            p.lineTo(l + step * (i - 1), b - depth);
        }
        p.close();
        return p;
    }

    // ---------------- 2: ticket pass with photo ----------------

    static Bitmap ticket(D d) {
        float L = 70, R = W - 70, in = 118, cx = W / 2f;
        int est = 2400 + d.pays.size() * 90;
        Bitmap layer = Bitmap.createBitmap(W, est, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(layer);
        float top = 90, photoH = 470;
        // photo header
        Bitmap ph = img("staffimg/" + d.photo + ".jpg");
        RectF pr = new RectF(L, top, R, top + photoH);
        c.save();
        Path clip = new Path();
        clip.addRoundRect(pr, new float[]{46, 46, 46, 46, 0, 0, 0, 0}, Path.Direction.CW);
        c.clipPath(clip);
        if (ph != null) c.drawBitmap(ph, cover(ph, pr), pr, new Paint(Paint.FILTER_BITMAP_FLAG));
        else c.drawRect(pr, p(Px.OR, 0, null, null));
        Paint shade = new Paint();
        shade.setShader(new LinearGradient(0, top + photoH * 0.35f, 0, top + photoH, 0x00000000, 0xC0000000, Shader.TileMode.CLAMP));
        c.drawRect(pr, shade);
        Paint topShade = new Paint();
        topShade.setShader(new LinearGradient(0, top, 0, top + 170, 0x99000000, 0x00000000, Shader.TileMode.CLAMP));
        c.drawRect(pr, topShade);
        c.restore();
        c.drawText(T("PAYMENT PASS"), L + 48, top + 74, sp(0xE6FFFFFF, 24, Px.SEMI, 0.3f, null));
        Paint tt = p(0xFFFFFFFF, 72, Px.DISPLAY, null);
        tt.setLetterSpacing(-0.025f);
        c.drawText(fit(d.tour, tt, R - L - 96), L + 48, top + photoH - 90, tt);
        c.drawText(d.date + (d.pax > 0 ? "  ·  " + d.pax + T(" pax") : ""), L + 48, top + photoH - 40, p(0xE6FFFFFF, 30, Px.MED, null));
        float y = top + photoH + 64;
        // logo row
        Bitmap lg = img("staffimg/logo.png");
        if (lg != null) {
            float lh = 76, lw = lh * lg.getWidth() / lg.getHeight();
            c.drawBitmap(lg, null, new RectF(in, y - 18, in + lw, y - 18 + lh), new Paint(Paint.FILTER_BITMAP_FLAG));
        }
        pill(c, d.paid ? T("FULLY PAID") : T("PART PAID"), W - in - 110, y + 20, d.paid ? Px.GREEN_SOFT : AMBER_SOFT, d.paid ? Px.GREEN : AMBER, 24);
        y += 140;
        // fields grid
        float col2 = cx + 30;
        field(c, T("PASSENGER"), fit(d.name, p(Px.INK, 38, Px.SEMI, null), col2 - in - 30), in, y);
        field(c, T("BOOKING NO."), d.number, col2, y);
        y += 126;
        field(c, T("TOUR DATE"), d.date, in, y);
        field(c, T("PAX · CLASS"), d.pax + (d.travel.length() > 0 ? " · " + d.travel : ""), col2, y);
        y += 110;
        float perf = y;
        dashes(c, L + 52, R - 52, perf, LINE, 22, 12, 3);
        y += 104;
        // stub: three numbers
        float cw = (R - L - 96) / 3f;
        stat(c, T("TOTAL"), StaffData.money(d.total), L + 48, y, Px.INK);
        stat(c, T("RECEIVED"), StaffData.money(d.got), L + 48 + cw, y, Px.GREEN);
        stat(c, T("DUE"), d.due > 0 ? StaffData.money(d.due) : "₹0", L + 48 + cw * 2, y, d.paid ? Px.GREEN : Px.RED);
        y += 94;
        float pct = d.total > 0 ? (float) Math.min(1, d.got / d.total) : (d.paid ? 1 : 0);
        bar(c, in, R - 48, y, 14, pct, Px.GREEN, 0xFFEFEDE8);
        y += 50;
        c.drawText(Math.round(pct * 100) + T("% paid"), in, y, p(GREY, 26, Px.MED, null));
        y += 80;
        c.drawText(T("PAYMENTS"), in, y, sp(GREY, 22, Px.SEMI, 0.22f, null));
        y += 58;
        if (d.pays.isEmpty()) { c.drawText(T("No payments yet"), in, y, p(GREY, 30, Px.REG, null)); y += 84; }
        for (String[] r : d.pays) {
            c.drawText(r[0] + "  ·  " + r[1], in, y, p(Px.INK, 30, Px.MED, null));
            c.drawText(r[2], R - 48, y, p(Px.INK, 32, Px.SEMI, Paint.Align.RIGHT));
            y += 30;
            c.drawRect(in, y, R - 48, y + 2, p(0xFFF2F0EC, 0, null, null));
            y += 54;
        }
        y += 20;
        barcode(c, in, y, R - 48 - in, 96, d.number + d.name);
        y += 150;
        c.drawText("Sanzari Tourism  ·  sanzaritourism.com", cx, y, p(GREY, 26, Px.REG, Paint.Align.CENTER));
        y += 70;

        int fh = (int) (y + 80);
        Bitmap bm = Bitmap.createBitmap(W, fh, Bitmap.Config.ARGB_8888);
        Canvas o = new Canvas(bm);
        int bg = 0xFF1D1B17;
        o.drawColor(bg);
        o.drawRoundRect(new RectF(L, top, R, y), 46, 46, p(0xFFFFFFFF, 0, null, null));
        o.drawBitmap(layer, 0, 0, null);
        // perforation notches cut into both sides
        o.drawCircle(L, perf, 36, p(bg, 0, null, null));
        o.drawCircle(R, perf, 36, p(bg, 0, null, null));
        layer.recycle();
        return bm;
    }

    static void field(Canvas c, String k, String v, float x, float y) {
        c.drawText(k, x, y, sp(GREY, 22, Px.SEMI, 0.2f, null));
        c.drawText(v, x, y + 52, p(Px.INK, 38, Px.SEMI, null));
    }

    static void stat(Canvas c, String k, String v, float x, float y, int color) {
        c.drawText(k, x, y, sp(GREY, 22, Px.SEMI, 0.2f, null));
        Paint t = p(color, 44, Px.DISPLAY, null);
        t.setLetterSpacing(-0.02f);
        c.drawText(v, x, y + 56, t);
    }

    /** Source rectangle that fills dst like CSS object-fit: cover. */
    static android.graphics.Rect cover(Bitmap b, RectF dst) {
        float bw = b.getWidth(), bh = b.getHeight(), r = dst.width() / dst.height();
        if (bw / bh > r) { int w = Math.round(bh * r); int x = Math.round((bw - w) / 2); return new android.graphics.Rect(x, 0, x + w, (int) bh); }
        int h = Math.round(bw / r); int yy = Math.round((bh - h) / 2); return new android.graphics.Rect(0, yy, (int) bw, yy + h);
    }

    // ---------------- 3: payment timeline ----------------

    static Bitmap timeline(D d) {
        float L = 80, R = W - 80, in = 136, cx = W / 2f;
        int est = 2700 + d.pays.size() * 140;
        Bitmap layer = Bitmap.createBitmap(W, est, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(layer);
        float y = 196, rr = R - 56;
        c.drawText(T("TRIP INVOICE"), in, y, sp(GREY, 24, Px.SEMI, 0.28f, null));
        c.drawText(d.number, rr, y, sp(GREY, 24, Px.MED, 0.1f, Paint.Align.RIGHT));
        y += 34;
        dashes(c, in, rr, y, LINE, 10, 8, 3);
        y += 108;
        Paint tt = p(Px.INK, 66, Px.DISPLAY, null);
        tt.setLetterSpacing(-0.03f);
        c.drawText(fit(d.tour, tt, rr - in), in, y, tt);
        y += 56;
        Paint sub = p(Px.INK2, 30, Px.MED, null);
        c.drawText(fit(d.name + "  ·  " + d.date, sub, rr - in), in, y, sub);
        y += 60;
        // two summary boxes
        float bw = (rr - in - 24) / 2f;
        box(c, in, y, bw, T("Total"), StaffData.money(d.total), Px.INK);
        box(c, in + bw + 24, y, bw, T("Per person"), d.pax > 0 ? StaffData.money(d.total / d.pax) : "-", Px.INK);
        y += 230;
        // stepper
        c.drawText(T("Payment status"), in, y, p(Px.INK, 32, Px.SEMI, null));
        c.drawText(d.paid ? T("PAID") : d.got > 0 ? T("PART PAID") : T("UNPAID"), rr, y, sp(d.paid ? Px.GREEN : AMBER, 24, Px.BOLD, 0.16f, Paint.Align.RIGHT));
        y += 74;
        String[] steps = {T("Booked"), T("Advance"), T("50% paid"), T("Full paid")};
        boolean[] done = {true, d.got > 0, d.total > 0 && d.got >= d.total / 2 - 0.5, d.paid};
        float sx = in + 40, ex = rr - 40, gap = (ex - sx) / 3f;
        for (int i = 0; i < 3; i++) c.drawRect(sx + gap * i, y - 3, sx + gap * (i + 1), y + 3, p(done[i + 1] ? Px.GREEN : 0xFFE4E1DA, 0, null, null));
        for (int i = 0; i < 4; i++) {
            float x = sx + gap * i;
            if (done[i]) { c.drawCircle(x, y, 22, p(Px.GREEN, 0, null, null)); check(c, x, y, 11, 0xFFFFFFFF); }
            else { c.drawCircle(x, y, 22, p(0xFFE4E1DA, 0, null, null)); c.drawCircle(x, y, 16, p(0xFFFFFFFF, 0, null, null)); }
            c.drawText(steps[i], x, y + 64, p(done[i] ? Px.INK : GREY, 24, Px.MED, Paint.Align.CENTER));
        }
        y += 160;
        // vertical timeline of payments
        c.drawText(T("Payments"), in, y, p(Px.INK, 32, Px.SEMI, null));
        y += 80;
        float nx = in + 24;
        int n = d.pays.size();
        float firstY = y;
        for (int i = 0; i < n; i++) {
            String[] r = d.pays.get(i);
            c.drawText(r[2], nx + 62, y + 10, p(Px.INK, 36, Px.SEMI, null));
            c.drawText(r[0] + "  ·  " + r[1], nx + 62, y + 54, p(GREY, 26, Px.REG, null));
            pill(c, T("Paid"), rr - 62, y + 4, Px.GREEN_SOFT, Px.GREEN, 22);
            y += 130;
        }
        float lastY = y;
        if (n > 0) c.drawRect(nx - 3, firstY, nx + 3, lastY, p(d.paid ? Px.GREEN : 0xFFE4E1DA, 0, null, null));
        if (n > 1) c.drawRect(nx - 3, firstY, nx + 3, firstY + (n - 1) * 130, p(Px.GREEN, 0, null, null));
        for (int i = 0; i < n; i++) {
            float yy = firstY + i * 130;
            c.drawCircle(nx, yy, 24, p(Px.GREEN, 0, null, null));
            check(c, nx, yy, 12, 0xFFFFFFFF);
        }
        // last node: balance or fully paid
        if (d.paid) {
            c.drawCircle(nx, lastY, 24, p(Px.GREEN, 0, null, null));
            check(c, nx, lastY, 12, 0xFFFFFFFF);
            c.drawText(T("Full payment received"), nx + 62, lastY + 10, p(Px.GREEN, 34, Px.SEMI, null));
            c.drawText(T("Thank you! Have a great trip."), nx + 62, lastY + 54, p(GREY, 26, Px.REG, null));
        } else {
            c.drawCircle(nx, lastY, 24, p(AMBER, 0, null, null));
            c.drawCircle(nx, lastY, 17, p(0xFFFFFFFF, 0, null, null));
            c.drawText(T("Due ") + StaffData.money(d.due), nx + 62, lastY + 10, p(AMBER, 36, Px.SEMI, null));
            c.drawText(T("Please clear before the tour"), nx + 62, lastY + 54, p(GREY, 26, Px.REG, null));
            pill(c, T("Unpaid"), rr - 80, lastY + 4, AMBER_SOFT, AMBER, 22);
        }
        y = lastY + 130;
        dashes(c, in, rr, y, LINE, 10, 8, 3);
        y += 76;
        y = kv(c, T("Total"), StaffData.money(d.total), in, rr, y, false);
        y = kv(c, T("Received"), StaffData.money(d.got), in, rr, y, false);
        c.drawText(T("Due"), in, y + 4, p(Px.INK, 34, Px.BOLD, null));
        c.drawText(d.due > 0 ? StaffData.money(d.due) : "₹0", rr, y + 4, p(d.paid ? Px.GREEN : Px.RED, 42, Px.DISPLAY, Paint.Align.RIGHT));
        y += 80;
        Bitmap lg = img("staffimg/logo.png");
        if (lg != null) {
            float lh = 84, lw = lh * lg.getWidth() / lg.getHeight();
            c.drawBitmap(lg, null, new RectF(cx - lw / 2, y, cx + lw / 2, y + lh), new Paint(Paint.FILTER_BITMAP_FLAG));
            y += lh + 46;
        }
        c.drawText(d.now + "  ·  sanzaritourism.com", cx, y, p(GREY, 24, Px.REG, Paint.Align.CENTER));
        y += 80;

        int fh = (int) (y + 70);
        Bitmap bm = Bitmap.createBitmap(W, fh, Bitmap.Config.ARGB_8888);
        Canvas o = new Canvas(bm);
        o.drawColor(0xFFF0EFEC);
        // printer slot on top, card with a cut (zig-zag) bottom edge
        o.drawRoundRect(new RectF(L - 20, 70, R + 20, 118), 24, 24, p(Px.INK, 0, null, null));
        Path card = new Path();
        float t = 94, bt = y, tooth = 30, dep = 15;
        card.moveTo(L, t);
        card.lineTo(R, t);
        card.lineTo(R, bt - dep);
        int k = Math.round((R - L) / tooth);
        float st = (R - L) / k;
        for (int i = k; i > 0; i--) { card.lineTo(L + st * i - st / 2, bt); card.lineTo(L + st * (i - 1), bt - dep); }
        card.close();
        for (int i = 3; i >= 1; i--) { o.save(); o.translate(0, i * 5); o.drawPath(card, p(0x0B000000, 0, null, null)); o.restore(); }
        o.drawPath(card, p(0xFFFFFFFF, 0, null, null));
        o.drawBitmap(layer, 0, 0, null);
        layer.recycle();
        return bm;
    }

    static void box(Canvas c, float x, float y, float w, String k, String v, int color) {
        c.drawRoundRect(new RectF(x, y, x + w, y + 150), 26, 26, p(0xFFF6F5F2, 0, null, null));
        c.drawText(k, x + 30, y + 54, p(GREY, 26, Px.MED, null));
        Paint t = p(color, 44, Px.DISPLAY, null);
        t.setLetterSpacing(-0.02f);
        c.drawText(fit(v, t, w - 60), x + 30, y + 114, t);
    }

    // ---------------- 4: orange card ----------------

    static Bitmap orange(D d) {
        float L = 70, R = W - 70, in = 124, cx = W / 2f;
        int est = 2500 + d.pays.size() * 120;
        Bitmap layer = Bitmap.createBitmap(W, est, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(layer);
        float top = 80, headH = 610, rr = R - 54;
        RectF hr = new RectF(L, top, R, top + headH);
        Paint g = new Paint(Paint.ANTI_ALIAS_FLAG);
        g.setShader(new LinearGradient(L, top, R, top + headH, Px.OR_L, Px.OR_D, Shader.TileMode.CLAMP));
        Path hp = new Path();
        hp.addRoundRect(hr, new float[]{48, 48, 48, 48, 0, 0, 0, 0}, Path.Direction.CW);
        c.drawPath(hp, g);
        // soft circles for depth (kept inside the orange block)
        c.save();
        c.clipPath(hp);
        c.drawCircle(R - 60, top + 70, 210, p(0x16FFFFFF, 0, null, null));
        c.drawCircle(L + 40, top + headH - 20, 160, p(0x10FFFFFF, 0, null, null));
        c.restore();
        // logo on a white pill
        Bitmap lg = img("staffimg/logo.png");
        float py = top + 54;
        if (lg != null) {
            float lh = 70, lw = lh * lg.getWidth() / lg.getHeight();
            c.drawRoundRect(new RectF(L + 44, py, L + 44 + lw + 52, py + lh + 30), 50, 50, p(0xFFFFFFFF, 0, null, null));
            c.drawBitmap(lg, null, new RectF(L + 70, py + 15, L + 70 + lw, py + 15 + lh), new Paint(Paint.FILTER_BITMAP_FLAG));
        }
        c.drawText(T("RECEIPT"), R - 48, py + 62, sp(0xFFFFFFFF, 24, Px.SEMI, 0.3f, Paint.Align.RIGHT));
        float y = top + 270;
        c.drawCircle(cx, y, 46, p(0xFFFFFFFF, 0, null, null));
        check(c, cx, y, 22, Px.OR_D);
        y += 112;
        c.drawText(d.paid ? T("Full payment received") : T("Payment received"), cx, y, p(0xF2FFFFFF, 32, Px.MED, Paint.Align.CENTER));
        y += 118;
        Paint big = p(0xFFFFFFFF, 116, Px.DISPLAY, Paint.Align.CENTER);
        big.setLetterSpacing(-0.03f);
        c.drawText(StaffData.money(d.got), cx, y, big);
        y += 58;
        c.drawText(d.tour + "  ·  " + d.date, cx, y, p(0xE0FFFFFF, 28, Px.MED, Paint.Align.CENTER));
        y = top + headH + 100;
        // customer
        Paint nm = p(Px.INK, 48, Px.DISPLAY, null);
        c.drawText(fit(d.name, nm, rr - in), in, y, nm);
        y += 40;
        float chx = in;
        for (String s : new String[]{d.number, d.pax > 0 ? d.pax + T(" pax") : "", d.travel}) {
            if (s == null || s.length() == 0) continue;
            chx = chip(c, s, chx, y) + 14;
        }
        y += 140;
        // progress
        float pct = d.total > 0 ? (float) Math.min(1, d.got / d.total) : (d.paid ? 1 : 0);
        c.drawText(StaffData.money(d.got) + " / " + StaffData.money(d.total), in, y, p(Px.INK, 30, Px.SEMI, null));
        c.drawText(Math.round(pct * 100) + T("% paid"), rr, y, p(Px.OR_TXT, 30, Px.SEMI, Paint.Align.RIGHT));
        y += 30;
        bar(c, in, rr, y, 16, pct, Px.OR, Px.OR_SOFT);
        y += 110;
        // payments
        if (d.pays.isEmpty()) { c.drawText(T("No payments yet"), in, y, p(GREY, 30, Px.REG, null)); y += 90; }
        for (String[] r : d.pays) {
            c.drawCircle(in + 34, y - 10, 34, p(Px.OR_SOFT, 0, null, null));
            c.drawText("₹", in + 34, y + 2, p(Px.OR_TXT, 32, Px.BOLD, Paint.Align.CENTER));
            c.drawText(r[1], in + 92, y - 14, p(Px.INK, 32, Px.SEMI, null));
            c.drawText(r[0], in + 92, y + 26, p(GREY, 26, Px.REG, null));
            c.drawText("+" + r[2], rr, y + 2, p(Px.GREEN, 34, Px.SEMI, Paint.Align.RIGHT));
            y += 112;
        }
        // balance banner
        y += 6;
        c.drawRoundRect(new RectF(in - 14, y, rr + 14, y + 140), 30, 30, p(d.paid ? Px.GREEN_SOFT : AMBER_SOFT, 0, null, null));
        c.drawText(d.paid ? T("Due: ₹0") : T("Due ") + StaffData.money(d.due), in + 18, y + 62, p(d.paid ? Px.GREEN : AMBER, 36, Px.BOLD, null));
        c.drawText(d.paid ? T("Thank you for travelling with Sanzari Tourism") : T("Please clear the due payment before the tour"), in + 18, y + 108, p(d.paid ? 0xFF2E6B47 : 0xFF8A5A2B, 26, Px.REG, null));
        y += 210;
        dashes(c, in, rr, y, LINE, 10, 8, 3);
        y += 66;
        c.drawText(d.now + "  ·  sanzaritourism.com", cx, y, p(GREY, 24, Px.REG, Paint.Align.CENTER));
        y += 70;

        int fh = (int) (y + 90);
        Bitmap bm = Bitmap.createBitmap(W, fh, Bitmap.Config.ARGB_8888);
        Canvas o = new Canvas(bm);
        int bg = 0xFFFFF1E3;
        o.drawColor(bg);
        o.drawRoundRect(new RectF(L, top, R, y + 20), 48, 48, p(0xFFFFFFFF, 0, null, null));
        o.drawRect(L, y + 20 - 48, R, y + 20, p(0xFFFFFFFF, 0, null, null));
        o.drawBitmap(layer, 0, 0, null);
        // scalloped bottom edge
        float r = 20;
        int k = Math.round((R - L) / (r * 3));
        float st = (R - L) / k;
        for (int i = 0; i <= k; i++) o.drawCircle(L + st * i, y + 20, r, p(bg, 0, null, null));
        layer.recycle();
        return bm;
    }

    static float chip(Canvas c, String s, float x, float y) {
        Paint t = p(Px.INK2, 26, Px.MED, null);
        float w = t.measureText(s) + 44;
        c.drawRoundRect(new RectF(x, y, x + w, y + 56), 28, 28, p(0xFFF3F1ED, 0, null, null));
        c.drawText(s, x + 22, y + 38, t);
        return x + w;
    }

    // ---------------- shared drawing ----------------

    static Bitmap img(String path) {
        try {
            InputStream in = Receipt.class.getClassLoader().getResourceAsStream(path);
            if (in == null) return null;
            Bitmap b = BitmapFactory.decodeStream(in);
            in.close();
            return b;
        } catch (Throwable t) { return null; }
    }

    static Bitmap logo() { return img("staffimg/logo.png"); }

    static Paint p(int color, float size, android.graphics.Typeface tf) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(color);
        p.setTextSize(size);
        if (tf != null) p.setTypeface(tf);
        if ("gu".equals(LANG) && Fonts.GU != android.graphics.Typeface.DEFAULT) {
            // Gujarati receipts use Hind Vadodara (it has Latin too); heavier weights get a light fake bold
            p.setTypeface(Fonts.GU);
            if (tf == Px.BOLD || tf == Px.SEMI) p.setFakeBoldText(true);
        }
        return p;
    }

    static Paint p(int color, float size, android.graphics.Typeface tf, Paint.Align a) {
        Paint p = p(color, size, tf);
        if (a != null) p.setTextAlign(a);
        return p;
    }

    /** Spaced capitals label. */
    static Paint sp(int color, float size, android.graphics.Typeface tf, float spacing, Paint.Align a) {
        Paint p = p(color, size, tf, a);
        p.setLetterSpacing("en".equals(LANG) || "hl".equals(LANG) ? spacing : 0);   // spacing breaks Indian scripts
        return p;
    }

    /** Rounded status pill centred on cx. */
    static void pill(Canvas c, String s, float cx, float y, int bg, int fg, float size) {
        Paint t = sp(fg, size, Px.BOLD, 0.12f, Paint.Align.CENTER);
        float w = t.measureText(s) + size * 2.2f, h = size * 2.3f;
        c.drawRoundRect(new RectF(cx - w / 2, y - h / 2, cx + w / 2, y + h / 2), h / 2, h / 2, p(bg, 0, null, null));
        c.drawText(s, cx, y + size * 0.36f, t);
    }

    static void bar(Canvas c, float l, float r, float y, float h, float pct, int fg, int track) {
        c.drawRoundRect(new RectF(l, y, r, y + h), h / 2, h / 2, p(track, 0, null, null));
        if (pct > 0) c.drawRoundRect(new RectF(l, y, l + Math.max(h, (r - l) * pct), y + h), h / 2, h / 2, p(fg, 0, null, null));
    }

    /** Check mark (two strokes) centred on x,y. */
    static void check(Canvas c, float x, float y, float s, int color) {
        Paint k = p(color, 0, null, null);
        k.setStyle(Paint.Style.STROKE);
        k.setStrokeWidth(s * 0.38f);
        k.setStrokeCap(Paint.Cap.ROUND);
        k.setStrokeJoin(Paint.Join.ROUND);
        Path pa = new Path();
        pa.moveTo(x - s * 0.9f, y + s * 0.05f);
        pa.lineTo(x - s * 0.25f, y + s * 0.7f);
        pa.lineTo(x + s * 0.95f, y - s * 0.6f);
        c.drawPath(pa, k);
    }

    static void dots(Canvas c, float l, float r, float y) { dashes(c, l, r, y, 0xFFD9D5CD, 14, 12, 3); }

    static void dashes(Canvas c, float l, float r, float y, int color, float on, float off, float h) {
        Paint d = p(color, 0, null, null);
        for (float x = l; x < r; x += on + off) c.drawRect(x, y, Math.min(x + on, r), y + h, d);
    }

    /** Decorative barcode, always the same for the same booking. */
    static void barcode(Canvas c, float x, float y, float w, float h, String seed) {
        java.util.Random rnd = new java.util.Random(seed == null ? 7 : seed.hashCode());
        Paint k = p(Px.INK, 0, null, null);
        float cx = x;
        while (cx < x + w) {
            float bw = 3 + rnd.nextInt(3) * 3;
            if (cx + bw > x + w) break;
            c.drawRect(cx, y, cx + bw, y + h, k);
            cx += bw + 3 + rnd.nextInt(3) * 3;
        }
    }

    static String fit(String s, Paint p, float max) {
        if (s == null) return "";
        if (p.measureText(s) <= max) return s;
        while (s.length() > 3 && p.measureText(s + "…") > max) s = s.substring(0, s.length() - 1);
        return s + "…";
    }

    /** Saves the image to Pictures/Sanzari and returns a shareable content Uri. */
    static Uri save(Context ctx, Bitmap bm, String name) throws Exception {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DISPLAY_NAME, name + ".png");
            v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
            v.put("relative_path", "Pictures/Sanzari");
            Uri u = ctx.getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new Exception("save failed");
            OutputStream out = ctx.getContentResolver().openOutputStream(u);
            bm.compress(Bitmap.CompressFormat.PNG, 100, out);
            out.close();
            return u;
        }
        String s = MediaStore.Images.Media.insertImage(ctx.getContentResolver(), bm, name, "Sanzari receipt");
        if (s == null) throw new Exception("save failed");
        return Uri.parse(s);
    }
}
