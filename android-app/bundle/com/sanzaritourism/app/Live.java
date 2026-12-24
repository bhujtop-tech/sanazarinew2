package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Live updates without reinstalling:
 * 1. Content (dates, prices, texts, route, FAQ, banner) comes from SITE/app-content.json,
 *    cached on the phone so the app also works offline.
 * 2. App updates: SITE/app-update.json says the newest version; the app offers a one-tap update.
 */
public final class Live {
    public static final String CONTENT_URL = U.SITE + "/app-content.json";
    public static final String UPDATE_URL = U.SITE + "/app-update.json";
    static final Handler MAIN = new Handler(Looper.getMainLooper());
    public static boolean disabled = false; // screenshot tests

    private Live() {}

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("sanzari_live", Context.MODE_PRIVATE); }

    /** Apply the last downloaded content (call before building screens). */
    public static void applyCached(Context c) {
        String raw = prefs(c).getString("content", null);
        if (raw != null) try { apply(new JSONObject(raw)); } catch (Exception ignored) {}
        try { L.setOverrides(new JSONObject(prefs(c).getString("texts", "{}"))); } catch (Exception ignored) {}
    }

    /** Download fresh content; if it changed, onChanged runs on the main thread. */
    public static void refresh(final Context c, final Runnable onChanged) {
        if (disabled) return;
        new Thread(new Runnable() {
            public void run() {
                boolean changed = false;
                // texts edited in the admin panel (appConfig/texts)
                try {
                    JSONObject t = Fire.getDoc("appConfig/texts");
                    String raw = t == null ? "{}" : t.optString("json", "{}");
                    if (!raw.equals(prefs(c).getString("texts", "{}"))) {
                        L.setOverrides(new JSONObject(raw));
                        prefs(c).edit().putString("texts", raw).apply();
                        changed = true;
                    }
                } catch (Throwable ignored) {}
                // content: admin panel copy in Firestore first, the website file as fallback
                try {
                    String raw = null;
                    try {
                        JSONObject d = Fire.getDoc("appConfig/content");
                        if (d != null && d.optString("json").startsWith("{")) raw = d.optString("json");
                    } catch (Throwable ignored) {}
                    if (raw == null) raw = get(CONTENT_URL + "?t=" + (System.currentTimeMillis() / 60000));
                    JSONObject o = new JSONObject(raw);
                    String old = prefs(c).getString("content", "");
                    if (!raw.equals(old)) {
                        apply(o);
                        prefs(c).edit().putString("content", raw).apply();
                        changed = true;
                    }
                } catch (Throwable ignored) {}
                if (changed) MAIN.post(onChanged);
            }
        }).start();
    }

    static void apply(JSONObject o) throws Exception {
        Data.HERO_KICKER = o.optString("heroKicker", Data.HERO_KICKER);
        Data.HERO_TITLE = o.optString("heroTitle", Data.HERO_TITLE);
        Data.HERO_SUB = o.optString("heroSub", Data.HERO_SUB);
        Data.PRICE_FROM = o.optString("priceFrom", Data.PRICE_FROM);
        Data.COUPLE_NOTE = o.optString("coupleNote", Data.COUPLE_NOTE);
        Data.BANNER_TEXT = o.optString("bannerText", Data.BANNER_TEXT);
        Data.BANNER_LINK = o.optString("bannerLink", Data.BANNER_LINK);
        Data.BOOK_MESSAGE = o.optString("bookMessage", Data.BOOK_MESSAGE);
        Data.TRIP_STYLE = o.optInt("tripStyle", Data.TRIP_STYLE);
        Data.CONTACT_STYLE = o.optInt("contactStyle", Data.CONTACT_STYLE);
        String[] d = arr(o.optJSONArray("departures"));
        if (d != null) Data.DEPARTURES = d;
        String[] inc = arr(o.optJSONArray("included"));
        if (inc != null) Data.INCLUDED = inc;
        String[] ninc = arr(o.optJSONArray("notIncluded"));
        if (ninc != null) Data.NOT_INCLUDED = ninc;
        String[] tours = arr(o.optJSONArray("enquiryTours"));
        if (tours != null) Data.TOURS_FOR_ENQUIRY = tours;
        String[][] hero = table(o.optJSONArray("hero"), new String[]{"image", "caption"});
        if (hero != null && hero.length > 0) {
            String[] img = new String[hero.length], cap = new String[hero.length];
            for (int i = 0; i < hero.length; i++) { img[i] = fix(hero[i][0]); cap[i] = hero[i][1]; }
            Data.HERO = img;
            Data.HERO_CAPTION = cap;
        }
        String[][] plans = table(o.optJSONArray("plans"), new String[]{"name", "price", "note"});
        if (plans != null) Data.PLANS = plans;
        String[][] route = table(o.optJSONArray("route"), new String[]{"title", "places", "image", "stay"});
        if (route != null) { for (String[] r : route) r[2] = fix(r[2]); Data.ROUTE = route; }
        String[][] faq = table(o.optJSONArray("faq"), new String[]{"q", "a"});
        if (faq != null) Data.FAQ = faq;
        String[][] days = table(o.optJSONArray("days"), new String[]{"place", "desc", "image", "stay", "emoji"});
        if (days != null && days.length > 0) { for (String[] r : days) r[2] = fix(r[2]); Data.DAYS = days; Data.TRIP_DAYS = days.length; }
        String[][] packing = table(o.optJSONArray("packing"), new String[]{"key", "label", "image"});
        if (packing != null && packing.length > 0) Data.PACKING = packing;
    }

    /** The content JSON the app is using right now (admin editor starts from this). */
    public static JSONObject current(Context c) {
        try {
            String raw = prefs(c).getString("content", null);
            JSONObject o = raw != null ? new JSONObject(raw) : new JSONObject();
            // fill anything missing from the built-in data so every field shows in the editor
            put(o, "bannerText", Data.BANNER_TEXT); put(o, "bannerLink", Data.BANNER_LINK);
            put(o, "heroKicker", Data.HERO_KICKER); put(o, "heroTitle", Data.HERO_TITLE); put(o, "heroSub", Data.HERO_SUB);
            put(o, "priceFrom", Data.PRICE_FROM); put(o, "coupleNote", Data.COUPLE_NOTE); put(o, "bookMessage", Data.BOOK_MESSAGE);
            if (!o.has("departures")) o.put("departures", new JSONArray(java.util.Arrays.asList(Data.DEPARTURES)));
            if (!o.has("included")) o.put("included", new JSONArray(java.util.Arrays.asList(Data.INCLUDED)));
            if (!o.has("notIncluded")) o.put("notIncluded", new JSONArray(java.util.Arrays.asList(Data.NOT_INCLUDED)));
            if (!o.has("enquiryTours")) o.put("enquiryTours", new JSONArray(java.util.Arrays.asList(Data.TOURS_FOR_ENQUIRY)));
            if (!o.has("hero")) {
                JSONArray a = new JSONArray();
                for (int i = 0; i < Data.HERO.length; i++) a.put(new JSONObject().put("image", Data.HERO[i]).put("caption", i < Data.HERO_CAPTION.length ? Data.HERO_CAPTION[i] : ""));
                o.put("hero", a);
            }
            if (!o.has("plans")) o.put("plans", rows(Data.PLANS, new String[]{"name", "price", "note"}));
            if (!o.has("route")) o.put("route", rows(Data.ROUTE, new String[]{"title", "places", "image", "stay"}));
            if (!o.has("faq")) o.put("faq", rows(Data.FAQ, new String[]{"q", "a"}));
            if (!o.has("days")) o.put("days", rows(Data.DAYS, new String[]{"place", "desc", "image", "stay", "emoji"}));
            if (!o.has("packing")) o.put("packing", rows(Data.PACKING, new String[]{"key", "label", "image"}));
            o.remove("_help");
            return o;
        } catch (Exception e) { return new JSONObject(); }
    }

    static void put(JSONObject o, String k, String v) throws Exception { if (!o.has(k)) o.put(k, v); }

    static JSONArray rows(String[][] t, String[] keys) throws Exception {
        JSONArray a = new JSONArray();
        for (String[] r : t) {
            JSONObject x = new JSONObject();
            for (int k = 0; k < keys.length; k++) x.put(keys[k], k < r.length ? r[k] : "");
            a.put(x);
        }
        return a;
    }

    /** Admin saved new content: use it on this phone right away. */
    public static void useNow(Context c, JSONObject o) {
        try { apply(o); prefs(c).edit().putString("content", o.toString()).apply(); } catch (Exception ignored) {}
    }

    static String fix(String url) { return url.startsWith("/") ? U.SITE + url : url; }

    static String[] arr(JSONArray a) {
        if (a == null) return null;
        String[] out = new String[a.length()];
        for (int i = 0; i < a.length(); i++) out[i] = a.optString(i);
        return out;
    }

    static String[][] table(JSONArray a, String[] keys) {
        if (a == null) return null;
        String[][] out = new String[a.length()][keys.length];
        for (int i = 0; i < a.length(); i++) {
            JSONObject x = a.optJSONObject(i);
            for (int k = 0; k < keys.length; k++) out[i][k] = x == null ? "" : x.optString(keys[k], "");
        }
        return out;
    }

    // ---------------- app update ----------------

    public static void checkForUpdate(final Screen a, final boolean userAsked) {
        if (disabled) return;
        if (U.play()) { // Google Play build: Play itself tells us about a newer version, Play installs it
            PlayCheck.run(a, userAsked);
            return;
        }
        new Thread(new Runnable() {
            public void run() {
                try {
                    final JSONObject o = new JSONObject(get(UPDATE_URL + "?t=" + System.currentTimeMillis()));
                    int current = a.getPackageManager().getPackageInfo(a.getPackageName(), 0).versionCode;
                    final int latest = o.optInt("versionCode", 0);
                    if (latest <= current) {
                        if (userAsked) toast(a, L.t("App latest hai ✔"));
                        return;
                    }
                    int skipped = prefs(a).getInt("skipped", 0);
                    if (!userAsked && skipped == latest && !o.optBoolean("force")) return;
                    MAIN.post(new Runnable() {
                        public void run() {
                            if (a.isFinishing()) return;
                            AlertDialog.Builder b = new AlertDialog.Builder(a.getActivity())
                                    .setTitle(L.t("Naya update aaya hai 🎉"))
                                    .setMessage("Version " + o.optString("versionName") + "\n\n" + o.optString("notes", L.t("Naye features aur sudhar.")))
                                    .setPositiveButton(L.t("Update karo"), new DialogInterface.OnClickListener() {
                                        public void onClick(DialogInterface d, int w) { download(a, o.optString("apkUrl"), latest); }
                                    });
                            if (!o.optBoolean("force")) {
                                b.setNegativeButton(L.t("Baad me"), new DialogInterface.OnClickListener() {
                                    public void onClick(DialogInterface d, int w) { prefs(a).edit().putInt("skipped", latest).apply(); }
                                });
                            } else {
                                b.setCancelable(false);
                            }
                            b.show();
                        }
                    });
                } catch (Throwable t) {
                    if (userAsked) toast(a, L.t("Update check nahi ho paya. Internet check karo."));
                }
            }
        }).start();
    }

    @SuppressWarnings("deprecation")
    static void download(final Screen a, final String apkUrl, final int version) {
        final ProgressDialog pd = new ProgressDialog(a.getActivity());
        pd.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL);
        pd.setMessage("Update download ho raha hai…");
        pd.setCancelable(false);
        pd.setMax(100);
        pd.show();
        new Thread(new Runnable() {
            public void run() {
                try {
                    String url = fix(apkUrl);
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(30000);
                    int total = c.getContentLength();
                    File dir = new File(a.getCacheDir(), "update");
                    dir.mkdirs();
                    File f = new File(dir, "sanzari-" + version + ".apk");
                    InputStream in = c.getInputStream();
                    FileOutputStream out = new FileOutputStream(f);
                    byte[] buf = new byte[32768];
                    int n, done = 0;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        done += n;
                        if (total > 0) {
                            final int pct = (int) (done * 100L / total);
                            MAIN.post(new Runnable() { public void run() { pd.setProgress(pct); } });
                        }
                    }
                    out.close();
                    in.close();
                    MAIN.post(new Runnable() {
                        public void run() {
                            pd.dismiss();
                            install(a, "sanzari-" + version + ".apk");
                        }
                    });
                } catch (final Throwable t) {
                    MAIN.post(new Runnable() {
                        public void run() {
                            pd.dismiss();
                            Toast.makeText(a, L.t("Download nahi hua. Dobara try karo."), Toast.LENGTH_LONG).show();
                        }
                    });
                }
            }
        }).start();
    }

    static void openPlayStore(Screen a) {
        try {
            a.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + a.getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception e) {
            U.open(a, "https://play.google.com/store/apps/details?id=" + a.getPackageName());
        }
    }

    static void install(Screen a, String name) {
        if (U.play()) return;
        Intent i = new Intent(Intent.ACTION_VIEW);
        Uri uri = Uri.parse("content://" + a.getPackageName() + ".apk/" + name);
        i.setDataAndType(uri, "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            a.startActivity(i);
        } catch (Exception e) {
            Toast.makeText(a, L.t("Install nahi khula: ") + e.getMessage(), Toast.LENGTH_LONG).show();
        }
    }

    static void toast(final Context c, final String s) {
        MAIN.post(new Runnable() { public void run() { Toast.makeText(c, s, Toast.LENGTH_SHORT).show(); } });
    }

    static String get(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(15000);
        c.setUseCaches(false);
        if (c.getResponseCode() >= 400) throw new Exception("HTTP " + c.getResponseCode());
        return new String(Img.readAll(c.getInputStream()), "UTF-8");
    }
}
