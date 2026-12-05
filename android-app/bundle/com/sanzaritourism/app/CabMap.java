package com.sanzaritourism.app;

import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.view.View;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Small live map from OpenStreetMap tiles (no API key): the cab marker and, optionally, the
 * customer's pickup pin. Zooms to fit both. Tap opens Google Maps at the cab.
 */
public class CabMap extends View {
    static final ExecutorService POOL = Executors.newFixedThreadPool(3);
    static final Handler MAIN = new Handler(Looper.getMainLooper());
    static final Map<String, Bitmap> TILES = new HashMap<String, Bitmap>();
    final Set<String> loading = new HashSet<String>();
    final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

    double carLat, carLng, pinLat, pinLng;
    boolean hasCar, hasPin;
    String carLabel, pinLabel = "Pickup";
    final float density;

    public CabMap(Context c) {
        super(c);
        density = c.getResources().getDisplayMetrics().density;
        setOnClickListener(new OnClickListener() {
            public void onClick(View v) {
                if (!hasCar && !hasPin) return;
                double la = hasCar ? carLat : pinLat, lo = hasCar ? carLng : pinLng;
                try {
                    getContext().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:" + la + "," + lo + "?q=" + la + "," + lo))
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (Exception ignored) {}
            }
        });
    }

    public void setCar(double lat, double lng, String label) { carLat = lat; carLng = lng; hasCar = lat != 0 || lng != 0; carLabel = label; invalidate(); }
    public void setPin(double lat, double lng, String label) { pinLat = lat; pinLng = lng; hasPin = lat != 0 || lng != 0; if (label != null) pinLabel = label; invalidate(); }

    static double tx(double lng, int z) { return (lng + 180) / 360 * (1 << z); }
    static double ty(double lat, int z) {
        double r = Math.toRadians(lat);
        return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * (1 << z);
    }

    @Override
    protected void onDraw(Canvas c) {
        int w = getWidth(), h = getHeight();
        p.setColor(0xFFEFF3EC);
        c.drawRect(0, 0, w, h, p);
        if (!hasCar && !hasPin) return;
        float ts = 256 * density * 0.8f; // on-screen tile size
        double cLat = hasCar ? carLat : pinLat, cLng = hasCar ? carLng : pinLng;
        int z = 14;
        if (hasCar && hasPin) {
            cLat = (carLat + pinLat) / 2;
            cLng = (carLng + pinLng) / 2;
            for (z = 15; z > 4; z--) {
                double dx = Math.abs(tx(carLng, z) - tx(pinLng, z)) * ts, dy = Math.abs(ty(carLat, z) - ty(pinLat, z)) * ts;
                if (dx < w * 0.7 && dy < h * 0.65) break;
            }
        }
        double cx = tx(cLng, z), cy = ty(cLat, z);
        int x0 = (int) Math.floor(cx - w / 2.0 / ts), x1 = (int) Math.floor(cx + w / 2.0 / ts);
        int y0 = (int) Math.floor(cy - h / 2.0 / ts), y1 = (int) Math.floor(cy + h / 2.0 / ts);
        int n = 1 << z;
        for (int x = x0; x <= x1; x++) for (int y = y0; y <= y1; y++) {
            if (y < 0 || y >= n) continue;
            int xx = ((x % n) + n) % n;
            Bitmap b = tile(z, xx, y);
            float left = (float) ((x - cx) * ts + w / 2.0), top = (float) ((y - cy) * ts + h / 2.0);
            if (b != null) c.drawBitmap(b, null, new RectF(left, top, left + ts, top + ts), p);
        }
        float d = density;
        if (hasPin) {
            float px = (float) ((tx(pinLng, z) - cx) * ts + w / 2.0), py = (float) ((ty(pinLat, z) - cy) * ts + h / 2.0);
            p.setColor(0x332563EB); c.drawCircle(px, py, 14 * d, p);
            p.setColor(Color.WHITE); c.drawCircle(px, py, 8 * d, p);
            p.setColor(0xFF2563EB); c.drawCircle(px, py, 6 * d, p);
            label(c, pinLabel, px, py + 26 * d, 0xFF1E3A8A);
        }
        if (hasCar) {
            float px = (float) ((tx(carLng, z) - cx) * ts + w / 2.0), py = (float) ((ty(carLat, z) - cy) * ts + h / 2.0);
            p.setColor(0x33035E43); c.drawCircle(px, py, 22 * d, p);
            p.setColor(Color.WHITE); c.drawCircle(px, py, 14 * d, p);
            p.setColor(MainScreen.BRAND_GREEN); c.drawCircle(px, py, 11.5f * d, p);
            p.setColor(Color.WHITE); p.setTextSize(12 * d); p.setTextAlign(Paint.Align.CENTER);
            c.drawText("🚕", px, py + 4 * d, p);
            if (carLabel != null && carLabel.length() > 0) label(c, carLabel, px, py - 26 * d, 0xFF111827);
        }
        p.setTextAlign(Paint.Align.RIGHT);
        p.setTextSize(9 * d);
        p.setColor(0xCCFFFFFF);
        float aw = p.measureText("© OpenStreetMap");
        c.drawRect(w - aw - 8 * d, h - 14 * d, w, h, p);
        p.setColor(0xFF4B5563);
        c.drawText("© OpenStreetMap", w - 4 * d, h - 4 * d, p);
        p.setTextAlign(Paint.Align.LEFT);
    }

    void label(Canvas c, String s, float x, float cy, int bg) {
        float d = density;
        p.setTextSize(10.5f * d);
        p.setTypeface(U.BOLD);
        float tw = p.measureText(s) + 14 * d;
        p.setColor(bg);
        c.drawRoundRect(new RectF(x - tw / 2, cy - 10 * d, x + tw / 2, cy + 10 * d), 10 * d, 10 * d, p);
        p.setColor(Color.WHITE);
        p.setTextAlign(Paint.Align.CENTER);
        c.drawText(s, x, cy + 4 * d, p);
        p.setTextAlign(Paint.Align.LEFT);
    }

    Bitmap tile(final int z, final int x, final int y) {
        final String key = z + "/" + x + "/" + y;
        synchronized (TILES) { Bitmap b = TILES.get(key); if (b != null) return b; }
        if (Fire.disabled || loading.contains(key)) return null;
        loading.add(key);
        final Context app = getContext().getApplicationContext();
        POOL.execute(new Runnable() {
            public void run() {
                Bitmap b = Img.fetch(app, "https://tile.openstreetmap.org/" + key + ".png", 256);
                if (b != null) synchronized (TILES) { if (TILES.size() > 80) TILES.clear(); TILES.put(key, b); }
                MAIN.post(new Runnable() { public void run() { loading.remove(key); invalidate(); } });
            }
        });
        return null;
    }
}
