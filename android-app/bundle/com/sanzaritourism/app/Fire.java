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
        public List<String> departures = new ArrayList<String>(); // yyyy-MM-dd, set by the office in admin
        public String json; // raw plain JSON for passing between screens
    }

    /** Test hook: packages returned instead of the network when disabled. */
    public static List<Pkg> testPkgs = null;

    public static List<Pkg> packages() throws Exception {
        if (disabled) { if (testPkgs != null) return testPkgs; throw new Exception("disabled"); }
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
        strings(o.optJSONArray("departures"), p.departures, false);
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

    // ---------------- tickets ----------------

    /** A ticket PDF the office added for a customer (website admin: App Tickets). */
    public static class Ticket {
        public String type = "train", title = "", date = "", url = "";
        /** Auto tickets (IRCTC mail matched to this customer by name + age). */
        public boolean auto;
        public String pdfFile = "", pnr = "", trainNo = "", trainName = "", cls = "", fromName = "", fromCode = "", toName = "", toCode = "", dep = "", arr = "";
        /** name, age, gender, status, coach, seat */
        public List<String[]> pax = new ArrayList<String[]>();
        /** Branded PDF (cover + original IRCTC ticket) kept in Firestore appTicketFiles/<pdfFile>-<i>. */
        public int pdfParts;
        /** Set by the PNR check (scripts/tickets/pnr.mjs): when a passenger's status last changed, and chart done. */
        public String statusUpdatedAt = "";
        public boolean chartPrepared;
    }

    /** Set by screenshot tests: returned instead of a network call. */
    public static String testTickets = null;

    /** Raw JSON list of this phone number's tickets, newest first. */
    public static String ticketsRaw(String phone) throws Exception {
        if (disabled) {
            if (testTickets != null) return testTickets;
            throw new Exception("disabled");
        }
        String p = phone.replaceAll("[^0-9]", "");
        if (p.length() > 10) p = p.substring(p.length() - 10);
        JSONObject filter = new JSONObject().put("fieldFilter", new JSONObject()
                .put("field", new JSONObject().put("fieldPath", "phone"))
                .put("op", "EQUAL")
                .put("value", s(p)));
        JSONObject q = new JSONObject().put("structuredQuery", new JSONObject()
                .put("from", new JSONArray().put(new JSONObject().put("collectionId", "appTickets")))
                .put("where", filter));
        String raw = post(BASE.substring(0, BASE.length() - 1) + ":runQuery?key=" + KEY, q.toString());
        JSONArray res = new JSONArray(raw);
        JSONArray out = new JSONArray();
        for (int i = 0; i < res.length(); i++) {
            JSONObject d = res.getJSONObject(i).optJSONObject("document");
            if (d == null) continue;
            JSONObject f = plain(d.optJSONObject("fields"));
            if ("review".equals(f.optString("status"))) continue;
            JSONObject o = new JSONObject().put("type", f.optString("type", "train")).put("title", f.optString("title"))
                    .put("date", f.optString("travelDate")).put("url", f.optString("url")).put("at", f.optString("createdAt"));
            if (f.optBoolean("auto")) {
                o.put("auto", true);
                o.put("pdfFile", f.optString("pdfFile")).put("pdfParts", f.optInt("pdfParts"));
                for (String k : new String[]{"pnr", "trainNo", "trainName", "cls", "fromName", "fromCode", "toName", "toCode", "dep", "arr"}) o.put(k, f.optString(k));
                o.put("pax", f.optJSONArray("passengers") == null ? new JSONArray() : f.optJSONArray("passengers"));
                o.put("statusUpdatedAt", f.optString("statusUpdatedAt")).put("chartPrepared", f.optBoolean("chartPrepared"));
            }
            out.put(o);
        }
        return out.toString();
    }

    /** Test hook: a plain JSON trip returned instead of the network when disabled. */
    public static String testTrip;

    static String phone10(String phone) {
        String p = phone == null ? "" : phone.replaceAll("[^0-9]", "");
        return p.length() > 10 ? p.substring(p.length() - 10) : p;
    }

    /**
     * The office's trip record for this mobile number (collection appTrips, document id = last 10
     * digits), as plain JSON: name, group, tourDate, plan, people, seat, notes. Null when not found.
     */
    /** The office CRM (separate Firebase project): tour bookings, read only. */
    static final String CRM_QUERY = "https://firestore.googleapis.com/v1/projects/gen-lang-client-0782309990/databases/(default)/documents:runQuery?key=AIzaSyBFBpg8UBk3Tfzj0cvEIjn34nP6Fn9StPc";
    /** Test hook: plain JSON array of CRM bookings returned instead of the network. */
    public static String testCrm = null;
    static final String[] MONTHS = {"Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"};

    /** Trip for a number: the CRM booking (live, so new office bookings show at once), else the appTrips record. */
    public static String tripRaw(String phone) throws Exception {
        String p = phone10(phone);
        if (disabled && testCrm == null) {
            if (testTrip != null) return testTrip;
            throw new Exception("disabled");
        }
        if (p.length() != 10) return null;
        JSONObject app = null;
        Exception fail = null;
        try { app = appTrip(p); } catch (Exception e) { fail = e; }
        // a record the office typed by hand in the admin wins over the CRM
        if (app != null && !"crm".equals(app.optString("source"))) return app.toString();
        JSONObject crm = null;
        try { crm = crmTrip(p); } catch (Exception e) { if (fail == null) fail = e; }
        if (crm != null) {
            if (app != null && app.optString("seat").length() > 0) crm.put("seat", app.optString("seat"));
            return crm.toString();
        }
        if (app != null) return app.toString();
        if (fail != null) throw fail;
        return null;
    }

    static JSONObject appTrip(String p) throws Exception {
        if (disabled) return testTrip == null ? null : new JSONObject(testTrip);
        HttpURLConnection c = (HttpURLConnection) new URL(BASE + "appTrips/" + p + "?key=" + KEY).openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(20000);
        int code = c.getResponseCode();
        if (code == 404) return null;
        if (code >= 400) throw new Exception("HTTP " + code);
        JSONObject d = new JSONObject(new String(Img.readAll(c.getInputStream()), "UTF-8"));
        JSONObject f = plain(d.optJSONObject("fields"));
        f.remove("updatedAt");
        f.put("phone", p);
        return f;
    }

    /** The customer's confirmed CRM booking: the next upcoming one, else the latest. Null when none. */
    static JSONObject crmTrip(String p) throws Exception {
        JSONArray list = new JSONArray();
        if (disabled) list = new JSONArray(testCrm);
        else {
            JSONObject q = new JSONObject().put("structuredQuery", new JSONObject()
                    .put("from", new JSONArray().put(new JSONObject().put("collectionId", "tourBookings")))
                    .put("where", new JSONObject().put("fieldFilter", new JSONObject()
                            .put("field", new JSONObject().put("fieldPath", "customerPhone"))
                            .put("op", "EQUAL").put("value", s(p)))));
            JSONArray res = new JSONArray(post(CRM_QUERY, q.toString()));
            for (int i = 0; i < res.length(); i++) {
                JSONObject d = res.optJSONObject(i).optJSONObject("document");
                if (d != null) list.put(plain(d.optJSONObject("fields")));
            }
        }
        String today = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(new java.util.Date());
        JSONObject best = null;
        for (int i = 0; i < list.length(); i++) {
            JSONObject b = list.optJSONObject(i);
            if (b == null || "Cancelled".equalsIgnoreCase(b.optString("bookingStatus"))) continue;
            String d = b.optString("tourDate");
            if (!d.matches("\\d{4}-\\d{2}-\\d{2}.*")) continue;
            if (best == null) { best = b; continue; }
            String bd = best.optString("tourDate");
            boolean up = d.compareTo(today) >= 0, bestUp = bd.compareTo(today) >= 0;
            if (up && (!bestUp || d.compareTo(bd) < 0)) best = b;
            else if (!up && !bestUp && d.compareTo(bd) > 0) best = b;
        }
        if (best == null) return null;
        String d = best.optString("tourDate").substring(0, 10);
        int m = Integer.parseInt(d.substring(5, 7)), day = Integer.parseInt(d.substring(8, 10));
        String dest = "Kashmir"; // every CRM group tour so far is Kashmir (titles like "Snowfall special")
        StringBuilder members = new StringBuilder();
        JSONArray ms = best.optJSONArray("members");
        for (int i = 0; ms != null && i < ms.length(); i++) {
            String n = ms.optJSONObject(i) == null ? "" : ms.optJSONObject(i).optString("name").trim();
            if (n.length() == 0) continue;
            if (members.length() > 0) members.append(", ");
            members.append(n);
        }
        return new JSONObject()
                .put("phone", p)
                .put("name", best.optString("customerName").trim())
                .put("group", dest + " " + day + " " + MONTHS[m - 1] + " Group")
                .put("tourDate", d)
                .put("plan", best.optString("travelClass").toLowerCase(java.util.Locale.US).contains("sleeper") ? "Sleeper" : "3AC")
                .put("people", String.valueOf(best.optLong("membersCount", 0) > 0 ? best.optLong("membersCount") : 1))
                .put("members", members.toString())
                .put("source", "crm")
                .put("crmBooking", best.optString("bookingNumber"));
    }

    /** Admin: create or update the trip record for a number (all values plain strings). */
    public static void saveTrip(JSONObject t) throws Exception {
        String p = phone10(t.optString("phone"));
        if (p.length() != 10) throw new Exception("Mobile number 10 digit ka hona chahiye");
        JSONObject f = new JSONObject();
        java.util.Iterator<String> it = t.keys();
        while (it.hasNext()) { String k = it.next(); f.put(k, s(k.equals("phone") ? p : t.optString(k))); }
        SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
        iso.setTimeZone(TimeZone.getTimeZone("UTC"));
        f.put("updatedAt", new JSONObject().put("timestampValue", iso.format(new Date())));
        if (disabled) return;
        HttpURLConnection c = (HttpURLConnection) new URL(BASE + "appTrips/" + p + "?key=" + KEY).openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(20000);
        c.setRequestMethod("POST");
        c.setRequestProperty("X-HTTP-Method-Override", "PATCH");
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
        OutputStream o = c.getOutputStream();
        o.write(new JSONObject().put("fields", f).toString().getBytes("UTF-8"));
        o.close();
        int code = c.getResponseCode();
        if (code >= 400) throw new Exception("HTTP " + code);
    }

    public static List<Ticket> parseTickets(String raw) {
        List<Ticket> out = new ArrayList<Ticket>();
        try {
            JSONArray a = new JSONArray(raw);
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                Ticket t = new Ticket();
                t.type = "flight".equals(o.optString("type")) ? "flight" : "train";
                t.title = o.optString("title");
                t.date = o.optString("date");
                t.url = o.optString("url");
                t.auto = o.optBoolean("auto");
                if (t.auto) {
                    t.pdfFile = o.optString("pdfFile"); t.pdfParts = o.optInt("pdfParts");
                    t.pnr = o.optString("pnr"); t.trainNo = o.optString("trainNo"); t.trainName = o.optString("trainName");
                    t.cls = o.optString("cls"); t.fromName = o.optString("fromName"); t.fromCode = o.optString("fromCode");
                    t.toName = o.optString("toName"); t.toCode = o.optString("toCode"); t.dep = o.optString("dep"); t.arr = o.optString("arr");
                    t.statusUpdatedAt = o.optString("statusUpdatedAt"); t.chartPrepared = o.optBoolean("chartPrepared");
                    JSONArray px = o.optJSONArray("pax");
                    if (px != null) for (int k = 0; k < px.length(); k++) {
                        JSONObject p = px.optJSONObject(k);
                        if (p == null) continue;
                        t.pax.add(new String[]{p.optString("name"), p.optString("age"), p.optString("gender"), p.optString("status"), p.optString("coach"), p.optString("seat")});
                    }
                }
                if (t.url.length() > 0 || (t.auto && t.pax.size() > 0)) out.add(t);
            }
        } catch (Exception ignored) {}
        return out;
    }

    /** Google Drive share links become direct downloads; other links are used as they are. */
    public static String directPdf(String url) {
        if (url == null) return "";
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("drive\\.google\\.com/(?:file/d/|open\\?id=|uc\\?id=)([a-zA-Z0-9_-]+)").matcher(url);
        if (m.find()) return "https://drive.google.com/uc?export=download&id=" + m.group(1);
        if (url.startsWith("/")) return U.SITE + url;
        return url;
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

    // ---------------- generic documents (admin) ----------------

    /** Test hook: fake documents per path ("coll" -> JSON array of {id, ...fields}; "coll/id" -> JSON object). */
    public static java.util.Map<String, String> testDocs = new java.util.HashMap<String, String>();
    /** Test hook: every write the admin makes while disabled, newest last. */
    public static List<String> testWrites = new ArrayList<String>();

    /** One document as plain JSON with an "_id" key, or null when it does not exist. */
    public static JSONObject getDoc(String path) throws Exception {
        if (disabled) {
            String t = testDocs.get(path);
            return t == null ? null : new JSONObject(t);
        }
        HttpURLConnection c = (HttpURLConnection) new URL(BASE + path + "?key=" + KEY).openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(20000);
        int code = c.getResponseCode();
        if (code == 404) return null;
        if (code >= 400) throw new Exception("HTTP " + code);
        JSONObject d = new JSONObject(new String(Img.readAll(c.getInputStream()), "UTF-8"));
        JSONObject f = plain(d.optJSONObject("fields"));
        f.put("_id", path.substring(path.lastIndexOf('/') + 1));
        return f;
    }

    /** Up to max documents of a collection as plain JSON (each with "_id"), optionally ordered ("field desc"). */
    public static List<JSONObject> listDocs(String coll, String orderBy, int max) throws Exception {
        List<JSONObject> out = new ArrayList<JSONObject>();
        if (disabled) {
            String t = testDocs.get(coll);
            if (t != null) { JSONArray a = new JSONArray(t); for (int i = 0; i < a.length(); i++) out.add(a.getJSONObject(i)); }
            return out;
        }
        String token = null;
        do {
            String url = BASE + coll + "?pageSize=100&key=" + KEY
                    + (orderBy != null ? "&orderBy=" + java.net.URLEncoder.encode(orderBy, "UTF-8") : "")
                    + (token != null ? "&pageToken=" + java.net.URLEncoder.encode(token, "UTF-8") : "");
            JSONObject r = new JSONObject(get(url));
            JSONArray docs = r.optJSONArray("documents");
            if (docs != null) for (int i = 0; i < docs.length() && out.size() < max; i++) {
                JSONObject d = docs.getJSONObject(i);
                JSONObject f = plain(d.optJSONObject("fields"));
                String name = d.optString("name");
                f.put("_id", name.substring(name.lastIndexOf('/') + 1));
                out.add(f);
            }
            token = r.optString("nextPageToken", null);
            if (token != null && token.length() == 0) token = null;
        } while (token != null && out.size() < max);
        return out;
    }

    /** Office notifications (admin sends them to everyone), newest first. Test hook: testDocs "notifications". */
    public static String notificationsRaw() throws Exception {
        if (disabled) { String t = testDocs.get("notifications"); if (t != null) return t; throw new Exception("disabled"); }
        return get(BASE + "notifications?pageSize=40&orderBy=timestamp%20desc&key=" + KEY);
    }

    static final String CRM_BASE = "https://firestore.googleapis.com/v1/projects/gen-lang-client-0782309990/databases/(default)/documents/";
    static final String CRM_KEY = "AIzaSyBFBpg8UBk3Tfzj0cvEIjn34nP6Fn9StPc";

    /** Every document of a collection in the office CRM (read only). Test hook: testDocs "crm:<coll>". */
    public static List<JSONObject> crmDocs(String coll) throws Exception {
        List<JSONObject> out = new ArrayList<JSONObject>();
        if (disabled) {
            String t = testDocs.get("crm:" + coll);
            if (t != null) { JSONArray a = new JSONArray(t); for (int i = 0; i < a.length(); i++) out.add(a.getJSONObject(i)); }
            return out;
        }
        String token = null;
        do {
            JSONObject r = new JSONObject(get(CRM_BASE + coll + "?pageSize=300&key=" + CRM_KEY
                    + (token != null ? "&pageToken=" + java.net.URLEncoder.encode(token, "UTF-8") : "")));
            JSONArray docs = r.optJSONArray("documents");
            for (int i = 0; docs != null && i < docs.length(); i++) {
                JSONObject d = docs.getJSONObject(i);
                JSONObject f = plain(d.optJSONObject("fields"));
                String name = d.optString("name");
                f.put("_id", name.substring(name.lastIndexOf('/') + 1));
                out.add(f);
            }
            token = r.optString("nextPageToken", null);
            if (token != null && token.length() == 0) token = null;
        } while (token != null && out.size() < 5000);
        return out;
    }

    /** Marker value: write the current time as a Firestore timestamp. */
    public static class Ts {}

    /** Plain JSON value -> Firestore typed value. */
    static JSONObject enc(Object v) throws Exception {
        if (v == null || v == JSONObject.NULL) return new JSONObject().put("nullValue", JSONObject.NULL);
        if (v instanceof Ts) return new JSONObject().put("timestampValue", nowIso());
        if (v instanceof Boolean) return new JSONObject().put("booleanValue", v);
        if (v instanceof Integer || v instanceof Long) return new JSONObject().put("integerValue", String.valueOf(v));
        if (v instanceof Number) return new JSONObject().put("doubleValue", ((Number) v).doubleValue());
        if (v instanceof JSONArray) {
            JSONArray a = (JSONArray) v, vals = new JSONArray();
            for (int i = 0; i < a.length(); i++) vals.put(enc(a.get(i)));
            return new JSONObject().put("arrayValue", new JSONObject().put("values", vals));
        }
        if (v instanceof JSONObject) {
            JSONObject o = (JSONObject) v, f = new JSONObject();
            Iterator<String> it = o.keys();
            while (it.hasNext()) { String k = it.next(); f.put(k, enc(o.get(k))); }
            return new JSONObject().put("mapValue", new JSONObject().put("fields", f));
        }
        return s(String.valueOf(v));
    }

    static String nowIso() {
        SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
        iso.setTimeZone(TimeZone.getTimeZone("UTC"));
        return iso.format(new Date());
    }

    /**
     * Write only the given fields of a document (others stay as they are). Creates the document if it
     * does not exist. Never deletes anything. Adds updatedAt.
     */
    public static void setFields(String path, JSONObject plainFields) throws Exception {
        JSONObject f = new JSONObject();
        StringBuilder mask = new StringBuilder();
        Iterator<String> it = plainFields.keys();
        while (it.hasNext()) {
            String k = it.next();
            if (k.startsWith("_")) continue;
            f.put(k, enc(plainFields.get(k)));
            mask.append("&updateMask.fieldPaths=").append(java.net.URLEncoder.encode("`" + k + "`", "UTF-8"));
        }
        f.put("updatedAt", new JSONObject().put("timestampValue", nowIso()));
        mask.append("&updateMask.fieldPaths=updatedAt");
        if (disabled) { testWrites.add(path + " " + plainFields.toString()); return; }
        send(BASE + path + "?key=" + KEY + mask, "PATCH", new JSONObject().put("fields", f).toString());
    }

    /** Add a new document with an automatic id; returns the id. */
    public static String addDoc(String coll, JSONObject plainFields) throws Exception {
        JSONObject f = new JSONObject();
        Iterator<String> it = plainFields.keys();
        while (it.hasNext()) { String k = it.next(); if (!k.startsWith("_")) f.put(k, enc(plainFields.get(k))); }
        if (!f.has("createdAt")) f.put("createdAt", new JSONObject().put("timestampValue", nowIso()));
        if (disabled) { testWrites.add(coll + " + " + plainFields.toString()); return "test" + testWrites.size(); }
        String raw = send(BASE + coll + "?key=" + KEY, "POST", new JSONObject().put("fields", f).toString());
        String name = new JSONObject(raw).optString("name");
        return name.substring(name.lastIndexOf('/') + 1);
    }

    static String send(String url, String method, String body) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setRequestMethod("POST");
        if (!"POST".equals(method)) c.setRequestProperty("X-HTTP-Method-Override", method);
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
        OutputStream o = c.getOutputStream();
        o.write(body.getBytes("UTF-8"));
        o.close();
        int code = c.getResponseCode();
        if (code >= 400) {
            String err = "";
            try { err = new String(Img.readAll(c.getErrorStream()), "UTF-8"); } catch (Throwable ignored) {}
            throw new Exception("HTTP " + code + " " + (err.length() > 160 ? err.substring(0, 160) : err));
        }
        return new String(Img.readAll(c.getInputStream()), "UTF-8");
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
