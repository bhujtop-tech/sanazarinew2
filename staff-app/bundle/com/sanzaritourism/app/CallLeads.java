package com.sanzaritourism.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CallLog;
import android.provider.ContactsContract;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TimeZone;

/**
 * Office phone call log -> Leads (Sanzari Accounts tourInquiries).
 *
 * Only runs on the phone where staff turned on "This is the office phone" (needs staff APK v1.2, which
 * asks for call log + contacts permission and wakes CallJob about every 15 minutes).
 * - A number that is not a lead yet and not a booked customer becomes a NEW lead (source "Phone Call").
 * - A number that already is a lead gets its call numbers updated: calls in / out / missed, talk time,
 *   first and last call, contact name. Only these call fields are written.
 * Nothing is ever deleted. Duplicates are checked against the phone copy of Accounts data, so a sync
 * costs no Firebase reads.
 */
public final class CallLeads {
    static final String READ_LOG = "android.permission.READ_CALL_LOG";
    static final String READ_CONTACTS = "android.permission.READ_CONTACTS";
    static final String WHO = "Office phone";
    /** First time on: look back this many days. */
    static final long FIRST_DAYS = 3;
    /** Safety: at most this many new leads per sync. */
    static final int MAX_NEW = 40;

    private CallLeads() {}

    static SharedPreferences p(Context c) { return c.getSharedPreferences("sanzari_staff_calls", Context.MODE_PRIVATE); }

    public static boolean on(Context c) { return p(c).getBoolean("on", false); }

    public static void setOn(Context c, boolean v) {
        SharedPreferences.Editor e = p(c).edit().putBoolean("on", v);
        if (v && p(c).getLong("since", 0) == 0) e.putLong("since", System.currentTimeMillis() - FIRST_DAYS * 86400000L);
        e.apply();
        if (v) schedule(c);
    }

    public static boolean skipContacts(Context c) { return p(c).getBoolean("skipContacts", false); }
    public static void setSkipContacts(Context c, boolean v) { p(c).edit().putBoolean("skipContacts", v).apply(); }

    public static long lastSync(Context c) { return p(c).getLong("lastSync", 0); }
    public static String lastResult(Context c) { return p(c).getString("lastResult", ""); }
    public static int newToday(Context c) {
        return StaffData.today().equals(p(c).getString("newDay", "")) ? p(c).getInt("newCount", 0) : 0;
    }

