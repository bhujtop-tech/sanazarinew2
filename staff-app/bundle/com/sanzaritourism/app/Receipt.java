package com.sanzaritourism.app;

import android.content.ContentValues;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;

/** Branded payment receipt image for one booking (shared on WhatsApp). Never changes any data. */
final class Receipt {
    private Receipt() {}

    static final int W = 1080;

    static Bitmap logo() {
        try {
            InputStream in = Receipt.class.getClassLoader().getResourceAsStream("staffimg/logo.png");
            if (in == null) return null;
            Bitmap b = BitmapFactory.decodeStream(in);
            in.close();
            return b;
        } catch (Throwable t) { return null; }
    }

    static String travel(JSONObject b) {
        String c = StaffData.str(b, "travelClass").toLowerCase(Locale.US);
        if (c.contains("flight")) return "Flight";
        if (c.contains("sleeper") || c.contains("non")) return "Non-AC";
        return c.length() > 0 ? "AC" : "";
    }

    static Paint p(int color, float size, android.graphics.Typeface tf) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(color);
        p.setTextSize(size);
        if (tf != null) p.setTypeface(tf);
        return p;
    }

    /** Draws the receipt. Height grows with the number of payments. */
    static Bitmap draw(JSONObject b) {
        JSONArray h = b.optJSONArray("paymentHistory");
        int rows = h == null ? 0 : h.length();
        double total = StaffData.num(b, "totalAmount"), got = StaffData.paid(b), due = StaffData.due(b);
        boolean adv = rows == 0 && got > 0;
        int nRows = Math.max(1, rows + (adv ? 1 : 0));
        int H = 1700 + nRows * 92;
        Bitmap layer = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(layer);
        // logo
        Bitmap lg = logo();
        float y = 110;
        if (lg != null) {
            float lw = 380, lh = lw * lg.getHeight() / lg.getWidth();
            c.drawBitmap(lg, null, new RectF((W - lw) / 2, y, (W + lw) / 2, y + lh), new Paint(Paint.FILTER_BITMAP_FLAG));
            y += lh + 40;
        } else y += 140;
        Paint lab = p(0xFF8D8A83, 28, Px.SEMI);
        lab.setLetterSpacing(0.18f);
        lab.setTextAlign(Paint.Align.CENTER);
        c.drawText("PAYMENT RECEIPT", W / 2f, y, lab);
        y += 46;
        Paint dt = p(0xFFB0ACA4, 26, Px.REG);
        dt.setTextAlign(Paint.Align.CENTER);
        c.drawText(new java.text.SimpleDateFormat("d MMM yyyy, h:mm a", Locale.US).format(new java.util.Date()), W / 2f, y, dt);
        y += 40;
        // dashed divider
        dash(c, y);
        y += 70;
        Paint small = p(0xFF8D8A83, 30, Px.REG);
        c.drawText("Customer", 110, y, small);
        y += 62;
        Paint name = p(Px.INK, 56, Px.DISPLAY);
        c.drawText(fit(StaffPages.cap(StaffData.str(b, "customerName")), name, W - 220), 110, y, name);
        y += 54;
        String tr = travel(b);
        String meta = StaffData.str(b, "bookingNumber") + "  ·  " + StaffData.nice(StaffData.str(b, "tourDate")) + "  ·  "
                + StaffKit.pax(b) + " pax" + (tr.length() > 0 ? "  ·  " + tr : "");
        c.drawText(fit(meta, small, W - 220), 110, y, small);
        y += 36;
        String dest = StaffKit.shortDest(StaffData.str(b, "destination"));
        if (dest.length() > 0) { c.drawText(dest.toLowerCase(Locale.US).contains("tour") ? dest : dest + " Tour", 110, y + 8, small); y += 44; }
        y += 30;
        // payments table
        Paint head = p(0xFF8D8A83, 26, Px.SEMI);
        head.setLetterSpacing(0.1f);
        c.drawText("DATE", 110, y, head);
        c.drawText("MODE", 400, y, head);
        Paint headR = p(0xFF8D8A83, 26, Px.SEMI);
        headR.setLetterSpacing(0.1f);
        headR.setTextAlign(Paint.Align.RIGHT);
        c.drawText("AMOUNT", W - 110, y, headR);
        y += 24;
        Paint ln = p(0xFFEEECE8, 0, null);
        c.drawRect(110, y, W - 110, y + 2, ln);
        y += 64;
        Paint row = p(Px.INK, 32, Px.MED);
        Paint rowR = p(Px.GREEN, 34, Px.SEMI);
        rowR.setTextAlign(Paint.Align.RIGHT);
        if (adv) {
            c.drawText(StaffData.nice(StaffData.day(StaffData.str(b, "createdAt"))), 110, y, row);
            c.drawText("Advance", 400, y, row);
            c.drawText(StaffData.money(got), W - 110, y, rowR);
            y += 92;
        }
        for (int i = 0; i < rows; i++) {
            JSONObject x = h.optJSONObject(i);
            if (x == null) continue;
            c.drawText(StaffData.nice(StaffData.day(StaffData.str(x, "date"))), 110, y, row);
            String md = StaffData.str(x, "paymentMode");
            c.drawText(md.length() > 0 ? md : "Payment", 400, y, row);
            c.drawText(StaffData.money(StaffData.num(x, "amount")), W - 110, y, rowR);
            y += 92;
        }
        if (rows == 0 && !adv) { c.drawText("Abhi koi payment nahi", 110, y, small); y += 92; }
        // totals box
        y += 4;
        Paint box = p(0xFFFAFAF8, 0, null);
        c.drawRoundRect(new RectF(96, y, W - 96, y + 236), 28, 28, box);
        float ty = y + 66;
        Paint tl = p(0xFF55524B, 32, Px.REG);
        Paint tv = p(Px.INK, 36, Px.SEMI);
        tv.setTextAlign(Paint.Align.RIGHT);
        c.drawText("Total", 130, ty, tl);
        c.drawText(StaffData.money(total), W - 130, ty, tv);
        ty += 70;
        c.drawText("Mila (received)", 130, ty, tl);
        Paint tg = p(Px.GREEN, 36, Px.SEMI);
        tg.setTextAlign(Paint.Align.RIGHT);
        c.drawText(StaffData.money(got), W - 130, ty, tg);
        ty += 70;
        c.drawText("Baaki", 130, ty, p(Px.INK, 34, Px.SEMI));
        Paint td = p(due > 0 ? Px.RED : Px.GREEN, 40, Px.DISPLAY);
        td.setTextAlign(Paint.Align.RIGHT);
        c.drawText(due > 0 ? StaffData.money(due) : "₹0", W - 130, ty, td);
        y += 236 + 40;
        // status banner
        boolean paid = due <= 0.5;
        Paint ban = p(paid ? 0xFFE3F1E7 : 0xFFFDF0E3, 0, null);
        c.drawRoundRect(new RectF(96, y, W - 96, y + 170), 28, 28, ban);
        Paint b1 = p(paid ? Px.GREEN : 0xFFB4560A, 38, Px.BOLD);
        b1.setTextAlign(Paint.Align.CENTER);
        Paint b2 = p(paid ? 0xFF2E6B47 : 0xFF8A5A2B, 29, Px.REG);
        b2.setTextAlign(Paint.Align.CENTER);
        if (paid) {
            c.drawText("Poora payment mil gaya. Thank you!", W / 2f, y + 72, b1);
            c.drawText("Sanzari Tourism ke saath safar ke liye shukriya", W / 2f, y + 124, b2);
        } else {
            c.drawText("Baaki " + StaffData.money(due) + " jaldi clear karein", W / 2f, y + 72, b1);
            c.drawText("Tour se pehle baaki payment clear karne ki request hai", W / 2f, y + 124, b2);
        }
        y += 170 + 56;
        Paint ft = p(0xFF8D8A83, 26, Px.REG);
        ft.setTextAlign(Paint.Align.CENTER);
        c.drawText("Sanzari Tourism  ·  sanzaritourism.com", W / 2f, y, ft);
        int fh = (int) (y + 90);
        Bitmap bm = Bitmap.createBitmap(W, fh, Bitmap.Config.ARGB_8888);
        Canvas o = new Canvas(bm);
        o.drawColor(0xFFF4F1EC);
        RectF cr = new RectF(48, 48, W - 48, fh - 40);
        o.drawRoundRect(cr, 48, 48, p(Color.WHITE, 0, null));
        o.save();
        android.graphics.Path clip = new android.graphics.Path();
        clip.addRoundRect(cr, 48, 48, android.graphics.Path.Direction.CW);
        o.clipPath(clip);
        o.drawRect(48, 48, W - 48, 64, p(Px.OR, 0, null));
        o.restore();
        o.drawBitmap(layer, 0, 0, null);
        layer.recycle();
        return bm;
    }

    static void dash(Canvas c, float y) {
        Paint d = p(0xFFE2DED7, 0, null);
        for (float x = 110; x < W - 110; x += 28) c.drawRect(x, y, Math.min(x + 14, W - 110), y + 3, d);
    }

    static String fit(String s, Paint p, float max) {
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
