package com.sanzaritourism.app;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Random;
import java.util.TreeSet;

/**
 * One way cab: data in our Firestore.
 * cabDrivers/{mobile10}  driver profile, status pending | approved | blocked (office sets it in admin)
 * cabTrips/{auto}        a driver's one way trip, seats "taken" (confirmed) and "held" (waiting for driver)
 * cabBookings/{auto}     a customer's seat request: requested | confirmed | rejected | cancelled | boarded | done
 * cabLive/{tripId}       driver's live location while the trip runs
 * Nothing is ever deleted.
 */
public class Cab {
    /** Payment is a simulation (test mode) until the office says to go live. Admin content key "cabPaymentLive". */
    public static boolean PAY_LIVE = false;
    /** One way cab (search/book/driver) is hidden for now: the Cab/Bus tile opens the old enquiry form. Set true to bring it back. */
    public static boolean ENABLED = false;

    static final String[] CITIES = {"Bhuj", "Ahmedabad", "Rajkot", "Gandhidham", "Vadodara", "Surat", "Mundra", "Mandvi", "Anjar",
            "Bhachau", "Rapar", "Nakhatrana", "Jamnagar", "Morbi", "Palanpur", "Radhanpur", "Gandhinagar", "Mumbai"};
    static final String[][] TYPES = {{"Sedan", "4"}, {"SUV", "6"}, {"Premium", "7"}, {"Tempo", "12"}};

    static int seatsFor(String type) {
        for (String[] t : TYPES) if (t[0].equals(type)) return Integer.parseInt(t[1]);
        return 6;
    }

    /** Seat rows from the front; row 0 is next to the driver. */
    static int[][] rows(int total) {
        List<int[]> out = new ArrayList<int[]>();
        int front = total >= 10 ? 2 : 1, n = 1;
        int[] f = new int[Math.min(front, total)];
        for (int i = 0; i < f.length; i++) f[i] = n++;
        out.add(f);
        while (n <= total) {
            int k = Math.min(3, total - n + 1);
            int[] r = new int[k];
            for (int i = 0; i < k; i++) r[i] = n++;
            out.add(r);
        }
        return out.toArray(new int[0][]);
    }

    // ---------------- model ----------------

    public static class Trip {
        public String id = "", driverId = "", driverName = "", driverPhoto = "", carModel = "", carNo = "", carType = "SUV";
        public String from = "", to = "", date = "", time = "", arrive = "", pickup = "", via = "", status = "open";
        public int seats = 6, price, priceFull, bags = 4, tripsDone;
        public double rating = 5;
        public boolean ac = true;
        public TreeSet<Integer> taken = new TreeSet<Integer>(), held = new TreeSet<Integer>();

        public int left() { return Math.max(0, seats - taken.size() - held.size()); }
        public boolean free(int s) { return !taken.contains(s) && !held.contains(s); }
        public boolean whollyFree() { return taken.isEmpty() && held.isEmpty(); }
        public String carNoMasked() {
            String c = carNo.trim();
            if (c.length() < 6) return c;
            return c.substring(0, 5).trim() + " •• " + c.substring(c.length() - 4);
        }
    }

    public static Trip trip(JSONObject o) {
        Trip t = new Trip();
        t.id = o.optString("_id");
        t.driverId = o.optString("driverId");
        t.driverName = o.optString("driverName");
        t.driverPhoto = o.optString("driverPhoto");
        t.carModel = o.optString("carModel");
        t.carNo = o.optString("carNo");
        t.carType = o.optString("carType", "SUV");
        t.from = o.optString("from");
        t.to = o.optString("to");
        t.date = o.optString("date");
        t.time = o.optString("time");
        t.arrive = o.optString("arrive");
        t.pickup = o.optString("pickup");
        t.via = o.optString("via");
        t.status = o.optString("status", "open");
        t.seats = o.optInt("seats", seatsFor(t.carType));
        t.price = o.optInt("price");
        t.priceFull = o.optInt("priceFull");
        t.bags = o.optInt("bags", 4);
        t.tripsDone = o.optInt("driverTrips");
        t.rating = o.optDouble("driverRating", 5);
        t.ac = o.optBoolean("ac", true);
        t.taken = seatSet(o.optString("taken"));
        t.held = seatSet(o.optString("held"));
        return t;
    }

