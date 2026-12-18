package com.sanzaritourism.app;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Sanzari Accounts (office CRM) data for the staff app. READ ONLY: this class never writes or deletes
 * anything in the Accounts Firebase. A copy is kept on the phone so the app opens instantly and works
 * without network; it refreshes in the background.
 */
public final class StaffData {
    static final String[] COLLS = {"tourBookings", "tourBatches", "wallets", "tourExpenses", "tourInquiries", "missed_calls", "expenses", "sales"};

    static final Map<String, List<JSONObject>> DATA = new HashMap<String, List<JSONObject>>();
    static long loadedAt;

    private StaffData() {}

    public static List<JSONObject> get(String coll) {
        List<JSONObject> l = DATA.get(coll);
        return l != null ? l : new ArrayList<JSONObject>();
    }

    static File cacheFile(Context c) { return new File(c.getFilesDir(), "staff-crm-cache.json"); }

    /** Load the phone copy (instant). Returns false if there is none yet. */
    public static synchronized boolean loadCache(Context c) {
        try {
            File f = cacheFile(c);
            if (!f.exists()) return false;
            FileInputStream in = new FileInputStream(f);
            JSONObject o = new JSONObject(new String(Img.readAll(in), "UTF-8"));
            for (String k : COLLS) DATA.put(k, list(o.optJSONArray(k)));
            loadedAt = o.optLong("_at");
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    static List<JSONObject> list(JSONArray a) throws Exception {
        List<JSONObject> out = new ArrayList<JSONObject>();
        for (int i = 0; a != null && i < a.length(); i++) out.add(a.getJSONObject(i));
        return out;
    }

    /** Fetch everything from the Accounts Firebase (read only), all lists at the same time. */
    public static void refresh(Context c) throws Exception {
        final Map<String, List<JSONObject>> got = new HashMap<String, List<JSONObject>>();
        final Exception[] err = new Exception[1];
        List<Thread> threads = new ArrayList<Thread>();
        for (final String k : COLLS) {
            Thread t = new Thread(new Runnable() {
                public void run() {
                    try {
                        List<JSONObject> l = Fire.crmDocs(k);
                        synchronized (got) { got.put(k, l); }
                    } catch (Exception e) {
                        synchronized (got) { err[0] = e; }
                    }
                }
            });
            t.start();
            threads.add(t);
        }
        for (Thread t : threads) t.join();
        if (err[0] != null && got.isEmpty()) throw err[0];
        JSONObject cache = new JSONObject();
        synchronized (StaffData.class) {
            for (String k : COLLS) {
                if (got.containsKey(k)) DATA.put(k, got.get(k));
                JSONArray a = new JSONArray();
                for (JSONObject o : get(k)) a.put(o);
                cache.put(k, a);
            }
            loadedAt = System.currentTimeMillis();
            cache.put("_at", loadedAt);
        }
        try {
            File f = cacheFile(c), tmp = new File(f.getPath() + ".tmp");
            FileOutputStream out = new FileOutputStream(tmp);
            out.write(cache.toString().getBytes("UTF-8"));
            out.close();
            tmp.renameTo(f);
        } catch (Throwable ignored) {}
    }

    // ---------------- values ----------------

    public static double num(JSONObject o, String k) {
        if (o == null) return 0;
        Object v = o.opt(k);
        if (v instanceof Number) return ((Number) v).doubleValue();
        if (v instanceof String) {
            try { return Double.parseDouble(((String) v).replace(",", "").replace("₹", "").trim()); } catch (Exception e) { return 0; }
        }
        return 0;
    }

    public static String str(JSONObject o, String k) {
        if (o == null) return "";
        Object v = o.opt(k);
        return v == null || v == JSONObject.NULL ? "" : String.valueOf(v).trim();
    }

    /** "2026-12-03T07:00:09Z" or "2026-12-03" -> "2026-12-03". */
    public static String day(String s) {
        return s != null && s.length() >= 10 && s.charAt(4) == '-' ? s.substring(0, 10) : "";
    }

    public static String today() { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()); }

    public static String month() { return today().substring(0, 7); }

    /** "2026-12-24" -> "24 Dec". */
    public static String nice(String ymd) {
        try {
            Date d = new SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(ymd);
            return new SimpleDateFormat("d MMM", Locale.US).format(d);
        } catch (Exception e) { return ymd == null ? "" : ymd; }
    }

    /** "2026-12-24" -> {"24", "DEC"}. */
    public static String[] dayMonth(String ymd) {
        try {
            Date d = new SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(ymd);
            return new String[]{new SimpleDateFormat("dd", Locale.US).format(d), new SimpleDateFormat("MMM", Locale.US).format(d).toUpperCase(Locale.US)};
        } catch (Exception e) { return new String[]{"--", ""}; }
    }

    public static String monthName(String ym) {
        try {
            return new SimpleDateFormat("MMMM", Locale.US).format(new SimpleDateFormat("yyyy-MM", Locale.US).parse(ym));
        } catch (Exception e) { return ym; }
    }

    /** Indian grouping: 486500 -> ₹4,86,500. */
    public static String money(double v) {
        boolean neg = v < 0;
        long n = Math.round(Math.abs(v));
        String s = String.valueOf(n);
        StringBuilder out = new StringBuilder();
        if (s.length() > 3) {
            String head = s.substring(0, s.length() - 3), tail = s.substring(s.length() - 3);
            StringBuilder h = new StringBuilder();
            int i = head.length();
            while (i > 2) { h.insert(0, "," + head.substring(i - 2, i)); i -= 2; }
            h.insert(0, head.substring(0, i));
            out.append(h).append(',').append(tail);
        } else out.append(s);
        return (neg ? "−₹" : "₹") + out;
    }

    // ---------------- bookings ----------------

    public static boolean cancelled(JSONObject b) { return "Cancelled".equalsIgnoreCase(str(b, "bookingStatus")); }

    /** Amount still to collect on a booking. */
    public static double due(JSONObject b) {
        if (cancelled(b)) return 0;
        double d = b.has("balanceDue") ? num(b, "balanceDue") : num(b, "pendingAmount");
        return Math.max(0, d);
    }

    public static double paid(JSONObject b) {
        double sum = 0;
        JSONArray h = b.optJSONArray("paymentHistory");
        if (h != null && h.length() > 0) {
            for (int i = 0; i < h.length(); i++) sum += num(h.optJSONObject(i), "amount");
            return sum;
        }
        return num(b, "advancePaid");
    }

    public static List<JSONObject> bookingsOf(String batchId) {
        List<JSONObject> out = new ArrayList<JSONObject>();
        for (JSONObject b : get("tourBookings")) if (batchId.equals(str(b, "tourBatchId"))) out.add(b);
        sortBy(out, "customerName", false);
        return out;
    }

    public static JSONObject batch(String id) {
        for (JSONObject b : get("tourBatches")) if (id.equals(str(b, "_id"))) return b;
        return null;
    }

    /** One money movement (for Money tab). */
    public static class Entry {
        public String date = "", title = "", sub = "", wallet = "", kind = "";
        public double amount; // + in, - out
        public JSONObject booking;
    }

    /** Every receipt (booking payments, sales) and expense, newest first. */
    public static List<Entry> entries() {
        List<Entry> out = new ArrayList<Entry>();
        for (JSONObject b : get("tourBookings")) {
            JSONArray h = b.optJSONArray("paymentHistory");
            for (int i = 0; h != null && i < h.length(); i++) {
                JSONObject p = h.optJSONObject(i);
                if (p == null) continue;
                Entry e = new Entry();
                e.date = day(str(p, "date"));
                e.amount = num(p, "amount");
                e.title = str(b, "customerName");
                e.wallet = str(p, "walletName");
                String mode = str(p, "paymentMode");
                e.sub = "Tour payment" + (mode.length() > 0 ? " · " + mode : "") + (str(p, "receivedBy").length() > 0 ? " · " + str(p, "receivedBy") : "");
                e.kind = "tour";
                e.booking = b;
                out.add(e);
            }
        }
        for (JSONObject x : get("tourExpenses")) {
            Entry e = new Entry();
            e.date = day(str(x, "date"));
            e.amount = -num(x, "amount");
            e.title = str(x, "description").length() > 0 ? str(x, "description") : str(x, "category");
            e.sub = str(x, "category") + (str(x, "tourTitle").length() > 0 ? " · " + str(x, "tourTitle") : "");
            e.wallet = str(x, "walletName");
            e.kind = "tourExpense";
            out.add(e);
        }
        for (JSONObject x : get("expenses")) {
            Entry e = new Entry();
            e.date = day(str(x, "date").length() > 0 ? str(x, "date") : str(x, "createdAt"));
            e.amount = -num(x, "amount");
            e.title = str(x, "description").length() > 0 ? str(x, "description") : str(x, "category");
            e.sub = "Expense · " + str(x, "category");
            e.wallet = str(x, "walletName");
            e.kind = "expense";
            out.add(e);
        }
        for (JSONObject x : get("sales")) {
            Entry e = new Entry();
            e.date = day(str(x, "date").length() > 0 ? str(x, "date") : str(x, "createdAt"));
            double amt = x.has("paidAmount") ? num(x, "paidAmount") : num(x, "totalAmount");
            e.amount = amt;
            e.title = str(x, "customerName").length() > 0 ? str(x, "customerName") : "Sale";
            e.sub = "Dry fruit sale" + (str(x, "invoiceNumber").length() > 0 ? " · " + str(x, "invoiceNumber") : "");
            e.wallet = str(x, "walletName");
            e.kind = "sale";
            out.add(e);
        }
        Collections.sort(out, new Comparator<Entry>() {
            public int compare(Entry a, Entry b) { return b.date.compareTo(a.date); }
        });
        return out;
    }

    public static void sortBy(List<JSONObject> l, final String key, final boolean desc) {
        Collections.sort(l, new Comparator<JSONObject>() {
            public int compare(JSONObject a, JSONObject b) {
                int r = str(a, key).compareToIgnoreCase(str(b, key));
                return desc ? -r : r;
            }
        });
    }

    /** "+91 98250 12345" -> "9825012345". */
    public static String phone10(String p) {
        String d = p == null ? "" : p.replaceAll("[^0-9]", "");
        return d.length() > 10 ? d.substring(d.length() - 10) : d;
    }

    // ---------------- activity logs (read only) ----------------

    public static List<JSONObject> LOGS = new ArrayList<JSONObject>();
    public static long logsAt;
    /** Test hook: set to a JSON array of plain log objects to skip the network. */
    public static String testLogs;

    /** Latest audit log entries from Sanzari Accounts (auditLogs, newest first). */
    public static List<JSONObject> fetchLogs(int limit) throws Exception {
        List<JSONObject> out = new ArrayList<JSONObject>();
        if (testLogs != null) { out = list(new JSONArray(testLogs)); LOGS = out; logsAt = System.currentTimeMillis(); return out; }
        String body = "{\"structuredQuery\":{\"from\":[{\"collectionId\":\"auditLogs\"}],\"orderBy\":[{\"field\":{\"fieldPath\":\"timestamp\"},\"direction\":\"DESCENDING\"}],\"limit\":" + limit + "}}";
        java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(
                "https://firestore.googleapis.com/v1/projects/gen-lang-client-0782309990/databases/(default)/documents:runQuery?key=" + Fire.CRM_KEY).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(20000);
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json");
        java.io.OutputStream os = c.getOutputStream();
        os.write(body.getBytes("UTF-8"));
        os.close();
        if (c.getResponseCode() / 100 != 2) throw new Exception("HTTP " + c.getResponseCode());
        java.io.InputStream in = c.getInputStream();
        java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
        in.close();
        JSONArray a = new JSONArray(bo.toString("UTF-8"));
        for (int i = 0; i < a.length(); i++) {
            JSONObject d = a.getJSONObject(i).optJSONObject("document");
            if (d == null) continue;
            JSONObject f = Fire.plain(d.optJSONObject("fields"));
            String name = d.optString("name");
            f.put("_id", name.substring(name.lastIndexOf('/') + 1));
            out.add(f);
        }
        LOGS = out;
        logsAt = System.currentTimeMillis();
        return out;
    }
}
