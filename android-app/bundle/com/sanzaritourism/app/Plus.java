package com.sanzaritourism.app;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.RectF;
import android.graphics.drawable.Drawable;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Seats from the CRM, office notifications, itinerary PDF and small drawn icons. */
public final class Plus {
    private Plus() {}

    static final Handler UI = new Handler(Looper.getMainLooper());
    static final String SITE = "https://www.sanzaritourism.com";
    public static final String ITINERARY_PDF = SITE + "/downloads/kashmir-itinerary-2026.pdf";
    public static final String[] ITINERARY_PAGES = {
            SITE + "/itinerary/kashmir-2026-p1.jpg", SITE + "/itinerary/kashmir-2026-p2.jpg",
            SITE + "/itinerary/kashmir-2026-p3.jpg", SITE + "/itinerary/kashmir-2026-p4.jpg"};

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("sanzari_live", Context.MODE_PRIVATE); }

    // ---------------- seats (CRM tourBatches, read only) ----------------

    /** departure date (yyyy-MM-dd) -> {booked, total} */
    static final Map<String, int[]> SEATS = new HashMap<String, int[]>();
    static boolean seatsLoaded;
    static long seatsAt;

    static void parseSeats(String raw) {
        try {
            JSONArray a = new JSONArray(raw);
            SEATS.clear();
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                String d = o.optString("departureDate");
                if (d.length() < 10) continue;
                int booked = num(o.opt("bookedSeats")), total = num(o.opt("totalSeats"));
                if (total <= 0) continue;
                int[] old = SEATS.get(d.substring(0, 10));
                if (old != null) { booked += old[0]; total += old[1]; }
                SEATS.put(d.substring(0, 10), new int[]{booked, total});
            }
            seatsLoaded = true;
        } catch (Exception ignored) {}
    }

    static int num(Object v) {
        if (v == null) return 0;
        try { return (int) Math.round(Double.parseDouble(String.valueOf(v).trim())); } catch (Exception e) { return 0; }
    }

    /** Seats for a departure, or null if the office has not set them. */
    public static int[] seats(Context c, String iso) {
        if (!seatsLoaded) parseSeats(prefs(c).getString("seats_json", "[]"));
        return SEATS.get(iso);
    }

    /** Refresh seat counts from the CRM in the background (at most once a minute), then run done on the UI. */
    public static void loadSeats(final Context c, final Runnable done) {
        if (System.currentTimeMillis() - seatsAt < 60000) return;
        seatsAt = System.currentTimeMillis();
        new Thread(new Runnable() {
            public void run() {
                try {
                    List<JSONObject> docs = Fire.crmDocs("tourBatches");
                    JSONArray a = new JSONArray();
                    for (JSONObject o : docs) {
                        a.put(new JSONObject().put("departureDate", o.optString("departureDate"))
                                .put("bookedSeats", o.opt("bookedSeats")).put("totalSeats", o.opt("totalSeats")));
                    }
                    final String raw = a.toString();
                    prefs(c).edit().putString("seats_json", raw).apply();
                    UI.post(new Runnable() { public void run() { parseSeats(raw); if (done != null) done.run(); } });
                } catch (Throwable ignored) {}
            }
        }).start();
    }

    /** "12 / 30 seats booked" with a progress bar. Returns null when there is no seat data. */
    public static View seatBar(Context c, String iso, boolean compact) {
        int[] s = seats(c, iso);
        if (s == null) return null;
        int booked = s[0], total = s[1], left = Math.max(0, total - booked);
        boolean full = left == 0;
        int color = full ? 0xFFDC2626 : left <= 5 ? MainScreen.SAFFRON : U.GREEN;
        LinearLayout box = U.col(c);
        LinearLayout top = U.row(c);
        top.setGravity(Gravity.CENTER_VERTICAL);
        TextView a = U.text(c, L.f("%d/%d booked", Math.min(booked, total), total), compact ? 11 : 12.5f, U.INK, U.BOLD);
        a.setSingleLine(true);
        top.addView(a, new LinearLayout.LayoutParams(0, -2, 1));
        TextView b = U.text(c, full ? "Full" : L.f("%d left", left), compact ? 11 : 12.5f, color, U.BOLD);
        b.setSingleLine(true);
        top.addView(b);
        box.addView(top);
        box.addView(new Bar(c, Math.min(1f, booked / (float) total), color), new LinearLayout.LayoutParams(-1, U.dp(c, compact ? 6 : 8)));
        ((LinearLayout.LayoutParams) box.getChildAt(1).getLayoutParams()).topMargin = U.dp(c, 5);
        return box;
    }

    /** Rounded progress bar. */
    static class Bar extends View {
        final float value; final int color; final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); final RectF r = new RectF();
        Bar(Context c, float value, int color) { super(c); this.value = value; this.color = color; }
        @Override protected void onDraw(Canvas cv) {
            float h = getHeight(), w = getWidth();
            p.setColor(0xFFE9ECE6);
            r.set(0, 0, w, h);
            cv.drawRoundRect(r, h / 2, h / 2, p);
            p.setColor(color);
            r.set(0, 0, Math.max(h, w * value), h);
            if (value > 0) cv.drawRoundRect(r, h / 2, h / 2, p);
        }
    }

    /** Whole days from today (00:00) to the date: 0 = today, 1 = tomorrow. */
    public static int daysTo(Date d) {
        Calendar t = Calendar.getInstance();
        t.set(Calendar.HOUR_OF_DAY, 0); t.set(Calendar.MINUTE, 0); t.set(Calendar.SECOND, 0); t.set(Calendar.MILLISECOND, 0);
        return (int) Math.round((d.getTime() - t.getTimeInMillis()) / 86400000.0);
    }

    // ---------------- notifications (Firestore "notifications", sent from admin) ----------------

    public static class Note { public String id, title, text; public long time; }

    public static List<Note> notes(Context c) {
        List<Note> out = new ArrayList<Note>();
        try {
            JSONArray a = new JSONArray(prefs(c).getString("notes_json", "[]"));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                Note n = new Note();
                n.id = o.optString("id"); n.title = o.optString("title"); n.text = o.optString("text"); n.time = o.optLong("time");
                out.add(n);
            }
        } catch (Exception ignored) {}
        return out;
    }

    public static int unread(Context c) {
        long seen = prefs(c).getLong("notes_seen", 0);
        int n = 0;
        for (Note x : notes(c)) if (x.time > seen) n++;
        return n;
    }

    public static void markRead(Context c) {
        List<Note> l = notes(c);
        long max = prefs(c).getLong("notes_seen", 0);
        for (Note x : l) max = Math.max(max, x.time);
        prefs(c).edit().putLong("notes_seen", max).apply();
    }

    /** Fetch the latest office notifications, then run done on the UI thread. */
    public static void loadNotes(final Context c, final Runnable done) {
        new Thread(new Runnable() {
            public void run() {
                try {
                    String raw = Fire.notificationsRaw();
                    JSONArray docs = new JSONObject(raw).optJSONArray("documents");
                    JSONArray out = new JSONArray();
                    java.text.SimpleDateFormat iso = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", java.util.Locale.US);
                    iso.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
                    for (int i = 0; docs != null && i < docs.length(); i++) {
                        JSONObject d = docs.getJSONObject(i);
                        JSONObject f = Fire.plain(d.optJSONObject("fields"));
                        String ts = f.optString("timestamp", f.optString("createdAt", d.optString("createTime")));
                        long t = 0;
                        try { t = iso.parse(ts.length() >= 19 ? ts.substring(0, 19) : ts).getTime(); } catch (Exception ignored) {}
                        String name = d.optString("name");
                        out.put(new JSONObject().put("id", name.substring(name.lastIndexOf('/') + 1))
                                .put("title", f.optString("title")).put("text", f.optString("description")).put("time", t));
                    }
                    // newest first
                    List<JSONObject> l = new ArrayList<JSONObject>();
                    for (int i = 0; i < out.length(); i++) l.add(out.getJSONObject(i));
                    java.util.Collections.sort(l, new java.util.Comparator<JSONObject>() {
                        public int compare(JSONObject a, JSONObject b) { return Long.compare(b.optLong("time"), a.optLong("time")); }
                    });
                    JSONArray sorted = new JSONArray();
                    for (int i = 0; i < l.size() && i < 40; i++) sorted.put(l.get(i));
                    SharedPreferences p = prefs(c);
                    // first launch: older notes count as read, so the badge only shows new ones
                    if (!p.contains("notes_seen")) p.edit().putLong("notes_seen", l.isEmpty() ? 1 : l.get(0).optLong("time")).apply();
                    p.edit().putString("notes_json", sorted.toString()).apply();
                    if (done != null) UI.post(done);
                } catch (Throwable ignored) {}
            }
        }).start();
    }

    public static String ago(long t) {
        long s = Math.max(0, (System.currentTimeMillis() - t) / 1000);
        if (s < 3600) return L.f("%d min ago", Math.max(1, s / 60));
        if (s < 86400) return L.f("%d hours ago", s / 3600);
        if (s < 86400 * 30) return L.f("%d days ago", s / 86400);
        return new java.text.SimpleDateFormat("d MMM yyyy", java.util.Locale.ENGLISH).format(new Date(t));
    }

    // ---------------- downloads ----------------

    public static void download(Activity a, String url, String file, String title) {
        Ga.event(a, url.equals(ITINERARY_PDF) ? "itinerary_download" : "file_download", "file_name", file);
        try {
            android.app.DownloadManager dm = (android.app.DownloadManager) a.getSystemService(Context.DOWNLOAD_SERVICE);
            android.app.DownloadManager.Request r = new android.app.DownloadManager.Request(android.net.Uri.parse(url));
            r.setTitle(title);
            r.setMimeType("application/pdf");
            r.setNotificationVisibility(android.app.DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            r.setDestinationInExternalPublicDir(android.os.Environment.DIRECTORY_DOWNLOADS, file);
            dm.enqueue(r);
            Toast.makeText(a, L.t("Download shuru. Notification se khol sakte ho."), Toast.LENGTH_LONG).show();
        } catch (Throwable e) {
            U.open(a, url);
        }
    }

    // ---------------- drawn icons (no new resources needed) ----------------

    /** Bell icon. */
    public static class Bell extends Drawable {
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        public Bell(int color) { p.setColor(color); p.setStyle(Paint.Style.FILL); }
        @Override public void draw(Canvas c) {
            float w = getBounds().width(), h = getBounds().height();
            c.save();
            c.translate(getBounds().left, getBounds().top);
            Path b = new Path();
            b.moveTo(w * 0.5f, h * 0.12f);
            b.cubicTo(w * 0.27f, h * 0.12f, w * 0.22f, h * 0.32f, w * 0.22f, h * 0.48f);
            b.lineTo(w * 0.22f, h * 0.64f);
            b.lineTo(w * 0.12f, h * 0.76f);
            b.lineTo(w * 0.88f, h * 0.76f);
            b.lineTo(w * 0.78f, h * 0.64f);
            b.lineTo(w * 0.78f, h * 0.48f);
            b.cubicTo(w * 0.78f, h * 0.32f, w * 0.73f, h * 0.12f, w * 0.5f, h * 0.12f);
            b.close();
            c.drawPath(b, p);
            c.drawCircle(w * 0.5f, h * 0.86f, w * 0.1f, p);
            c.drawCircle(w * 0.5f, h * 0.1f, w * 0.06f, p);
            c.restore();
        }
        @Override public void setAlpha(int a) { p.setAlpha(a); }
        @Override public void setColorFilter(ColorFilter cf) { p.setColorFilter(cf); }
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }

    /** Three-line menu icon. */
    public static class Menu extends Drawable {
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        public Menu(int color) { p.setColor(color); p.setStrokeCap(Paint.Cap.ROUND); }
        @Override public void draw(Canvas c) {
            float w = getBounds().width(), h = getBounds().height();
            p.setStrokeWidth(h * 0.11f);
            float l = getBounds().left + w * 0.16f, r = getBounds().left + w * 0.84f, t = getBounds().top;
            c.drawLine(l, t + h * 0.26f, r, t + h * 0.26f, p);
            c.drawLine(l, t + h * 0.5f, r - w * 0.18f, t + h * 0.5f, p);
            c.drawLine(l, t + h * 0.74f, r, t + h * 0.74f, p);
        }
        @Override public void setAlpha(int a) { p.setAlpha(a); }
        @Override public void setColorFilter(ColorFilter cf) { p.setColorFilter(cf); }
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }

    /** Plus sign icon. */
    public static class Cross extends Drawable {
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        public Cross(int color) { p.setColor(color); p.setStrokeCap(Paint.Cap.ROUND); }
        @Override public void draw(Canvas c) {
            float w = getBounds().width(), h = getBounds().height(), l = getBounds().left, t = getBounds().top;
            p.setStrokeWidth(w * 0.1f);
            c.drawLine(l + w * 0.18f, t + h * 0.5f, l + w * 0.82f, t + h * 0.5f, p);
            c.drawLine(l + w * 0.5f, t + h * 0.18f, l + w * 0.5f, t + h * 0.82f, p);
        }
        @Override public void setAlpha(int a) { p.setAlpha(a); }
        @Override public void setColorFilter(ColorFilter cf) { p.setColorFilter(cf); }
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }

    /** Round icon button with a drawn icon and an optional red badge. */
    public static FrameLayout iconButton(Context c, Drawable icon, int bg, int badge, View.OnClickListener l) {
        FrameLayout f = new FrameLayout(c);
        f.setBackground(U.ripple(U.round(bg, U.dp(c, 22)), 0x33000000));
        View iv = new View(c);
        iv.setBackground(icon);
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(U.dp(c, 22), U.dp(c, 22));
        p.gravity = Gravity.CENTER;
        f.addView(iv, p);
        if (badge > 0) {
            TextView b = U.text(c, badge > 9 ? "9+" : String.valueOf(badge), 9.5f, 0xFFFFFFFF, U.BOLD);
            b.setGravity(Gravity.CENTER);
            b.setIncludeFontPadding(false);
            b.setBackground(U.roundStroke(0xFFDC2626, U.dp(c, 9), U.dp(c, 2), 0xFFFFFFFF));
            FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(U.dp(c, 18), U.dp(c, 18));
            bp.gravity = Gravity.TOP | Gravity.END;
            f.addView(b, bp);
        }
        f.setOnClickListener(l);
        f.setLayoutParams(new LinearLayout.LayoutParams(U.dp(c, 42), U.dp(c, 42)));
        return f;
    }
}
