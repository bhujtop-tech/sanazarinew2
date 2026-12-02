package com.sanzaritourism.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Handler;
import android.os.Looper;
import android.util.LruCache;
import android.widget.ImageView;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Tiny image loader: memory + disk cache, "asset:" or https URLs, downsampled to the view size. */
public final class Img {
    private static final ExecutorService POOL = Executors.newFixedThreadPool(4);
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final LruCache<String, Bitmap> MEM = new LruCache<String, Bitmap>(
            (int) Math.min(Runtime.getRuntime().maxMemory() / 6, 48L * 1024 * 1024)) {
        @Override protected int sizeOf(String k, Bitmap b) { return b.getByteCount(); }
    };

    private Img() {}

    public static void load(final ImageView iv, final String src, final int maxPx) {
        if (src == null || src.length() == 0) return;
        final String key = src + "@" + maxPx;
        iv.setTag(key);
        Bitmap cached = MEM.get(key);
        if (cached != null) { iv.setImageBitmap(cached); return; }
        final Context app = iv.getContext().getApplicationContext();
        POOL.execute(new Runnable() {
            public void run() {
                final Bitmap b = fetch(app, src, maxPx);
                if (b == null) return;
                MEM.put(key, b);
                MAIN.post(new Runnable() {
                    public void run() {
                        if (key.equals(iv.getTag())) {
                            iv.setAlpha(0f);
                            iv.setImageBitmap(b);
                            iv.animate().alpha(1f).setDuration(220).start();
                        }
                    }
                });
            }
        });
    }

    static Bitmap fetch(Context c, String src, int maxPx) {
        try {
            byte[] data;
            if (src.startsWith("asset:")) {
                data = readAll(c.getAssets().open(src.substring(6)));
            } else if (src.startsWith("fs:")) {
                // photo uploaded from the admin panel, kept in Firestore (appImages/<id>, base64 JPEG)
                File f = new File(c.getCacheDir(), "img_" + md5(src));
                if (f.exists()) data = readAll(new FileInputStream(f));
                else {
                    org.json.JSONObject d = Fire.getDoc("appImages/" + src.substring(3));
                    if (d == null) return null;
                    data = android.util.Base64.decode(d.optString("data"), android.util.Base64.DEFAULT);
                    try { FileOutputStream o = new FileOutputStream(f); o.write(data); o.close(); } catch (Exception ignored) {}
                }
            } else {
                File f = new File(c.getCacheDir(), "img_" + md5(src));
                if (f.exists()) {
                    data = readAll(new FileInputStream(f));
                } else {
                    HttpURLConnection con = (HttpURLConnection) new URL(src).openConnection();
                    con.setConnectTimeout(12000);
                    con.setReadTimeout(20000);
                    con.setInstanceFollowRedirects(true);
                    con.setRequestProperty("User-Agent", "SanzariApp/2.0 (Android)");
                    if (con.getResponseCode() >= 400) return null;
                    data = readAll(con.getInputStream());
                    try { FileOutputStream o = new FileOutputStream(f); o.write(data); o.close(); } catch (Exception ignored) {}
                }
            }
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(data, 0, data.length, o);
            int sample = 1;
            while (Math.max(o.outWidth, o.outHeight) / (sample * 2) >= maxPx) sample *= 2;
            BitmapFactory.Options o2 = new BitmapFactory.Options();
            o2.inSampleSize = sample;
            return BitmapFactory.decodeByteArray(data, 0, data.length, o2);
        } catch (Throwable t) {
            return null;
        }
    }

    static byte[] readAll(InputStream in) throws java.io.IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        in.close();
        return out.toByteArray();
    }

    static String md5(String s) {
        try {
            byte[] d = MessageDigest.getInstance("MD5").digest(s.getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder();
            for (byte b : d) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            return String.valueOf(s.hashCode());
        }
    }
}
