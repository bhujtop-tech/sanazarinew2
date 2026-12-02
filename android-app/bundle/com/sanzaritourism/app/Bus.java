package com.sanzaritourism.app;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Kutch ST bus timetable.
 * Data: SITE/bus/kutch.json (cached on the phone); a copy ships inside the bundle so it works offline too.
 */
public final class Bus {
    public static final String URL = U.SITE + "/bus/kutch.json";
    public static boolean disabled = false; // screenshot tests

    public static final class Place {
        public String name, gu, tel;
    }

    public static final class Trip {
        public int dep;        // minutes after midnight
        public String type;    // Express, Sleeper, Gurjar Nagari, Mini Bus, Local...
        public String name;    // the bus's own route, e.g. "Ambaji → Mandvi"
        public String via;
        public int dur;        // minutes, 0 if unknown
        public int fare;       // rupees, 0 if unknown
        public boolean book;   // can be booked on gsrtc.in
    }

    public static String updated = "";
    public static String note = "";
    public static final List<Place> PLACES = new ArrayList<>();
    static final Map<String, List<Trip>> ROUTES = new HashMap<>();
    static String loadedRaw = null;

    private Bus() {}

    /** Load the newest copy we have: downloaded one if any, else the one inside the bundle. */
    public static synchronized void ensure(Context c) {
        if (loadedRaw != null) return;
        String raw = Live.prefs(c).getString("bus", null);
        if (raw == null) raw = builtin();
        if (raw != null) try { parse(raw); } catch (Exception ignored) {}
    }

    static String builtin() {
        try {
            InputStream in = Bus.class.getClassLoader().getResourceAsStream("busdata/kutch.json");
            if (in == null) return null;
            return new String(Img.readAll(in), "UTF-8");
        } catch (Exception e) {
            return null;
        }
    }

    /** Fetch the latest timetable from the website; onChanged runs on the main thread if it changed. */
    public static void refresh(final Context c, final Runnable onChanged) {
        if (disabled) return;
        new Thread(new Runnable() {
            public void run() {
                try {
                    String raw = Live.get(URL + "?t=" + (System.currentTimeMillis() / 600000));
                    if (raw.equals(loadedRaw)) return;
                    synchronized (Bus.class) { parse(raw); }
                    Live.prefs(c).edit().putString("bus", raw).apply();
                    if (onChanged != null) Live.MAIN.post(onChanged);
                } catch (Throwable ignored) {}
            }
        }).start();
    }

    static void parse(String raw) throws Exception {
        JSONObject o = new JSONObject(raw);
        List<Place> places = new ArrayList<>();
        JSONArray pa = o.getJSONArray("places");
        for (int i = 0; i < pa.length(); i++) {
            JSONObject p = pa.getJSONObject(i);
            Place x = new Place();
            x.name = p.optString("n");
            x.gu = p.optString("gu");
            x.tel = p.optString("tel");
            places.add(x);
        }
        Map<String, List<Trip>> routes = new HashMap<>();
        JSONObject ro = o.getJSONObject("routes");
        JSONArray keys = ro.names();
        for (int i = 0; keys != null && i < keys.length(); i++) {
            String k = keys.getString(i);
            JSONArray a = ro.getJSONArray(k);
            List<Trip> list = new ArrayList<>();
            for (int j = 0; j < a.length(); j++) {
                JSONArray r = a.getJSONArray(j);
                Trip t = new Trip();
                String[] hm = r.getString(0).split(":");
                t.dep = Integer.parseInt(hm[0]) * 60 + Integer.parseInt(hm[1]);
                t.type = r.optString(1);
                t.name = r.optString(2);
                t.via = r.optString(3);
                t.dur = r.optInt(4);
                t.fare = r.optInt(5);
                t.book = r.optInt(6) == 1;
                list.add(t);
            }
            routes.put(k, list);
        }
        PLACES.clear();
        PLACES.addAll(places);
        ROUTES.clear();
        ROUTES.putAll(routes);
        updated = o.optString("updated");
        note = o.optString("note");
        loadedRaw = raw;
    }

    public static List<Trip> trips(String from, String to) {
        List<Trip> l = ROUTES.get(from + ">" + to);
        return l == null ? new ArrayList<Trip>() : l;
    }

    public static boolean hasRoutesFrom(String from) {
        for (String k : ROUTES.keySet()) if (k.startsWith(from + ">") && !ROUTES.get(k).isEmpty()) return true;
        return false;
    }

    public static List<String> destinations(String from) {
        List<String> out = new ArrayList<>();
        for (Place p : PLACES) {
            List<Trip> l = ROUTES.get(from + ">" + p.name);
            if (l != null && !l.isEmpty()) out.add(p.name);
        }
        return out;
    }

    public static Place place(String name) {
        for (Place p : PLACES) if (p.name.equals(name)) return p;
        return null;
    }

    public static int nowMinutes() {
        Calendar c = Calendar.getInstance();
        return c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE);
    }

    public static String clock(int min) {
        min = ((min % 1440) + 1440) % 1440;
        int h = min / 60, m = min % 60;
        String ap = h < 12 ? "AM" : "PM";
        int h12 = h % 12 == 0 ? 12 : h % 12;
        return h12 + ":" + (m < 10 ? "0" : "") + m + " " + ap;
    }

    public static String duration(int min) {
        if (min <= 0) return "";
        int h = min / 60, m = min % 60;
        if (h == 0) return L.f("%d min", m);
        return m > 0 ? L.f("%d ghanta %d min", h, m) : L.f("%d ghanta", h);
    }

    public static String shortDuration(int min) {
        if (min <= 0) return "";
        int h = min / 60, m = min % 60;
        return (h > 0 ? h + "h " : "") + (m > 0 ? m + "m" : "");
    }
}