    public static class Booking {
        public String id = "", tripId = "", driverId = "", name = "", phone = "", pickup = "", status = "requested", otp = "", pay = "";
        public String from = "", to = "", date = "", time = "", carModel = "", carNo = "", driverName = "", driverPhone = "", driverPhoto = "";
        public TreeSet<Integer> seats = new TreeSet<Integer>();
        public boolean full;
        public int amount;
        public double lat, lng;
        public String created = "";

        public boolean open() { return "requested".equals(status) || "confirmed".equals(status) || "boarded".equals(status); }
    }

    public static Booking booking(JSONObject o) {
        Booking b = new Booking();
        b.id = o.optString("_id");
        b.tripId = o.optString("tripId");
        b.driverId = o.optString("driverId");
        b.name = o.optString("name");
        b.phone = o.optString("phone");
        b.pickup = o.optString("pickup");
        b.status = o.optString("status", "requested");
        b.otp = o.optString("otp");
        b.pay = o.optString("pay");
        b.from = o.optString("from");
        b.to = o.optString("to");
        b.date = o.optString("date");
        b.time = o.optString("time");
        b.carModel = o.optString("carModel");
        b.carNo = o.optString("carNo");
        b.driverName = o.optString("driverName");
        b.driverPhone = o.optString("driverPhone");
        b.driverPhoto = o.optString("driverPhoto");
        b.seats = seatSet(o.optString("seats"));
        b.full = o.optBoolean("full");
        b.amount = o.optInt("amount");
        b.lat = o.optDouble("lat", 0);
        b.lng = o.optDouble("lng", 0);
        b.created = o.optString("createdAt");
        return b;
    }

    static TreeSet<Integer> seatSet(String s) {
        TreeSet<Integer> out = new TreeSet<Integer>();
        if (s == null) return out;
        for (String p : s.split(",")) {
            p = p.trim();
            if (p.length() == 0) continue;
            try { out.add(Integer.parseInt(p)); } catch (NumberFormatException ignored) {}
        }
        return out;
    }

    static String join(java.util.Collection<Integer> s) {
        StringBuilder b = new StringBuilder();
        for (Integer i : s) { if (b.length() > 0) b.append(","); b.append(i); }
        return b.toString();
    }

    // ---------------- dates ----------------