    /** True when this installed APK asks for call log permission (staff APK v1.2 or newer). */
    public static boolean shellReady(Context c) {
        try {
            PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), PackageManager.GET_PERMISSIONS);
            if (pi.requestedPermissions != null) for (String s : pi.requestedPermissions) if (READ_LOG.equals(s)) return true;
        } catch (Throwable ignored) {}
        return false;
    }

    public static boolean hasPerms(Context c) {
        return c.checkSelfPermission(READ_LOG) == PackageManager.PERMISSION_GRANTED
                && c.checkSelfPermission(READ_CONTACTS) == PackageManager.PERMISSION_GRANTED;
    }

    /** Ask the shell (APK v1.2+) to wake us about every 15 minutes, also after a restart. */
    public static void schedule(Context c) {
        try { Class.forName("com.sanzaritourism.shell.CallJob").getMethod("schedule", Context.class).invoke(null, c); } catch (Throwable ignored) {}
    }

    /** Called by the shell's CallJob in the background. */
    public static void background(Context c) {
        try { if (on(c) && hasPerms(c)) sync(c); } catch (Throwable ignored) {}
    }

    /** Calls of one number since the last sync. */
    static final class Calls {
        String phone, name = "";
        int in, out, missed;
        long talk, first = Long.MAX_VALUE, last;
        int lastType;
    }

    /**
     * Reads new calls and writes leads. Returns how many NEW leads were made (-1 = could not run).
     * Safe to call often; does nothing when there are no new calls.
     */
    public static synchronized int sync(Context c) {
        SharedPreferences sp = p(c);
        if (!on(c) || !hasPerms(c)) return -1;
        if (StaffData.loadedAt == 0) StaffData.loadCache(c);
        else StaffData.reloadIfNewer(c);   // the app or another job may have saved newer data
        if (StaffData.loadedAt == 0) { done(c, "Accounts data is not on the phone yet, so it waited"); return -1; }
        long since = sp.getLong("since", 0);
        if (since == 0) since = System.currentTimeMillis() - FIRST_DAYS * 86400000L;

        Map<String, Calls> got = new LinkedHashMap<String, Calls>();
        long maxDate = since;
        Cursor cur = null;
        try {
            cur = c.getContentResolver().query(CallLog.Calls.CONTENT_URI,
                    new String[]{CallLog.Calls.NUMBER, CallLog.Calls.TYPE, CallLog.Calls.DATE, CallLog.Calls.DURATION, CallLog.Calls.CACHED_NAME},
                    CallLog.Calls.DATE + " > ?", new String[]{String.valueOf(since)}, CallLog.Calls.DATE + " ASC");
            while (cur != null && cur.moveToNext()) {
                String num = cur.getString(0);
                int type = cur.getInt(1);
                long date = cur.getLong(2), dur = cur.getLong(3);
                String cached = cur.getString(4);
                if (date > maxDate) maxDate = date;
                String p10 = StaffData.phone10(num);
                if (p10.length() != 10 || p10.charAt(0) < '6') continue;   // Indian mobiles only, skips short/service numbers
                if (type == 6) continue;                                   // blocked
                Calls k = got.get(p10);
                if (k == null) { k = new Calls(); k.phone = p10; got.put(p10, k); }
                if (type == CallLog.Calls.OUTGOING_TYPE) k.out++;
                else if (type == CallLog.Calls.MISSED_TYPE || type == 5) k.missed++;  // 5 = rejected
                else k.in++;
                k.talk += Math.max(0, dur);
                if (date < k.first) k.first = date;
                if (date >= k.last) { k.last = date; k.lastType = type; }
                if (cached != null && cached.trim().length() > 0) k.name = cached.trim();
            }
        } catch (Throwable t) {
            done(c, "Could not read the call log");
            return -1;
        } finally {
            if (cur != null) try { cur.close(); } catch (Throwable ignored) {}
        }
        if (got.isEmpty()) { sp.edit().putLong("since", maxDate).apply(); done(c, "No new calls"); return 0; }

        // What we already know, from the phone copy of Accounts data (no Firebase reads).
        Set<String> customers = new HashSet<String>();
        for (JSONObject b : StaffData.get("tourBookings")) customers.add(StaffData.phone10(StaffData.str(b, "customerPhone")));
        Map<String, JSONObject> leads = new HashMap<String, JSONObject>();
        for (JSONObject q : StaffData.get("tourInquiries")) {
            String p10 = StaffData.phone10(StaffData.str(q, "customerPhone"));
            if (p10.length() == 10 && !leads.containsKey(p10)) leads.put(p10, q);
        }

        int made = 0, updated = 0;
        org.json.JSONArray updates = new org.json.JSONArray();
        try {
            for (Calls k : got.values()) {
                if (k.name.length() == 0) k.name = contactName(c, k.phone);
                JSONObject lead = leads.get(k.phone);
                String madeId = sp.getString("lead_" + k.phone, "");
                if (lead == null && madeId.length() == 0) {
                    if (customers.contains(k.phone)) continue;              // already a booked customer
                    if (CallPopup.hidden(c, k.phone)) continue;             // staff said "Not a lead"
                    if (skipContacts(c) && k.name.length() > 0) continue;   // staff chose: saved contacts are not leads
                    if (made >= MAX_NEW) continue;
                    JSONObject st = totals(sp, k.phone, null, k);
                    JSONObject q = new JSONObject()
                            .put("customerName", k.name.length() > 0 ? k.name : "Call " + k.phone)
                            .put("customerPhone", k.phone)
                            .put("source", "Phone Call")
                            .put("status", "New")
                            .put("assignedTo", "Office Staff")
                            .put("destination", "")
                            .put("fromCity", "")
                            .put("preferredDate", "")
                            .put("budget", "")
                            .put("notes", "")
                            .put("paxAdults", 0).put("paxChildren", 0).put("totalPax", 0)
                            .put("followUpDate", StaffData.today())
                            .put("discussionSummary", "Office phone call (" + typeText(k.lastType) + "). Auto lead: call back and fill in the details.")
                            .put("autoLead", true);
                    putStats(q, st, k.name);
                    String id = StaffWrite.addInquiry(q, WHO);
                    sp.edit().putString("lead_" + k.phone, id).putString("st_" + k.phone, st.toString()).apply();
                    q.put("_id", id);
                    List<JSONObject> l = StaffData.DATA.get("tourInquiries");
                    if (l != null) l.add(0, q);   // shows at once, and stops a second lead for the same number
                    made++;
                } else {
                    String id = lead != null ? StaffData.str(lead, "_id") : madeId;
                    if (id.length() == 0) continue;
                    JSONObject st = totals(sp, k.phone, lead, k);
                    JSONObject plain = new JSONObject();
                    putStats(plain, st, k.name);
                    JSONObject typed = new JSONObject();
                    java.util.Iterator<String> it = plain.keys();
                    while (it.hasNext()) { String f = it.next(); typed.put(f, Fire.enc(plain.get(f))); }
                    updates.put(StaffWrite.update(StaffWrite.PROJECT + "/tourInquiries/" + id, typed, null));
                    sp.edit().putString("st_" + k.phone, st.toString()).apply();
                    if (lead != null) { it = plain.keys(); while (it.hasNext()) { String f = it.next(); lead.put(f, plain.get(f)); } }
                    updated++;
                    if (updates.length() >= 200) { StaffWrite.commit(updates); updates = new org.json.JSONArray(); }
                }
            }
            if (updates.length() > 0) StaffWrite.commit(updates);
        } catch (Throwable t) {
            // Stats stay saved per number; calls are read again next time from the same point.
            done(c, "No network, will try again next time");
            return -1;
        }
        if (made > 0 || updated > 0) StaffData.saveCache(c);   // so the app shows them at once, even if this ran in the background
        String today = StaffData.today();
        int cnt = (today.equals(sp.getString("newDay", "")) ? sp.getInt("newCount", 0) : 0) + made;
        sp.edit().putLong("since", maxDate).putString("newDay", today).putInt("newCount", cnt).apply();
        done(c, made + (made == 1 ? " new lead, " : " new leads, ") + updated + " updated");
        return made;
    }

    static void done(Context c, String msg) {
        p(c).edit().putLong("lastSync", System.currentTimeMillis()).putString("lastResult", msg).apply();
    }

    /** Running call totals for one number: saved on the phone, started from the lead's own numbers. */
    static JSONObject totals(SharedPreferences sp, String p10, JSONObject lead, Calls k) throws Exception {
        JSONObject st;
        try { st = new JSONObject(sp.getString("st_" + p10, "")); } catch (Exception e) {
            st = new JSONObject();
            if (lead != null) {
                st.put("in", (long) StaffData.num(lead, "callsIn")).put("out", (long) StaffData.num(lead, "callsOut"))
                        .put("missed", (long) StaffData.num(lead, "callsMissed")).put("talk", (long) StaffData.num(lead, "talkSeconds"))
                        .put("first", StaffData.str(lead, "firstCallAt"));
            }
        }
        st.put("in", st.optLong("in") + k.in).put("out", st.optLong("out") + k.out).put("missed", st.optLong("missed") + k.missed)
                .put("talk", st.optLong("talk") + k.talk);
        if (st.optString("first", "").length() == 0) st.put("first", iso(k.first));
        st.put("last", iso(k.last)).put("lastType", typeText(k.lastType));
        return st;
    }

    static void putStats(JSONObject q, JSONObject st, String name) throws Exception {
        long n = st.optLong("in") + st.optLong("out") + st.optLong("missed");
        q.put("callCount", n).put("callsIn", st.optLong("in")).put("callsOut", st.optLong("out")).put("callsMissed", st.optLong("missed"))
                .put("talkSeconds", st.optLong("talk")).put("firstCallAt", st.optString("first")).put("lastCallAt", st.optString("last"))
                .put("lastCallType", st.optString("lastType"));
        if (name != null && name.length() > 0) q.put("contactName", name);
    }

    static String typeText(int t) {
        if (t == CallLog.Calls.OUTGOING_TYPE) return "outgoing";
        if (t == CallLog.Calls.MISSED_TYPE || t == 5) return "missed";
        return "incoming";
    }

    static String iso(long ms) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return f.format(new Date(ms));
    }

    /** Name saved in the phone's contacts for this number ("" if none). */
    static String contactName(Context c, String p10) {
        Cursor cur = null;
        try {
            Uri u = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode("+91" + p10));
            cur = c.getContentResolver().query(u, new String[]{ContactsContract.PhoneLookup.DISPLAY_NAME}, null, null, null);
            if (cur != null && cur.moveToFirst()) { String n = cur.getString(0); return n == null ? "" : n.trim(); }
        } catch (Throwable ignored) {
        } finally {
            if (cur != null) try { cur.close(); } catch (Throwable ignored) {}
        }
        return "";
    }

    /** ISO time -> "Today 3:10 PM" / "Yesterday 11:02 AM" / "12 Dec 4:30 PM" in phone time. */
    public static String when(String iso) {
        try {
            SimpleDateFormat in = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
            in.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date d = in.parse(iso.length() > 19 ? iso.substring(0, 19) : iso);
            String day = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(d);
            String t = new SimpleDateFormat("h:mm a", Locale.US).format(d);
            if (day.equals(StaffData.today())) return "Today " + t;
            if (day.equals(new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(System.currentTimeMillis() - 86400000L)))) return "Yesterday " + t;
            return new SimpleDateFormat("d MMM", Locale.US).format(d) + " " + t;
        } catch (Exception e) { return ""; }
    }

    /** "1h 05m" / "12m" / "40s". */
    public static String talk(long sec) {
        if (sec <= 0) return "0m";
        if (sec < 60) return sec + "s";
        long m = sec / 60;
        return m >= 60 ? (m / 60) + "h " + String.format(Locale.US, "%02d", m % 60) + "m" : m + "m";
    }
}
