package com.sanzaritourism.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.DisplayMetrics;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.UUID;

/**
 * App analytics in the website's Google Analytics (GA4) property, sent with the GA4 Measurement Protocol.
 *
 * - Screens are sent as page_view on the host app.sanzaritourism.com (page_title "App: ..."),
 *   so in GA the app can be picked with Hostname = app.sanzaritourism.com and shows in "Pages and screens".
 * - Every event also has app_platform = "android_app".
 * - Measurement ID + API secret come from the website file /app-analytics.json, so they can change
 *   without an app update. Until a secret is there, events wait on the phone (max 300) and go out later.
 * - No names or phone numbers are ever sent.
 */
public final class Ga {
    private Ga() {}

    public static final String CONFIG_URL = U.SITE + "/app-analytics.json";
    static final String HOST = "https://app.sanzaritourism.com";
    static final long SESSION_GAP = 30 * 60 * 1000L;
    static final int MAX_QUEUE = 300;
    public static boolean disabled = false; // screenshot tests

    static Context app;
    static SharedPreferences p;
    static Handler bg;
    static String mid, secret;
    static boolean configLoaded;
    static String lastScreen = "";
    public static int bundle;

    static synchronized void init(Context c) {
        if (app != null) return;
        app = c.getApplicationContext() != null ? c.getApplicationContext() : c;
        p = app.getSharedPreferences("sanzari_ga", Context.MODE_PRIVATE);
        mid = p.getString("mid", "G-4S7HPSK26T");
        secret = p.getString("secret", "");
        HandlerThread t = new HandlerThread("ga");
        t.start();
        bg = new Handler(t.getLooper());
        if (p.getString("cid", null) == null) {
            long r = Math.abs(UUID.randomUUID().getMostSignificantBits() % 1000000000L);
            p.edit().putString("cid", r + "." + (System.currentTimeMillis() / 1000)).putLong("first", System.currentTimeMillis()).apply();
            event(c, "app_first_launch");
        }
        bg.post(new Runnable() { public void run() { loadConfig(); flushNow(); } });
    }

    /** A screen was opened. name: short English name, e.g. "My Trip". */
    public static void screen(Context c, String name, String... kv) {
        if (name == null || name.equals(lastScreen) && kv.length == 0) return;
        lastScreen = name;
        String slug = name.toLowerCase(Locale.US).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        String[] all = new String[kv.length + 6];
        all[0] = "page_location"; all[1] = HOST + "/" + slug;
        all[2] = "page_title"; all[3] = "App: " + name;
        all[4] = "screen_name"; all[5] = name;
        System.arraycopy(kv, 0, all, 6, kv.length);
        event(c, "page_view", all);
    }

    /** Any event. kv = key, value, key, value... (numbers are sent as numbers). */
    public static void event(Context c, final String name, final String... kv) {
        if (disabled || c == null) return;
        try {
            init(c);
            final long now = System.currentTimeMillis();
            final JSONObject params = new JSONObject();
            for (int i = 0; i + 1 < kv.length; i += 2) {
                String v = kv[i + 1] == null ? "" : kv[i + 1];
                if (v.length() > 99) v = v.substring(0, 99);
                if (v.matches("-?\\d{1,9}(\\.\\d+)?")) params.put(kv[i], Double.parseDouble(v));
                else params.put(kv[i], v);
            }
            bg.post(new Runnable() {
                public void run() {
                    try { enqueue(name, params, now); } catch (Throwable ignored) {}
                    scheduleFlush();
                }
            });
        } catch (Throwable ignored) {}
    }

    /** Remember something about this user (shows as a user property). */
    public static void user(Context c, final String key, final String value) {
        if (disabled || c == null) return;
        init(c);
        bg.post(new Runnable() {
            public void run() {
                try {
                    JSONObject u = new JSONObject(p.getString("uprops", "{}"));
                    u.put(key, value);
                    p.edit().putString("uprops", u.toString()).apply();
                } catch (Throwable ignored) {}
            }
        });
    }

    /** Send what is waiting (call when the app goes to background). */
    public static void flush() {
        if (bg != null) bg.post(new Runnable() { public void run() { flushNow(); } });
    }

    // ---------- inside the background thread ----------

    static void enqueue(String name, JSONObject params, long now) throws Exception {
        long last = p.getLong("last", 0);
        long sid = p.getLong("sid", 0);
        int sn = p.getInt("sn", 0);
        long engaged = Math.min(now - last, 60000);
        if (sid == 0 || now - last > SESSION_GAP) {
            sid = now / 1000;
            sn++;
            engaged = 100;
        }
        if (engaged < 1) engaged = 1;
        p.edit().putLong("last", now).putLong("sid", sid).putInt("sn", sn).apply();

        params.put("session_id", String.valueOf(sid));
        params.put("session_number", sn);
        params.put("engagement_time_msec", engaged);
        params.put("app_platform", "android_app");
        params.put("app_bundle", bundle);
        params.put("app_language", L.lang == 1 ? "gu" : L.lang == 2 ? "hi" : "en");
        if (!params.has("page_location")) params.put("page_location", HOST + "/" + slugOf(lastScreen));

        JSONObject e = new JSONObject();
        e.put("name", name);
        e.put("params", params);
        e.put("ts", now);
        JSONArray q = new JSONArray(p.getString("queue", "[]"));
        q.put(e);
        while (q.length() > MAX_QUEUE) q.remove(0);
        p.edit().putString("queue", q.toString()).apply();
    }