    static String today() { return iso(new Date()); }
    static String iso(Date d) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(d); }
    static String plusDays(int n) { Calendar c = Calendar.getInstance(); c.add(Calendar.DAY_OF_YEAR, n); return iso(c.getTime()); }

    static String dateLabel(String iso) {
        if (iso == null || iso.length() < 10) return "";
        if (iso.equals(today())) return L.t("Aaj");
        if (iso.equals(plusDays(1))) return L.t("Kal");
        try {
            Date d = new SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(iso);
            return new SimpleDateFormat("EEE, d MMM", Locale.US).format(d);
        } catch (Exception e) { return iso; }
    }

    /** "06:30" -> "6:30 AM" */
    static String time12(String hhmm) {
        try {
            String[] p = hhmm.split(":");
            int h = Integer.parseInt(p[0]), m = Integer.parseInt(p[1]);
            return (h % 12 == 0 ? 12 : h % 12) + ":" + (m < 10 ? "0" : "") + m + (h < 12 ? " AM" : " PM");
        } catch (Exception e) { return hhmm == null ? "" : hhmm; }
    }

    static int minutes(String hhmm) {
        try { String[] p = hhmm.split(":"); return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]); }
        catch (Exception e) { return 0; }
    }

    static String duration(String from, String to) {
        if (from == null || to == null || from.length() == 0 || to.length() == 0) return "";
        int d = minutes(to) - minutes(from);
        if (d <= 0) d += 24 * 60;
        return (d / 60) + "h" + (d % 60 > 0 ? " " + (d % 60) + "m" : "");
    }

    static String rs(int v) {
        String s = String.valueOf(v);
        if (s.length() <= 3) return "₹" + s;
        String last = s.substring(s.length() - 3), rest = s.substring(0, s.length() - 3);
        StringBuilder b = new StringBuilder();
        while (rest.length() > 2) { b.insert(0, "," + rest.substring(rest.length() - 2)); rest = rest.substring(0, rest.length() - 2); }
        return "₹" + rest + b + "," + last;
    }

    // ---------------- local identity ----------------

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("sanzari_live", Context.MODE_PRIVATE); }
    static String myName(Context c) { return prefs(c).getString("cab_name", ""); }
    static String myPhone(Context c) { return prefs(c).getString("cab_phone", ""); }
    static void saveMe(Context c, String name, String phone) { prefs(c).edit().putString("cab_name", name).putString("cab_phone", phone).apply(); }
    static String driverPhone(Context c) { return prefs(c).getString("cab_driver", ""); }
    static void saveDriver(Context c, String phone10) { prefs(c).edit().putString("cab_driver", phone10).apply(); }

    static List<String> myBookingIds(Context c) {
        List<String> out = new ArrayList<String>();
        try { JSONArray a = new JSONArray(prefs(c).getString("cab_bookings", "[]")); for (int i = 0; i < a.length(); i++) out.add(a.getString(i)); }
        catch (Exception ignored) {}
        return out;
    }

    static void addMyBooking(Context c, String id) {
        List<String> ids = myBookingIds(c);
        if (!ids.contains(id)) ids.add(0, id);
        JSONArray a = new JSONArray();
        for (int i = 0; i < ids.size() && i < 50; i++) a.put(ids.get(i));
        prefs(c).edit().putString("cab_bookings", a.toString()).apply();
    }

    // ---------------- reads ----------------

    /** Open trips from today on, earliest first. */
    public static List<Trip> openTrips() throws Exception {
        List<Trip> out = new ArrayList<Trip>();
        String today = today();
        for (JSONObject o : Fire.listDocs("cabTrips", null, 1000)) {
            Trip t = trip(o);
            if (!("open".equals(t.status) || "started".equals(t.status))) continue;
            if (t.date.compareTo(today) < 0) continue;
            out.add(t);
        }
        sort(out);
        return out;
    }

    static void sort(List<Trip> l) {
        Collections.sort(l, new Comparator<Trip>() {
            public int compare(Trip a, Trip b) {
                int d = a.date.compareTo(b.date);
                return d != 0 ? d : minutes(a.time) - minutes(b.time);
            }
        });
    }

    public static Trip tripById(String id) throws Exception {
        JSONObject o = Fire.getDoc("cabTrips/" + id);
        return o == null ? null : trip(o);
    }

    public static List<Trip> driverTrips(String driverId) throws Exception {
        List<Trip> out = new ArrayList<Trip>();
        for (JSONObject o : Fire.listDocs("cabTrips", null, 1000)) {
            Trip t = trip(o);
            if (driverId.equals(t.driverId) && !"cancelled".equals(t.status) && t.date.compareTo(plusDays(-1)) >= 0) out.add(t);
        }
        sort(out);
        return out;
    }

    public static List<Booking> bookings() throws Exception {
        List<Booking> out = new ArrayList<Booking>();
        for (JSONObject o : Fire.listDocs("cabBookings", null, 3000)) out.add(booking(o));
        return out;
    }

    public static List<Booking> tripBookings(String tripId) throws Exception {
        List<Booking> out = new ArrayList<Booking>();
        for (Booking b : bookings()) if (tripId.equals(b.tripId)) out.add(b);
        return out;
    }

    public static Booking bookingById(String id) throws Exception {
        JSONObject o = Fire.getDoc("cabBookings/" + id);
        return o == null ? null : booking(o);
    }

    /** This phone's bookings: saved ids plus any made with the customer's mobile number. Newest first. */
    public static List<Booking> myBookings(Context c) throws Exception {
        List<String> ids = myBookingIds(c);
        String me = Fire.phone10(myPhone(c));
        List<Booking> out = new ArrayList<Booking>();
        for (Booking b : bookings()) {
            if (ids.contains(b.id) || (me.length() == 10 && me.equals(Fire.phone10(b.phone)))) out.add(b);
        }
        Collections.sort(out, new Comparator<Booking>() {
            public int compare(Booking a, Booking b) { return (b.date + b.time).compareTo(a.date + a.time); }
        });
        return out;
    }

    public static JSONObject driver(String phone10) throws Exception { return Fire.getDoc("cabDrivers/" + phone10); }

    public static JSONObject live(String tripId) throws Exception { return Fire.getDoc("cabLive/" + tripId); }

    // ---------------- customer writes ----------------

    /** Request seats; fails if any of them was taken meanwhile. Returns the booking id. */
    public static String request(Context c, Trip t0, String name, String phone, TreeSet<Integer> seats, boolean full,
                                 String pickup, double lat, double lng, String pay) throws Exception {
        Trip t = tripById(t0.id);
        if (t == null || !"open".equals(t.status)) throw new Exception(L.t("Ye trip ab booking ke liye khuli nahi hai"));
        for (Integer s : seats) if (!t.free(s)) throw new Exception(L.f("Seat %d abhi kisi aur ne le li. Dusri seat chuno.", s));
        JSONObject d = new JSONObject(); JSONObject dr = null;
        try { dr = driver(t.driverId); } catch (Exception ignored) {}
        int amount = full ? t.priceFull : t.price * seats.size();
        d.put("tripId", t.id).put("driverId", t.driverId).put("name", name).put("phone", phone)
                .put("seats", join(seats)).put("count", seats.size()).put("full", full).put("amount", amount)
                .put("pickup", pickup).put("lat", lat).put("lng", lng)
                .put("status", "requested").put("otp", String.valueOf(1000 + new Random().nextInt(9000))).put("pay", pay)
                .put("from", t.from).put("to", t.to).put("date", t.date).put("time", t.time)
                .put("carModel", t.carModel).put("carNo", t.carNo).put("driverName", t.driverName).put("driverPhoto", t.driverPhoto)
                .put("driverPhone", dr == null ? "" : dr.optString("phone"));
        String id = Fire.addDoc("cabBookings", d);
        TreeSet<Integer> held = new TreeSet<Integer>(t.held);
        held.addAll(seats);
        Fire.setFields("cabTrips/" + t.id, new JSONObject().put("held", join(held)));
        addMyBooking(c, id);
        saveMe(c, name, phone);
        return id;
    }

    public static void cancel(Booking b) throws Exception {
        release(b, true);
        Fire.setFields("cabBookings/" + b.id, new JSONObject().put("status", "cancelled"));
    }

    // ---------------- driver writes ----------------

    public static void confirm(Booking b) throws Exception {
        Trip t = tripById(b.tripId);
        if (t == null) throw new Exception(L.t("Trip nahi mili"));
        TreeSet<Integer> held = new TreeSet<Integer>(t.held), taken = new TreeSet<Integer>(t.taken);
        held.removeAll(b.seats);
        taken.addAll(b.seats);
        Fire.setFields("cabTrips/" + t.id, new JSONObject().put("held", join(held)).put("taken", join(taken)));
        Fire.setFields("cabBookings/" + b.id, new JSONObject().put("status", "confirmed"));
    }

    public static void reject(Booking b) throws Exception {
        release(b, false);
        Fire.setFields("cabBookings/" + b.id, new JSONObject().put("status", "rejected"));
    }

    static void release(Booking b, boolean alsoTaken) throws Exception {
        Trip t = tripById(b.tripId);
        if (t == null) return;
        TreeSet<Integer> held = new TreeSet<Integer>(t.held), taken = new TreeSet<Integer>(t.taken);
        held.removeAll(b.seats);
        if (alsoTaken && "confirmed".equals(b.status)) taken.removeAll(b.seats);
        Fire.setFields("cabTrips/" + t.id, new JSONObject().put("held", join(held)).put("taken", join(taken)));
    }

    public static void setTrip(String id, JSONObject fields) throws Exception { Fire.setFields("cabTrips/" + id, fields); }

    public static void setBooking(String id, String status) throws Exception {
        Fire.setFields("cabBookings/" + id, new JSONObject().put("status", status));
    }

    public static void pushLive(String tripId, double lat, double lng, float speedMs, float accuracy) throws Exception {
        Fire.setFields("cabLive/" + tripId, new JSONObject().put("lat", lat).put("lng", lng)
                .put("speed", Math.round(speedMs * 3.6f)).put("acc", Math.round(accuracy)).put("at", new Fire.Ts()));
    }

    /** Minutes since a Firestore timestamp string, or 9999 when unknown. */
    static long ageMin(String iso) {
        try {
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
            f.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            Date d = f.parse(iso.length() > 19 ? iso.substring(0, 19) : iso);
            return (System.currentTimeMillis() - d.getTime()) / 60000;
        } catch (Exception e) { return 9999; }
    }

    /** km between two points */
    static double km(double la1, double lo1, double la2, double lo2) {
        double r = 6371, dLa = Math.toRadians(la2 - la1), dLo = Math.toRadians(lo2 - lo1);
        double a = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(Math.toRadians(la1)) * Math.cos(Math.toRadians(la2)) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
        return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
