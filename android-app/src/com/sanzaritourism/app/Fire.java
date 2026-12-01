package com.sanzaritourism.app;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/** Firestore over REST (same database the website uses). Call from a background thread. */
public final class Fire {
    static final String BASE = "https://firestore.googleapis.com/v1/projects/studio-8549149181-bd755/databases/(default)/documents/";
    static final String KEY = "AIzaSyAMRtmmNzSGLN3Hf7qFef4L1P8iDFOJEbo";

    private Fire() {}

    /** Set by screenshot tests so no real network calls are made. */
    public static boolean disabled = false;

    public static class Pkg {
        public String id, name, subtitle, duration, groupSize, price, image, offer, about, specialNote;
        public boolean featured;
        public List<String[]> itinerary = new ArrayList<String[]>(); // day, title, details
        public List<String> gallery = new ArrayList<String>();
        public List<String> inclusions = new ArrayList<String>();
        public List<String> exclusions = new ArrayList<String>();
        public String json; // raw plain JSON for passing between screens
    }

    public static List<Pkg> packages() throws Exception {
        if (disabled) throw new Exception("disabled");
        String raw = get(BASE + "packages?pageSize=60&key=" + KEY);
        JSONArray docs = new JSONObject(raw).optJSONArray("documents");
        List<Pkg> out = new ArrayList<Pkg>();
        if (docs == null) return out;
        for (int i = 0; i < docs.length(); i++) {
            JSONObject d = docs.getJSONObject(i);
            JSONObject plain = plain(d.optJSONObject("fields"));
            String name = d.optString("name");
            plain.put("id", name.substring(name.lastIndexOf('/') + 1));
            Pkg p = fromJson(plain);
            if (p.name != null && p.name.length() > 0) out.add(p);
        }
        // featured first
        List<Pkg> sorted = new ArrayList<Pkg>();
        for (Pkg p : out) if (p.featured) sorted.add(p);
        for (Pkg p : out) if (!p.featured) sorted.add(p);
        return sorted;
    }

    public static Pkg fromJson(JSONObject o) {
        Pkg p = new Pkg();
        p.json = o.toString();
        p.id = o.optString("id");
        p.name = o.optString("name");
        p.subtitle = o.optString("subtitle");
        p.duration = o.optString("duration");
        p.groupSize = o.optString("groupSize");
        p.price = o.optString("price");
        p.image = fixImage(o.optString("image"));
        p.offer = o.optString("offer");
        p.about = o.optString("about");
        p.specialNote = o.optString("specialNote");
        p.featured = o.optBoolean("isFeatured");
        JSONArray it = o.optJSONArray("itinerary");
        if (it != null) for (int i = 0; i < it.length(); i++) {
            JSONObject x = it.optJSONObject(i);
            if (x != null) p.itinerary.add(new String[]{x.optString("day"), x.optString("title"), x.optString("details")});
        }
        strings(o.optJSONArray("gallery"), p.gallery, true);
        strings(o.optJSONArray("inclusions"), p.inclusions, false);
        strings(o.optJSONArray("exclusions"), p.exclusions, false);
        return p;
    }

    static void strings(JSONArray a, List<String> out, boolean image) {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            String s = a.optString(i);
            if (s != null && s.trim().length() > 0) out.add(image ? fixImage(s.trim()) : s.trim());
        }
    }

    /** Same Google Drive fix the website uses; relative paths point at the site. */
    static String fixImage(String url) {
        if (url == null) return "";
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("drive\\.google\\.com/file/d/([a-zA-Z0-9_-]+)").matcher(url);
        if (m.find()) return "https://lh3.googleusercontent.com/d/" + m.group(1);
        if (url.startsWith("/")) return U.SITE + url;
        return url;
    }

    /** Turn Firestore typed values into plain JSON. */
    static JSONObject plain(JSONObject fields) throws Exception {
        JSONObject out = new JSONObject();
        if (fields == null) return out;
        Iterator<String> keys = fields.keys();
        while (keys.hasNext()) {
            String k = keys.next();
            out.put(k, value(fields.getJSONObject(k)));
        }
        return out;
    }

    static Object value(JSONObject v) throws Exception {
        if (v.has("stringValue")) return v.getString("stringValue");
        if (v.has("integerValue")) return Long.parseLong(v.getString("integerValue"));
        if (v.has("doubleValue")) return v.getDouble("doubleValue");
        if (v.has("booleanValue")) return v.getBoolean("booleanValue");
        if (v.has("timestampValue")) return v.getString("timestampValue");
        if (v.has("mapValue")) return plain(v.getJSONObject("mapValue").optJSONObject("fields"));
        if (v.has("arrayValue")) {
            JSONArray vals = v.getJSONObject("arrayValue").optJSONArray("values");
            JSONArray out = new JSONArray();
            if (vals != null) for (int i = 0; i < vals.length(); i++) out.put(value(vals.getJSONObject(i)));
            return out;
        }
        return JSONObject.NULL;
    }

    /** Save an enquiry into the same CRM list the website's forms use. */
    public static void saveEnquiry(String name, String phone, String city, String tour, String people, String notes) throws Exception {
        if (disabled) return;
        SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
        iso.setTimeZone(TimeZone.getTimeZone("UTC"));
        JSONObject f = new JSONObject();
        f.put("name", s(name));
        f.put("whatsappNumber", s(phone));
        f.put("location", s(city));
        f.put("interestedTour", s(tour));
        f.put("interestLevel", s("Mid"));
        f.put("travelMode", s(tour.contains("Group") ? "Group" : "Private"));
        f.put("members", s(people));
        f.put("status", s("New"));
        f.put("followUpNeeded", new JSONObject().put("booleanValue", true));
        f.put("source", s("app"));
        f.put("notes", s("Android app enquiry. " + notes));
        f.put("travelDate", new JSONObject().put("nullValue", JSONObject.NULL));
        f.put("followUps", new JSONObject().put("arrayValue", new JSONObject()));
        f.put("timestamp", new JSONObject().put("timestampValue", iso.format(new Date())));
        post(BASE + "crm?key=" + KEY, new JSONObject().put("fields", f).toString());
    }

    static JSONObject s(String v) throws Exception { return new JSONObject().put("stringValue", v == null ? "" : v); }

    static String get(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(20000);
        int code = c.getResponseCode();
        if (code >= 400) throw new Exception("HTTP " + code);
        return new String(Img.readAll(c.getInputStream()), "UTF-8");
    }

    static String post(String url, String body) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(20000);
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
        OutputStream o = c.getOutputStream();
        o.write(body.getBytes("UTF-8"));
        o.close();
        int code = c.getResponseCode();
        if (code >= 400) throw new Exception("HTTP " + code);
        return new String(Img.readAll(c.getInputStream()), "UTF-8");
    }
}