    static String slugOf(String n) {
        if (n == null || n.length() == 0) return "home";
        return n.toLowerCase(Locale.US).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
    }

    static boolean flushPending;

    static void scheduleFlush() {
        if (flushPending) return;
        flushPending = true;
        bg.postDelayed(new Runnable() { public void run() { flushPending = false; flushNow(); } }, 8000);
    }

    static void loadConfig() {
        if (configLoaded) return;
        try {
            JSONObject o = new JSONObject(Live.get(CONFIG_URL + "?t=" + (System.currentTimeMillis() / 600000)));
            if (!o.optBoolean("enabled", true)) { secret = ""; disabled = true; }
            else {
                mid = o.optString("measurementId", mid);
                secret = o.optString("apiSecret", "");
            }
            p.edit().putString("mid", mid).putString("secret", secret).apply();
            configLoaded = true;
        } catch (Throwable ignored) {}
    }

    static void flushNow() {
        try {
            if (!configLoaded) loadConfig();
            if (secret == null || secret.length() == 0 || mid == null || mid.length() == 0) return;
            JSONArray q = new JSONArray(p.getString("queue", "[]"));
            while (q.length() > 0) {
                // Measurement Protocol: max 25 events per request, events up to 72 h old
                JSONArray batch = new JSONArray();
                long now = System.currentTimeMillis();
                long firstTs = 0;
                int n = 0;
                while (n < q.length() && batch.length() < 25) {
                    JSONObject e = q.getJSONObject(n++);
                    long ts = e.optLong("ts", now);
                    if (now - ts > 70L * 3600 * 1000) continue;
                    if (firstTs == 0) firstTs = ts;
                    // one request carries one time: start a new request when events are far apart
                    else if (Math.abs(ts - firstTs) > 5 * 60 * 1000L) { n--; break; }
                    JSONObject ev = new JSONObject();
                    ev.put("name", e.getString("name"));
                    ev.put("params", e.getJSONObject("params"));
                    batch.put(ev);
                }
                if (batch.length() > 0 && !post(body(batch, firstTs))) return; // offline: try again later
                JSONArray rest = new JSONArray();
                for (int i = n; i < q.length(); i++) rest.put(q.get(i));
                q = rest;
                p.edit().putString("queue", q.toString()).apply();
            }
        } catch (Throwable ignored) {}
    }

    static String body(JSONArray events, long ts) throws Exception {
        JSONObject b = new JSONObject();
        b.put("client_id", p.getString("cid", "0.0"));
        b.put("timestamp_micros", ts * 1000);
        JSONObject up = new JSONObject();
        up.put("app_platform", new JSONObject().put("value", "android_app"));
        try {
            JSONObject u = new JSONObject(p.getString("uprops", "{}"));
            java.util.Iterator<String> it = u.keys();
            while (it.hasNext()) { String k = it.next(); up.put(k, new JSONObject().put("value", u.optString(k))); }
        } catch (Throwable ignored) {}
        b.put("user_properties", up);
        JSONObject d = new JSONObject();
        d.put("category", "mobile");
        d.put("language", Locale.getDefault().toLanguageTag());
        d.put("operating_system", "Android");
        d.put("operating_system_version", Build.VERSION.RELEASE);
        d.put("model", Build.MODEL);
        d.put("brand", Build.MANUFACTURER);
        try {
            DisplayMetrics m = app.getResources().getDisplayMetrics();
            d.put("screen_resolution", m.widthPixels + "x" + m.heightPixels);
        } catch (Throwable ignored) {}
        b.put("device", d);
        b.put("events", events);
        return b.toString();
    }

    static boolean post(String json) {
        try {
            URL u = new URL("https://www.google-analytics.com/mp/collect?measurement_id=" + mid + "&api_secret=" + secret);
            HttpURLConnection c = (HttpURLConnection) u.openConnection();
            c.setConnectTimeout(10000);
            c.setReadTimeout(15000);
            c.setDoOutput(true);
            c.setRequestMethod("POST");
            c.setRequestProperty("Content-Type", "application/json");
            OutputStream o = c.getOutputStream();
            o.write(json.getBytes("UTF-8"));
            o.close();
            int code = c.getResponseCode();
            c.disconnect();
            return code >= 200 && code < 300 || code >= 400 && code < 500; // 4xx: bad data, do not retry forever
        } catch (Throwable t) {
            return false;
        }
    }
}
