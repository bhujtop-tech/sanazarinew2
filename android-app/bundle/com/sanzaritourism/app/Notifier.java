package com.sanzaritourism.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * My Trip notifications, worked out on the phone.
 * <ul>
 * <li>Automatic: trip saved, countdown (15/7/3/2/1 days), ticket ready (going / return / flight), tour starts today,
 *     each tour morning's plan, return train tomorrow, welcome home + review, ticket PDF removal warning.</li>
 * <li>Office group updates: Firestore tourUpdates (groupDate = the trip's departure date). Only phones whose
 *     My Trip is on that group get them.</li>
 * </ul>
 * The shell (v6+) runs {@link #background(Context)} about once an hour with Android's JobScheduler and shows phone
 * notifications. Inside the app, {@link #refresh} keeps the My Trip "Tour updates" list current.
 * Every item is shown once per trip (keys kept in prefs). Automatic ones stay quiet from 10 PM to 8 AM.
 */
public final class Notifier {
    private Notifier() {}

    static final String CHANNEL = "trip_updates";
    public static final String[] TYPES = {"time", "transport", "hotel", "weather", "payment", "general"};

    static SharedPreferences sp(Context c) { return c.getSharedPreferences("sanzari_notify", Context.MODE_PRIVATE); }
    static SharedPreferences trip(Context c) { return c.getSharedPreferences("sanzari", Context.MODE_PRIVATE); }

    /** One line of the Tour updates list. */
    public static class Item {
        public String key = "", type = "", title = "", text = "", oldTime = "", newTime = "", place = "", id = "";
        public long time;
        public boolean office, pin;

        JSONObject json() throws Exception {
            return new JSONObject().put("key", key).put("type", type).put("title", title).put("text", text)
                    .put("old", oldTime).put("new", newTime).put("place", place).put("id", id)
                    .put("time", time).put("office", office).put("pin", pin);
        }

        static Item of(JSONObject o) {
            Item i = new Item();
            i.key = o.optString("key"); i.type = o.optString("type"); i.title = o.optString("title"); i.text = o.optString("text");
            i.oldTime = o.optString("old"); i.newTime = o.optString("new"); i.place = o.optString("place"); i.id = o.optString("id");
            i.time = o.optLong("time"); i.office = o.optBoolean("office"); i.pin = o.optBoolean("pin");
            return i;
        }
    }

    // ---------------- entry points ----------------

    /** Called by the shell's background job (its own thread). Shows phone notifications. */
    public static void background(Context c) {
        try { work(c.getApplicationContext(), true); } catch (Throwable ignored) {}
    }

    /** Inside the app: update the list in the background, then run done on the main thread. */
    public static void refresh(final Context c, final Runnable done) {
        new Thread(new Runnable() {
            public void run() {
                try { work(c.getApplicationContext(), false); } catch (Throwable ignored) {}
                if (done != null) Plus.UI.post(done);
            }
        }).start();
    }

    /** Forget everything shown so far (a new trip was added on this phone). */
    public static void reset(Context c) {
        sp(c).edit().clear().apply();
    }

    // ---------------- the list ----------------

    public static List<Item> feed(Context c) {
        List<Item> out = new ArrayList<Item>();
        try {
            JSONArray a = new JSONArray(sp(c).getString("feed", "[]"));
            for (int i = 0; i < a.length(); i++) out.add(Item.of(a.getJSONObject(i)));
        } catch (Exception ignored) {}
        return out;
    }

    public static int unread(Context c) {
        long seen = sp(c).getLong("feed_seen", 0);
        int n = 0;
        for (Item i : feed(c)) if (i.time > seen) n++;
        return n;
    }

    public static void markRead(final Context c) {
        long max = sp(c).getLong("feed_seen", 0);
        final List<String> ids = new ArrayList<String>();
        for (Item i : feed(c)) {
            max = Math.max(max, i.time);
            if (i.office && i.id.length() > 0) ids.add(i.id);
        }
        sp(c).edit().putLong("feed_seen", max).apply();
        // tell the office who has seen their updates (once per update)
        final String phone = Fire.phone10(trip(c).getString("trip_phone", ""));
        if (phone.length() != 10 || ids.isEmpty()) return;
        new Thread(new Runnable() {
            public void run() {
                Set<String> told = new HashSet<String>(sp(c).getStringSet("seen_told", new HashSet<String>()));
                boolean changed = false;
                for (String id : ids) {
                    if (told.contains(id)) continue;
                    try {
                        Fire.setFields("tourUpdateSeen/" + id + "_" + phone,
                                new JSONObject().put("updateId", id).put("phone", phone).put("seenAt", new Fire.Ts()));
                        told.add(id);
                        changed = true;
                    } catch (Throwable ignored) {}
                }
                if (changed) sp(c).edit().putStringSet("seen_told", told).apply();
            }
        }).start();
    }

    /** The office's newest pinned update for this trip, or null. */
    public static Item pinned(Context c) {
        for (Item i : feed(c)) if (i.office && i.pin) return i;
        return null;
    }

    // ---------------- work ----------------

    static synchronized void work(Context c, boolean post) throws Exception {
        L.ensure(c);
        SharedPreferences tp = trip(c);
        String phone = Fire.phone10(tp.getString("trip_phone", ""));
        String name = tp.getString("trip_name", "");
        String iso = tp.getString("trip_date", "");
        if (name.length() == 0 || iso.length() < 10) return;

        // pick up office changes (date, name) in the background too
        if (post && phone.length() == 10 && tp.getString("trip_crm", "").length() > 0) {
            try {
                String raw = Fire.tripRaw(phone);
                if (raw != null) {
                    JSONObject t = new JSONObject(raw);
                    String d = t.optString("tourDate");
                    if (d.length() >= 10 && d.substring(0, 10).matches("\\d{4}-\\d{2}-\\d{2}")) {
                        iso = d.substring(0, 10);
                        if (t.optString("name").trim().length() > 0) name = t.optString("name").trim();
                        tp.edit().putString("trip_date", iso).putString("trip_name", name)
                                .putString("trip_people", t.optString("people").trim()).putString("trip_crm", raw).apply();
                    }
                }
            } catch (Throwable ignored) {}
        }

        SharedPreferences s = sp(c);
        String tripKey = phone + "|" + iso;
        if (!tripKey.equals(s.getString("trip_key", ""))) {
            // new trip on this phone: start fresh
            s.edit().clear().putString("trip_key", tripKey).putBoolean("first", true).apply();
        }
        boolean first = s.getBoolean("first", true);
        Set<String> done = new HashSet<String>(s.getStringSet("done", new HashSet<String>()));
        JSONObject cfg = config(c);
        Date start = Data.parse(iso);
        if (start == null) return;
        int dTo = Plus.daysTo(start);
        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        boolean quiet = hour < 8 || hour >= 22;
        String fn = firstName(name);
        List<Item> fresh = new ArrayList<Item>();   // new items for the list
        List<Item> show = new ArrayList<Item>();    // of those, the ones to show on the phone

        // 1. trip saved
        if (on(cfg, "saved") && !done.contains("saved")) {
            Item i = auto("saved", "saved", L.f("%s, your Kashmir trip on %s is saved", fn, Data.pretty(iso)),
                    L.t("All tour updates and tickets will come here."));
            fresh.add(i);
            if (!first || post) show.add(i);
        }

        // 2. countdown
        if (!quiet && on(cfg, "countdown")) {
            int[] marks = {15, 7, 3, 2, 1};
            for (int m : marks) {
                if (dTo != m || done.contains("d" + m)) continue;
                if (m == 1 && hour < 16) continue;
                Item i;
                if (m == 15) i = auto("d15", "countdown", L.f("Kashmir in 15 days, %s!", fn), L.t("Start your packing checklist in My Trip."));
                else if (m == 7) i = auto("d7", "countdown", L.f("1 week to go, %s!", fn), L.t("Warm clothes, ID card and medicines ready?"));
                else if (m == 3) i = auto("d3", "weather", L.t("Kashmir is cold right now"), L.t("Pack thermals, gloves, cap and grip shoes."));
                else if (m == 2) i = auto("d2", "countdown", L.f("Your tour starts in 2 days, %s!", fn), L.f("Kashmir Group Tour · %s", Data.pretty(iso)));
                else i = auto("d1", "countdown", L.f("Tomorrow is the day, %s!", fn), L.t("Download your tickets so they open without internet."));
                fresh.add(i);
                if (!first) show.add(i);
            }
            if (dTo == 0 && hour >= 6 && !done.contains("d0")) {
                Item i = auto("d0", "countdown", L.t("Your Kashmir tour starts today"), L.t("Trip Helpline: Rizwan. Have a great trip!"));
                fresh.add(i);
                show.add(i);
            }
        }

        // 3. each tour morning: today's plan (day 2 to the day before home)
        int day = -dTo;
        if (!quiet && on(cfg, "dayplan") && day >= 1 && day <= Data.TIMELINE.length - 2 && !done.contains("day" + day)) {
            String[] row = Data.TIMELINE[day];
            Item i = auto("day" + day, "dayplan", L.f("Day %d: %s today", day + 1, L.t(row[0])), places(row[1]));
            fresh.add(i);
            show.add(i);
        }

        // 4. welcome home
        if (!quiet && on(cfg, "review") && day == Data.TIMELINE.length - 1 && hour >= 11 && !done.contains("home")) {
            Item i = auto("home", "review", L.f("Welcome home, %s!", fn), L.t("How was your trip? Tap to give us a Google review."));
            i.place = cfg.optString("reviewUrl", "");
            fresh.add(i);
            show.add(i);
        }

        // 5. tickets
        List<Fire.Ticket> tickets = null;
        if (phone.length() == 10 && (on(cfg, "tickets") || on(cfg, "returnTrain") || on(cfg, "pdfClean") || on(cfg, "seatStatus"))) {
            try {
                String raw = Fire.ticketsRaw(phone);
                tp.edit().putString("tickets_cache", raw).apply();
                tickets = Fire.parseTickets(raw);
            } catch (Throwable e) {
                tickets = Fire.parseTickets(tp.getString("tickets_cache", "[]"));
            }
        }
        // 5a. RAC / waiting list status changed (PNR check 3x a day): only this phone's own ticket, any hour
        if (tickets != null && on(cfg, "seatStatus")) {
            for (Fire.Ticket t : tickets) {
                String id = t.pnr.length() > 0 ? t.pnr : (t.title + t.date);
                String sig = seatSig(t);
                if (sig.length() == 0) continue;
                String old = s.getString("seat-" + id, "");
                s.edit().putString("seat-" + id, sig).apply();
                if (old.length() == 0 || old.equals(sig)) continue;
                String key = "st-" + id + "-" + Integer.toHexString(sig.hashCode());
                if (done.contains(key)) continue;
                Item i = seatChange(t, old);
                if (i == null) continue;
                i.key = key;
                fresh.add(i);
                show.add(i);
            }
        }
        if (tickets != null && !quiet) {
            String tomorrow = MainScreen.isoOf(Data.addDays(new Date(), 1));
            String todayIso = MainScreen.isoOf(new Date());
            for (Fire.Ticket t : tickets) {
                String id = t.pnr.length() > 0 ? t.pnr : (t.title + t.date);
                boolean ret = isReturn(t);
                if (on(cfg, "tickets") && !done.contains("tk-" + id)) {
                    String title = "flight".equals(t.type) ? L.t("Your flight ticket is ready")
                            : ret ? L.t("Your return train ticket is ready") : L.f("Your train ticket %s is ready", route(t)).replace("  ", " ");
                    Item i = auto("tk-" + id, "ticket", title, ticketLine(t) + " · " + L.t("Tap to download."));
                    fresh.add(i);
                    if (!first) show.add(i);
                }
                if (on(cfg, "returnTrain") && "train".equals(t.type) && ret && t.date.startsWith(tomorrow) && hour >= 10
                        && !done.contains("rt-" + id)) {
                    Item i = auto("rt-" + id, "transport", L.t("Your return train is tomorrow"), ticketLine(t));
                    fresh.add(i);
                    show.add(i);
                }
                if (on(cfg, "pdfClean") && t.pdfParts > 0 && t.date.length() >= 10 && !done.contains("cl-" + id)) {
                    Date td = Data.parse(t.date.substring(0, 10));
                    if (td != null && MainScreen.isoOf(Data.addDays(td, 83)).equals(todayIso)) {
                        Item i = auto("cl-" + id, "ticket", L.t("Your ticket PDF will be removed in 7 days"),
                                L.t("Download it now if you want to keep it."));
                        fresh.add(i);
                        show.add(i);
                    }
                }
            }
        }

        // 6. office updates for this group
        long since = s.getLong("added_at", 0);
        if (since == 0) { since = System.currentTimeMillis(); s.edit().putLong("added_at", since).apply(); }
        try {
            for (JSONObject u : groupUpdates(iso)) {
                String id = u.optString("_id");
                Item i = new Item();
                i.office = true;
                i.id = id;
                i.key = "up-" + id;
                i.type = u.optString("type", "general");
                i.title = u.optString("title");
                i.text = u.optString("body");
                i.oldTime = u.optString("oldTime");
                i.newTime = u.optString("newTime");
                i.place = u.optString("place");
                i.pin = u.optBoolean("pin", true);
                i.time = u.optLong("_time", System.currentTimeMillis());
                if (done.contains(i.key)) { replace(c, i); continue; }   // the office may have edited it
                fresh.add(i);
                boolean recent = System.currentTimeMillis() - i.time < 24L * 3600000L;
                if (u.optBoolean("push", true) && (!first || recent)) show.add(i);
            }
        } catch (Throwable ignored) {}

        // save
        if (!fresh.isEmpty()) {
            for (Item i : fresh) done.add(i.key);
            List<Item> all = feed(c);
            for (Item i : fresh) {
                if (i.time == 0) i.time = System.currentTimeMillis();
                all.add(0, i);
            }
            java.util.Collections.sort(all, new java.util.Comparator<Item>() {
                public int compare(Item a, Item b) { return Long.compare(b.time, a.time); }
            });
            JSONArray a = new JSONArray();
            for (int k = 0; k < all.size() && k < 60; k++) a.put(all.get(k).json());
            s.edit().putString("feed", a.toString()).putStringSet("done", done).apply();
        }
        s.edit().putBoolean("first", false).apply();
        if (post) for (Item i : show) postNotification(c, i);
        register(c, phone, name, iso);
    }

    static Item auto(String key, String type, String title, String text) {
        Item i = new Item();
        i.key = key; i.type = type; i.title = title; i.text = text;
        i.time = System.currentTimeMillis();
        return i;
    }

    static void replace(Context c, Item fresh) {
        try {
            JSONArray a = new JSONArray(sp(c).getString("feed", "[]"));
            boolean changed = false;
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k);
                if (!fresh.key.equals(o.optString("key"))) continue;
                Item old = Item.of(o);
                if (old.title.equals(fresh.title) && old.text.equals(fresh.text) && old.newTime.equals(fresh.newTime) && old.pin == fresh.pin) return;
                a.put(k, fresh.json());
                changed = true;
            }
            if (changed) sp(c).edit().putString("feed", a.toString()).apply();
        } catch (Exception ignored) {}
    }

    static boolean on(JSONObject cfg, String k) { return cfg.optBoolean(k, !"pdfClean".equals(k)); }

    /** Admin switches (Firestore appConfig/notify), cached for offline runs. */
    static JSONObject config(Context c) {
        SharedPreferences s = sp(c);
        long at = s.getLong("cfg_at", 0);
        if (System.currentTimeMillis() - at > 3 * 3600000L) {
            try {
                JSONObject d = Fire.getDoc("appConfig/notify");
                s.edit().putString("cfg", d == null ? "{}" : d.toString()).putLong("cfg_at", System.currentTimeMillis()).apply();
            } catch (Throwable ignored) {}
        }
        try { return new JSONObject(s.getString("cfg", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    /** Office updates for one group date, oldest first; each has "_id" and "_time" (ms). */
    public static List<JSONObject> groupUpdates(String iso) throws Exception {
        List<JSONObject> out = new ArrayList<JSONObject>();
        if (Fire.disabled) {
            String t = Fire.testDocs.get("tourUpdates");
            if (t != null) {
                JSONArray a = new JSONArray(t);
                for (int i = 0; i < a.length(); i++) if (iso.equals(a.getJSONObject(i).optString("groupDate"))) out.add(a.getJSONObject(i));
            }
            return out;
        }
        JSONObject q = new JSONObject().put("structuredQuery", new JSONObject()
                .put("from", new JSONArray().put(new JSONObject().put("collectionId", "tourUpdates")))
                .put("where", new JSONObject().put("fieldFilter", new JSONObject()
                        .put("field", new JSONObject().put("fieldPath", "groupDate"))
                        .put("op", "EQUAL").put("value", Fire.s(iso)))));
        JSONArray res = new JSONArray(Fire.post(Fire.BASE.substring(0, Fire.BASE.length() - 1) + ":runQuery?key=" + Fire.KEY, q.toString()));
        for (int i = 0; i < res.length(); i++) {
            JSONObject d = res.getJSONObject(i).optJSONObject("document");
            if (d == null) continue;
            JSONObject f = Fire.plain(d.optJSONObject("fields"));
            if (f.optBoolean("hidden")) continue;
            String n = d.optString("name");
            f.put("_id", n.substring(n.lastIndexOf('/') + 1));
            f.put("_time", millis(f.optString("createdAt", d.optString("createTime"))));
            out.add(f);
        }
        java.util.Collections.sort(out, new java.util.Comparator<JSONObject>() {
            public int compare(JSONObject a, JSONObject b) { return Long.compare(a.optLong("_time"), b.optLong("_time")); }
        });
        return out;
    }

    static long millis(String ts) {
        try {
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
            f.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            return f.parse(ts.substring(0, 19)).getTime();
        } catch (Exception e) { return System.currentTimeMillis(); }
    }

    /** Lets the office count phones per group (appDevices/<mobile>), at most every 6 hours. */
    static void register(Context c, String phone, String name, String iso) {
        if (phone.length() != 10 || Fire.disabled) return;
        SharedPreferences s = sp(c);
        String sig = iso + "|" + permitted(c) + "|" + hasJob();
        if (sig.equals(s.getString("reg_sig", "")) && System.currentTimeMillis() - s.getLong("reg_at", 0) < 6 * 3600000L) return;
        try {
            Fire.setFields("appDevices/" + phone, new JSONObject().put("phone", phone).put("name", name).put("groupDate", iso)
                    .put("lang", L.lang == L.GU ? "gu" : L.lang == L.HN ? "hi" : "en").put("android", Build.VERSION.SDK_INT)
                    .put("play", U.play()).put("background", hasJob()).put("notify", permitted(c)).put("lastSeen", new Fire.Ts()));
            s.edit().putString("reg_sig", sig).putLong("reg_at", System.currentTimeMillis()).apply();
        } catch (Throwable ignored) {}
    }

    // ---------------- phone notifications ----------------

    /** True when this installed app can run the hourly check (shell v6 and newer). */
    public static boolean hasJob() {
        try { Class.forName("com.sanzaritourism.shell.NotifyJob"); return true; } catch (Throwable t) { return false; }
    }

    public static boolean permitted(Context c) {
        if (Build.VERSION.SDK_INT < 33) return true;
        return c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }

    /** Ask once for the Android 13+ notification permission (only on app versions that can use it). */
    public static void askPermission(android.app.Activity a) {
        if (Build.VERSION.SDK_INT < 33 || !hasJob() || permitted(a)) return;
        SharedPreferences s = a.getSharedPreferences("sanzari_boot_ask", Context.MODE_PRIVATE);
        if (s.getBoolean("asked_notify", false)) return;
        s.edit().putBoolean("asked_notify", true).apply();
        try { a.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 4202); } catch (Throwable ignored) {}
    }

    static void channel(Context c, NotificationManager nm) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            Class<?> ch = Class.forName("android.app.NotificationChannel");
            Object o = ch.getConstructor(String.class, CharSequence.class, int.class)
                    .newInstance(CHANNEL, L.t("Tour updates"), 4 /* IMPORTANCE_HIGH */);
            ch.getMethod("setDescription", String.class).invoke(o, L.t("Your trip, tickets and office updates"));
            NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(nm, o);
        } catch (Throwable ignored) {}
    }

    static int icon(String type) {
        if ("ticket".equals(type)) return R.drawable.ic_ticket;
        if ("transport".equals(type)) return R.drawable.ic_train;
        if ("hotel".equals(type)) return R.drawable.ic_hotel;
        if ("dayplan".equals(type)) return R.drawable.ic_place;
        if ("countdown".equals(type) || "time".equals(type)) return R.drawable.ic_calendar;
        if ("review".equals(type)) return R.drawable.ic_star;
        if ("weather".equals(type)) return R.drawable.ic_explore;
        return R.drawable.ic_bag;
    }

    @SuppressWarnings("deprecation")
    static void postNotification(Context c, Item i) {
        if (!permitted(c)) return;
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            channel(c, nm);
            Intent open = new Intent();
            open.setClassName(c.getPackageName(), "com.sanzaritourism.shell.HostActivity");
            open.putExtra("tab", 2);
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            if ("review".equals(i.type) && i.place.length() > 0) open = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(i.place));
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | 0x04000000; // FLAG_IMMUTABLE
            PendingIntent pi = PendingIntent.getActivity(c, i.key.hashCode(), open, flags);
            String title = i.title;
            String text = i.text;
            if (i.office && i.newTime.length() > 0) {
                title = i.title + " · " + i.newTime;
                if (i.oldTime.length() > 0) text = i.oldTime + " → " + i.newTime + (i.place.length() > 0 ? " · " + i.place : "") + "\n" + i.text;
            }
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, CHANNEL);
            else { b = new Notification.Builder(c); b.setPriority(Notification.PRIORITY_HIGH); b.setDefaults(Notification.DEFAULT_ALL); }
            b.setSmallIcon(icon(i.type)).setColor(MainScreen.SAFFRON).setContentTitle(title).setContentText(text)
                    .setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true).setContentIntent(pi)
                    .setSubText(i.office ? L.t("Tour update") : L.t("My Trip")).setWhen(i.time).setShowWhen(true);
            if ("ticket".equals(i.type)) b.addAction(0, L.t("Download"), pi);
            nm.notify(i.key.hashCode(), b.build());
        } catch (Throwable ignored) {}
    }

    // ---------------- text helpers ----------------

    /** name|status|coach|seat for every passenger, to notice RAC / WL changes. */
    static String seatSig(Fire.Ticket t) {
        StringBuilder b = new StringBuilder();
        for (String[] p : t.pax) {
            if (p.length < 6) continue;
            b.append(p[0]).append('|').append(p[3]).append('|').append(p[4]).append('|').append(p[5]).append(';');
        }
        return b.toString();
    }

    static boolean confirmed(String[] p) {
        return p[3] != null && p[3].toUpperCase(Locale.US).startsWith("CNF") && p[4] != null && p[4].length() > 0;
    }

    static String seatOf(String[] p) {
        if (confirmed(p)) return p[4] + (p[5] != null && p[5].length() > 0 ? " · " + p[5] : "");
        return p[3] == null || p[3].length() == 0 ? "-" : p[3];
    }

    /** "Seat confirmed!" / "Seat status changed" with one line per passenger whose status moved. */
    static Item seatChange(Fire.Ticket t, String oldSig) {
        java.util.Map<String, String> before = new java.util.HashMap<String, String>();
        for (String row : oldSig.split(";")) {
            String[] f = row.split("\\|", -1);
            if (f.length >= 4) before.put(f[0], f[1] + "|" + f[2] + "|" + f[3]);
        }
        StringBuilder lines = new StringBuilder();
        boolean allConfirmed = true, any = false;
        for (String[] p : t.pax) {
            if (p.length < 6) continue;
            if (!confirmed(p)) allConfirmed = false;
            String was = before.get(p[0]);
            String now = p[3] + "|" + p[4] + "|" + p[5];
            if (was == null || was.equals(now)) continue;
            String[] w = was.split("\\|", -1);
            String[] wp = {p[0], "", "", w[0], w[1], w[2]};
            if (lines.length() > 0) lines.append("\n");
            lines.append(firstName(p[0])).append(": ").append(seatOf(wp)).append(" → ").append(seatOf(p));
            any = true;
        }
        if (!any) return null;
        String route = route(t);
        Item i = auto("", "ticket", allConfirmed ? L.t("Seat confirmed!") : L.t("Seat status changed"),
                lines + (route.length() > 0 ? "\n" + L.t("Train") + " " + route : ""));
        return i;
    }

    static String firstName(String n) {
        String f = n.trim().split("\\s+")[0];
        if (f.length() == 0) return n;
        return f.substring(0, 1).toUpperCase(Locale.US) + f.substring(1).toLowerCase(Locale.US);
    }

    static String places(String s) {
        StringBuilder b = new StringBuilder();
        for (String p : s.split("\\|")) { if (b.length() > 0) b.append(", "); b.append(L.t(p.trim())); }
        return b.toString();
    }

    /** Coming back: leaves Jammu, or ends at Bhuj / Gandhidham. */
    static boolean isReturn(Fire.Ticket t) {
        String from = (t.fromCode + " " + t.fromName).toUpperCase(Locale.US), to = (t.toCode + " " + t.toName).toUpperCase(Locale.US);
        return from.contains("JAT") || from.contains("JAMMU") || to.contains("GIMB") || to.contains("GANDHIDHAM") || to.contains("BHUJ");
    }

    /** "to Jammu" (never the Rajasthan station's name). */
    static String route(Fire.Ticket t) {
        if ((t.fromCode + " " + t.fromName).toUpperCase(Locale.US).contains("JAMMU") || t.fromCode.toUpperCase(Locale.US).startsWith("JAT")) return L.f("from %s", "Jammu");
        return t.toName.length() > 0 ? L.f("to %s", nice(t.toName)) : "";
    }

    static String nice(String s) {
        String x = s.trim().toLowerCase(Locale.US);
        if (x.contains("jammu")) return "Jammu";
        if (x.contains("bhagat ki kothi")) return "Rajasthan";
        if (x.contains("gandhidham")) return "Gandhidham";
        if (x.contains("bhuj")) return "Bhuj";
        StringBuilder b = new StringBuilder();
        for (String w : x.split("\\s+")) if (w.length() > 0) b.append(b.length() > 0 ? " " : "").append(Character.toUpperCase(w.charAt(0))).append(w.substring(1));
        return b.toString();
    }

    /** "To Jammu · Coach S5 · Seat 12, 13" */
    static String ticketLine(Fire.Ticket t) {
        StringBuilder b = new StringBuilder(route(t));
        String coach = "";
        StringBuilder seats = new StringBuilder();
        for (String[] p : t.pax) {
            if (p.length < 6) continue;
            if (coach.length() == 0 && p[4] != null) coach = p[4];
            if (p[5] != null && p[5].length() > 0) { if (seats.length() > 0) seats.append(", "); seats.append(p[5]); }
        }
        if (coach.length() > 0) b.append(b.length() > 0 ? " · " : "").append(L.t("Coach")).append(" ").append(coach);
        if (seats.length() > 0) b.append(" · ").append(L.t("Seat")).append(" ").append(seats);
        if (b.length() > 0) b.setCharAt(0, Character.toUpperCase(b.charAt(0)));
        if (b.length() == 0) b.append(t.title.length() > 0 ? t.title : Data.pretty(t.date));
        return b.toString();
    }
}
