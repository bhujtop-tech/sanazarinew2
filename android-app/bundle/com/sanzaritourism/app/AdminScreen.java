package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;

import android.app.AlertDialog;
import android.app.DatePickerDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/**
 * Office admin panel, all native. Opened by holding the Sanzari logo for 5 seconds (or the Admin chip on
 * Home once unlocked). Edits the app's content and texts, photos, and the website's Firestore lists.
 * It never deletes anything from Firebase: lists can only be added to and edited.
 */
public class AdminScreen extends Screen {
    static final String PASS_SHA256 = "796a3c9d358f6cdc1d63d983f64caf797505c7ea7d001c16e5e6337aa3a2179f";
    static final int PICK_IMAGE = 4242;

    // field types
    static final int TEXT = 0, LONG = 1, NUM = 2, BOOL = 3, DATE = 4, IMAGE = 5, LIST = 6, TABLE = 7, CHOICE = 8, URLIMG = 9, PHONE = 10, HEAD = 11;

    /** One form field. */
    static class F {
        final String key, label; final int type; F[] cols; String[] choices;
        F(String key, String label, int type) { this.key = key; this.label = label; this.type = type; }
        F cols(F... c) { cols = c; return this; }
        F choices(String... c) { choices = c; return this; }
    }
    static F f(String k, String l, int t) { return new F(k, l, t); }
    static F head(String l) { return new F(null, l, HEAD); }

    /** One Firestore list the admin can browse, add to and edit. */
    static class Coll {
        String title, sub, coll, orderBy, phoneId, titleKey; String[] subKeys; int icon; F[] fields; boolean appOnlyImages;
    }

    static Coll coll(String title, String sub, int icon, String coll, String orderBy, String phoneId, String titleKey, String[] subKeys, F... fields) {
        Coll c = new Coll();
        c.title = title; c.sub = sub; c.icon = icon; c.coll = coll; c.orderBy = orderBy; c.phoneId = phoneId;
        c.titleKey = titleKey; c.subKeys = subKeys; c.fields = fields;
        return c;
    }

    static final F[] CONTENT = {
            head("Offer banner (Home ke upar)"),
            f("bannerText", "Banner text (khali = band)", TEXT), f("bannerLink", "Banner link (optional)", TEXT),
            head("Home hero"),
            f("heroKicker", "Chhoti line upar", TEXT), f("heroTitle", "Bada title", TEXT), f("heroSub", "Neeche ki line", TEXT),
            f("priceFrom", "Price (jaise ₹14,000)", TEXT),
            f("hero", "Hero photos (slideshow)", TABLE).cols(f("image", "Photo", IMAGE), f("caption", "Caption", TEXT)),
            head("Group departure dates"),
            f("departures", "Dates (YYYY-MM-DD)", LIST),
            head("Plans aur price"),
            f("plans", "Plans", TABLE).cols(f("name", "Naam", TEXT), f("price", "Price", TEXT), f("note", "Note", TEXT)),
            f("coupleNote", "Couple note", TEXT),
            head("Route (9 din, 15 jagah)"),
            f("route", "Route cards", TABLE).cols(f("title", "Title", TEXT), f("places", "Jagah", TEXT), f("image", "Photo", IMAGE), f("stay", "Raat (jaise 2 nights)", TEXT)),
            head("Kya included hai"),
            f("included", "Included", LIST), f("notIncluded", "Not included", LIST),
            head("My Trip: din-wise plan"),
            f("days", "Din", TABLE).cols(f("place", "Jagah", TEXT), f("desc", "Kya hoga", LONG), f("image", "Photo", IMAGE), f("stay", "Raat kahan", TEXT), f("emoji", "Emoji (photo na ho to)", TEXT)),
            head("Packing list"),
            f("packing", "Items", TABLE).cols(f("key", "Key (pack_ save ke liye)", TEXT), f("label", "Naam", TEXT), f("image", "Photo (khali = built-in)", IMAGE)),
            head("FAQ"),
            f("faq", "Sawal-jawab", TABLE).cols(f("q", "Sawal", TEXT), f("a", "Jawab", LONG)),
            head("Booking aur enquiry"),
            f("bookMessage", "Book karo WhatsApp message", LONG),
            f("enquiryTours", "Enquiry form ke tour options", LIST),
    };

    static final Coll[] LISTS = {
            coll("Customers (My Trip)", "Number se trip: group, date, seat", R.drawable.ic_people, "appTrips", null, "phone", "name",
                    new String[]{"phone", "group", "tourDate"},
                    f("phone", "Mobile number", PHONE), f("name", "Customer naam", TEXT), f("group", "Group", TEXT),
                    f("tourDate", "Tour date", DATE), f("plan", "Plan", CHOICE).choices("Sleeper", "3AC", "Other"),
                    f("people", "Kitne log", TEXT), f("seat", "Seat / coach", TEXT), f("notes", "Note", LONG)),
            coll("Train tickets", "Customer ki ticket PDF", R.drawable.ic_ticket, "appTickets", "createdAt desc", null, "title",
                    new String[]{"name", "phone", "travelDate"},
                    f("phone", "Mobile number", PHONE), f("name", "Customer naam", TEXT), f("title", "Title (Bhuj → Jammu · 3AC)", TEXT),
                    f("travelDate", "Travel date", DATE), f("url", "PDF link (Google Drive)", TEXT), f("type", "Type", CHOICE).choices("train")),
            coll("Packages", "Website + app ke tour packages", R.drawable.ic_bag, "packages", null, null, "name",
                    new String[]{"duration", "price"},
                    f("name", "Naam", TEXT), f("subtitle", "Subtitle", TEXT), f("duration", "Duration", TEXT), f("groupSize", "Group size", TEXT),
                    f("price", "Price", TEXT), f("offer", "Offer", TEXT), f("isFeatured", "Featured (upar dikhao)", BOOL),
                    f("image", "Main photo link", URLIMG), f("about", "About", LONG), f("specialNote", "Special note", LONG),
                    f("itinerary", "Itinerary", TABLE).cols(f("day", "Day", NUM), f("title", "Title", TEXT), f("details", "Details", LONG)),
                    f("departures", "Departure dates (YYYY-MM-DD, app timeline)", LIST),
                    f("gallery", "Gallery photo links", LIST), f("inclusions", "Inclusions", LIST), f("exclusions", "Exclusions", LIST)),
            coll("Enquiries (CRM)", "Website + app ki enquiries", R.drawable.ic_send, "crm", "timestamp desc", null, "name",
                    new String[]{"whatsappNumber", "interestedTour", "status"},
                    f("name", "Naam", TEXT), f("whatsappNumber", "WhatsApp number", PHONE), f("location", "Gaam / shehar", TEXT),
                    f("interestedTour", "Tour", TEXT), f("members", "Members", TEXT),
                    f("status", "Status", CHOICE).choices("New", "Contacted", "Converted", "Confirmed", "Completed", "Lost"),
                    f("interestLevel", "Interest", CHOICE).choices("Low", "Mid", "High"),
                    f("travelMode", "Travel mode", CHOICE).choices("Group", "Private", "Train", "Flight"),
                    f("followUpNeeded", "Follow-up karna hai", BOOL), f("notes", "Notes", LONG)),
            coll("Bookings", "New CRM bookings aur payment", R.drawable.ic_check, "new_bookings", null, null, "customerName",
                    new String[]{"mobileNumber", "destination", "travelDate"},
                    f("customerName", "Customer naam", TEXT), f("mobileNumber", "Mobile", PHONE), f("destination", "Destination", TEXT),
                    f("travelDate", "Travel date", DATE), f("pax", "Pax", NUM),
                    f("stage", "Stage", CHOICE).choices("Advance Received", "Hotel Pending", "Cab Pending", "Voucher Pending", "Ready For Tour"),
                    f("paymentStatus", "Payment", CHOICE).choices("Pending", "Advance Paid", "Fully Paid"),
                    f("totalAmount", "Total ₹", NUM), f("advancePaid", "Advance ₹", NUM), f("balanceDue", "Baaki ₹", NUM),
                    f("hotelStatus", "Hotel", CHOICE).choices("Pending", "Confirmed"), f("cabStatus", "Cab", CHOICE).choices("Pending", "Confirmed"),
                    f("voucherStatus", "Voucher", CHOICE).choices("Pending", "Released")),
            coll("Website trips", "Live / upcoming trips (website)", R.drawable.ic_explore, "trips", null, null, "title",
                    new String[]{"status", "startDate"},
                    f("title", "Title", TEXT), f("subtitle", "Subtitle", TEXT), f("status", "Status", CHOICE).choices("upcoming", "live", "completed"),
                    f("startDate", "Start date", DATE), f("image", "Photo link", URLIMG),
                    f("currentLocation", "Abhi kahan", TEXT), f("nextLocation", "Aage kahan", TEXT),
                    f("currentDay", "Aaj din", NUM), f("totalDays", "Total din", NUM), f("participants", "Log", NUM),
                    f("totalSeats", "Total seats", NUM), f("bookedSeats", "Booked seats", NUM), f("instagramReelUrl", "Instagram reel link", TEXT)),
            coll("Cab drivers", "One way cab: driver approve karo", R.drawable.ic_car, "cabDrivers", null, "phone", "name",
                    new String[]{"status", "carModel", "carNo", "city"},
                    f("status", "Status (approved = trip daal sakta hai)", CHOICE).choices("pending", "approved", "blocked"),
                    f("name", "Naam", TEXT), f("phone", "Mobile", PHONE), f("city", "Shehar", TEXT),
                    f("carModel", "Gaadi model", TEXT), f("carNo", "Gaadi number", TEXT),
                    f("carType", "Gaadi type", CHOICE).choices("Sedan", "SUV", "Premium", "Tempo"), f("seats", "Seats", NUM), f("ac", "AC", BOOL),
                    f("rating", "Rating", NUM), f("trips", "Trips done", NUM), f("routes", "Routes", TEXT),
                    f("photo", "Driver photo", IMAGE), f("carPhoto", "Gaadi photo", IMAGE), f("license", "License", IMAGE), f("rc", "RC book", IMAGE)),
            coll("Cab trips", "Drivers ki one way trips", R.drawable.ic_car, "cabTrips", "createdAt desc", null, "driverName",
                    new String[]{"from", "to", "date", "time", "status"},
                    f("status", "Status", CHOICE).choices("open", "started", "done", "cancelled"),
                    f("from", "Kahan se", TEXT), f("to", "Kahan tak", TEXT), f("date", "Date", DATE), f("time", "Time (HH:MM)", TEXT),
                    f("arrive", "Pahunchna (HH:MM)", TEXT), f("pickup", "Pickup", TEXT), f("via", "Via", TEXT),
                    f("price", "Seat ₹", NUM), f("priceFull", "Poori cab ₹", NUM), f("seats", "Kul seats", NUM),
                    f("taken", "Bhari seats (1,2)", TEXT), f("held", "Request me seats", TEXT),
                    f("driverName", "Driver", TEXT), f("driverId", "Driver mobile", TEXT), f("carModel", "Gaadi", TEXT), f("carNo", "Number", TEXT)),
            coll("Cab bookings", "Customers ki seat bookings", R.drawable.ic_ticket, "cabBookings", "createdAt desc", null, "name",
                    new String[]{"from", "to", "date", "seats", "status"},
                    f("status", "Status", CHOICE).choices("requested", "confirmed", "rejected", "cancelled", "boarded", "done"),
                    f("name", "Customer", TEXT), f("phone", "Mobile", PHONE), f("from", "Kahan se", TEXT), f("to", "Kahan tak", TEXT),
                    f("date", "Date", DATE), f("time", "Time", TEXT), f("seats", "Seats", TEXT), f("amount", "₹", NUM),
                    f("pay", "Payment", TEXT), f("pickup", "Pickup", TEXT), f("otp", "OTP", TEXT), f("driverName", "Driver", TEXT), f("tripId", "Trip id", TEXT)),
            coll("Notifications", "Sabhi customers ko bhejo (app 🔔 + website)", R.drawable.ic_star, "notifications", "timestamp desc", null, "title",
                    new String[]{"description"},
                    f("title", "Title", TEXT), f("description", "Description", LONG)),
    };

    interface Get { void into(JSONObject out) throws Exception; }
    interface ImageDone { void done(String ref); }

    SharedPreferences prefs;
    LinearLayout body;
    TextView titleView;
    ScrollView scroll;
    final Handler ui = new Handler(Looper.getMainLooper());
    final List<Runnable> stack = new ArrayList<Runnable>();
    Runnable page;
    ImageDone pendingImage;

    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        getActivity().setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));
        getWindow().setStatusBarColor(U.GREEN_DARK);
        prefs = Live.prefs(this);

        LinearLayout root = U.col(this);
        root.setBackgroundColor(U.BG);
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(12), dp(12), dp(16), dp(8));
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(Color.WHITE, dp(21)), 0x22000000));
        U.soft(back);
        FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(dp(20), dp(20));
        bp.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, U.INK, 20), bp);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { onBackPressed(); } });
        top.addView(back, new LinearLayout.LayoutParams(dp(42), dp(42)));
        titleView = U.text(this, "Admin", 20, U.INK, U.BOLD);
        titleView.setPadding(dp(12), 0, dp(8), 0);
        titleView.setSingleLine(true);
        titleView.setEllipsize(android.text.TextUtils.TruncateAt.END);
        top.addView(titleView, new LinearLayout.LayoutParams(0, -2, 1));
        top.addView(U.chip(this, "Sirf office", U.GOLD_LIGHT, 0xFF92400E));
        root.addView(top);

        scroll = new ScrollView(this);
        scroll.setVerticalScrollBarEnabled(false);
        body = U.col(this);
        body.setPadding(0, 0, 0, dp(60));
        scroll.addView(body);
        root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(root);

        if (unlocked()) show(home()); else show(lock());
    }

    // ---------------- navigation ----------------

    void show(Runnable p) { page = p; body.removeAllViews(); scroll.scrollTo(0, 0); p.run(); }

    void go(Runnable p) { if (page != null) stack.add(page); show(p); }

    @Override
    public void onBackPressed() {
        hideKeyboard();
        if (stack.isEmpty()) { finish(); return; }
        show(stack.remove(stack.size() - 1));
    }

    void title(String t) { titleView.setText(t); }

    boolean unlocked() { return prefs.getLong("admin_until", 0) > System.currentTimeMillis(); }

    static String sha256(String s) {
        try {
            byte[] h = java.security.MessageDigest.getInstance("SHA-256").digest(s.getBytes("UTF-8"));
            StringBuilder b = new StringBuilder();
            for (byte x : h) b.append(String.format("%02x", x & 0xff));
            return b.toString();
        } catch (Exception e) { return ""; }
    }

    void hideKeyboard() {
        View f = getCurrentFocus();
        if (f != null) ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(f.getWindowToken(), 0);
    }

    void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }

    /** Run work on a background thread, then done(error or null) on the main thread. */
    void bg(final Callable work, final Done done) {
        new Thread(new Runnable() {
            public void run() {
                String err = null;
                try { work.call(); } catch (Throwable t) { err = String.valueOf(t.getMessage()); }
                final String e = err;
                ui.post(new Runnable() { public void run() { if (!isFinishing()) done.done(e); } });
            }
        }).start();
    }
    interface Callable { void call() throws Exception; }
    interface Done { void done(String error); }

    // ---------------- small views ----------------

    EditText input(LinearLayout parent, String hint, int type) {
        EditText e = new EditText(this);
        e.setHint(hint);
        e.setInputType(type);
        e.setTextSize(15);
        e.setTextColor(U.INK);
        e.setHintTextColor(0xFF9CA3AF);
        e.setBackground(U.roundStroke(0xFFF9FAFB, dp(14), dp(1), U.LINE));
        e.setPadding(dp(14), dp(11), dp(14), dp(11));
        if (parent != null) parent.addView(e, U.lpm(this, -1, -2, 0, 6, 0, 0));
        return e;
    }

    TextView label(LinearLayout parent, String s) {
        TextView t = U.text(this, s, 12.5f, U.MUTED, U.BOLD);
        t.setPadding(dp(2), dp(12), 0, 0);
        parent.addView(t);
        return t;
    }

    TextView smallButton(String s, int color) {
        TextView b = U.text(this, s, 13, color, U.BOLD);
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(14), dp(8), dp(14), dp(8));
        b.setBackground(U.ripple(U.roundStroke(Color.WHITE, dp(18), dp(1), U.LINE), 0x22035E43));
        return b;
    }

    LinearLayout pad(LinearLayout c) {
        LinearLayout w = U.col(this);
        w.setPadding(dp(16), 0, dp(16), 0);
        w.addView(c);
        return w;
    }

    // ---------------- lock ----------------

    Runnable lock() {
        return new Runnable() {
            public void run() {
                title("Admin panel");
                LinearLayout card = U.card(AdminScreen.this);
                card.addView(U.h3(AdminScreen.this, "Password daalo"));
                card.addView(U.small(AdminScreen.this, "Website admin wala hi password."));
                final EditText pass = input(card, "Password", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
                TextView go = U.button(AdminScreen.this, "Kholo", U.GREEN, Color.WHITE, R.drawable.ic_shield);
                go.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        if (!PASS_SHA256.equals(sha256(pass.getText().toString()))) { pass.setError("Galat password"); return; }
                        prefs.edit().putLong("admin_until", System.currentTimeMillis() + 30L * 86400000L).apply();
                        hideKeyboard();
                        show(home());
                    }
                });
                card.addView(go, U.lpm(AdminScreen.this, -1, -2, 0, 16, 0, 0));
                body.addView(card, U.lpm(AdminScreen.this, -1, -2, 16, 12, 16, 0));
            }
        };
    }

    // ---------------- home ----------------

    Runnable home() {
        return new Runnable() {
            public void run() {
                title("Admin panel");
                // header card
                LinearLayout hc = U.col(AdminScreen.this);
                android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(
                        android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{U.GREEN, U.GREEN_DARK});
                g.setCornerRadius(dp(24));
                hc.setBackground(g);
                U.soft(hc);
                hc.setPadding(dp(18), dp(18), dp(18), dp(18));
                String[] wd = {"Ravivar", "Somvar", "Mangalvar", "Budhvar", "Guruvar", "Shukravar", "Shanivar"};
                Calendar cal = Calendar.getInstance();
                hc.addView(U.text(AdminScreen.this, wd[cal.get(Calendar.DAY_OF_WEEK) - 1] + ", " + shortDate(today()), 13, 0xB3FFFFFF, U.MEDIUM));
                hc.addView(U.text(AdminScreen.this, "Sanzari control room", 22, Color.WHITE, U.BOLD));
                TextView live = U.chip(AdminScreen.this, "●  CRM aur Firebase se live", 0x33FFFFFF, Color.WHITE);
                hc.addView(live, U.lpm(AdminScreen.this, -2, -2, 0, 10, 0, 0));
                body.addView(hc, U.lpm(AdminScreen.this, -1, -2, 16, 8, 16, 0));

                LinearLayout dash = U.col(AdminScreen.this);
                dash.setPadding(dp(16), dp(12), 0, 0);
                LinearLayout dashIn = U.col(AdminScreen.this);
                dashIn.setPadding(0, 0, dp(16), 0);
                dash.addView(dashIn);
                body.addView(dash);
                if (dashBookings != null) renderDash(dashIn); else loadDash(dashIn);

                body.addView(U.section(AdminScreen.this, "Trip notifications", "Group ko update bhejo, auto notifications on/off"));
                LinearLayout g0 = grid();
                tile(g0, R.drawable.ic_send, "Group update bhejo", "Time change, hotel, weather: sirf us group ke customers ko", new View.OnClickListener() {
                    public void onClick(View v) { go(groupUpdatePage(null)); } });
                tile(g0, R.drawable.ic_calendar, "Auto notifications", "Countdown, tickets, roz ka plan on/off + bheje gaye updates", new View.OnClickListener() {
                    public void onClick(View v) { go(notifyHome()); } });
                body.addView(pad(g0));

                body.addView(U.section(AdminScreen.this, "App badlo", "Customer app ke texts, photos aur lists"));
                LinearLayout g1 = grid();
                tile(g1, R.drawable.ic_home, "App content", "Banner, hero, dates, price, route, FAQ, trip plan, packing", new View.OnClickListener() {
                    public void onClick(View v) { go(contentEditor()); } });
                tile(g1, R.drawable.ic_chat, "App texts", "Har screen ka text, English / ગુજરાતી / Hinglish", new View.OnClickListener() {
                    public void onClick(View v) { go(textsEditor()); } });
                tile(g1, LISTS[0].icon, LISTS[0].title, LISTS[0].sub, openList(LISTS[0]));
                tile(g1, LISTS[1].icon, LISTS[1].title, LISTS[1].sub, openList(LISTS[1]));
                body.addView(pad(g1));

                body.addView(U.section(AdminScreen.this, "Website aur CRM", "Website ke texts aur lists, app me bhi dikhti hain"));
                LinearLayout g2 = grid();
                tile(g2, R.drawable.ic_place, "Website texts", "Home aur Kashmir page ke texts, price aur photos", new View.OnClickListener() {
                    public void onClick(View v) { go(siteEditor()); } });
                for (int i = 2; i < LISTS.length; i++) tile(g2, LISTS[i].icon, LISTS[i].title, LISTS[i].sub, openList(LISTS[i]));
                evenUp(g2);
                body.addView(pad(g2));

                TextView lockB = U.text(AdminScreen.this, "Admin lock karo", 14, U.MUTED, U.MEDIUM);
                lockB.setGravity(Gravity.CENTER);
                lockB.setPadding(0, dp(28), 0, dp(4));
                lockB.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) { prefs.edit().remove("admin_until").apply(); finish(); }
                });
                body.addView(lockB);
                TextView ver = U.small(AdminScreen.this, "Update " + bundleVersion() + " · Firebase se kuch delete nahi hota");
                ver.setGravity(Gravity.CENTER);
                body.addView(ver);
            }
        };
    }

    // ---------------- trip notifications (group updates + automatic) ----------------

    static final int SAFF = 0xFFEF7B10;
    static final String[][] UPDATE_TYPES = {{"time", "🕒", "Time change"}, {"transport", "🚌", "Bus / Train"}, {"hotel", "🏨", "Hotel"},
            {"weather", "❄️", "Weather"}, {"payment", "💳", "Payment"}, {"general", "📢", "General"}};
    static final String[][] AUTO_TYPES = {
            {"saved", "✅", "My Trip add hote hi", "\"Your Kashmir trip on 15 Dec is saved\""},
            {"countdown", "📅", "Countdown: 15, 7, 3, 2, 1 din + aaj", "Packing, thand, \"starts in 2 days\", tour ke din subah"},
            {"tickets", "🎫", "Ticket aate hi (jaana / return / flight)", "Coach + seat ke saath, download"},
            {"dayplan", "🗺️", "Tour me har subah aaj ka plan", "Day 2 se Day 8, subah 8 baje ke baad"},
            {"returnTrain", "🚆", "Return train 1 din pehle", "Coach aur seat ke saath"},
            {"review", "⭐", "Ghar pahunch ke review", "Google review link (niche set karo)"},
            {"pdfClean", "🗑️", "PDF delete se 7 din pehle", "3 mahine wala auto-clean"}};
    /** appDevices per group date (phones whose My Trip is on that group). */
    static java.util.Map<String, Integer> devCounts;

    static java.util.Map<String, Integer> countDevices(List<JSONObject> devs) {
        java.util.Map<String, Integer> m = new java.util.HashMap<String, Integer>();
        for (JSONObject d : devs) {
            String g = d.optString("groupDate");
            if (g.length() < 10) continue;
            g = g.substring(0, 10);
            m.put(g, (m.containsKey(g) ? m.get(g) : 0) + 1);
        }
        return m;
    }

    int phones(String date) { return devCounts == null || !devCounts.containsKey(date) ? 0 : devCounts.get(date); }

    TextView emojiBubble(String e, int bg) {
        TextView t = U.text(this, e, 18, U.INK, U.REGULAR);
        t.setGravity(Gravity.CENTER);
        t.setBackground(U.round(bg, dp(12)));
        t.setLayoutParams(new LinearLayout.LayoutParams(dp(40), dp(40)));
        return t;
    }

    Runnable notifyHome() {
        return new Runnable() {
            public void run() {
                title("Trip notifications");
                final LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                body.addView(c);
                TextView send = U.button(AdminScreen.this, "Group update bhejo", SAFF, Color.WHITE, R.drawable.ic_send);
                send.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(groupUpdatePage(null)); } });
                c.addView(send, U.lpm(AdminScreen.this, -1, -2, 0, 4, 0, 0));
                final LinearLayout stats = U.col(AdminScreen.this);
                c.addView(stats, U.lpm(AdminScreen.this, -1, -2, 0, 12, 0, 0));

                label(c, "AUTO NOTIFICATIONS (ON / OFF)");
                final LinearLayout auto = card();
                auto.setPadding(dp(12), dp(4), dp(12), dp(4));
                c.addView(auto, U.lpm(AdminScreen.this, -1, -2, 0, 8, 0, 0));
                final EditText review = input(null, "Google review link (https://g.page/r/...)", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
                c.addView(review, U.lpm(AdminScreen.this, -1, -2, 0, 10, 0, 0));
                TextView saveR = smallButton("Review link save karo", U.GREEN);
                c.addView(saveR, U.lpm(AdminScreen.this, -2, -2, 0, 8, 0, 0));
                saveR.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        final String url = review.getText().toString().trim();
                        bg(new Callable() { public void call() throws Exception { Fire.setFields("appConfig/notify", new JSONObject().put("reviewUrl", url)); } },
                                new Done() { public void done(String err) { toast(err == null ? "Save ho gaya" : "Nahi hua: " + err); } });
                    }
                });

                label(c, "BHEJE GAYE GROUP UPDATES");
                final LinearLayout hist = U.col(AdminScreen.this);
                c.addView(hist, U.lpm(AdminScreen.this, -1, -2, 0, 8, 0, 0));
                c.addView(U.small(AdminScreen.this, "Group update sirf us group ke customers ko jaata hai jinke phone me My Trip us date pe hai. Firebase se kuch delete nahi hota: chhupao karne pe sirf customers ko dikhna band hota hai."),
                        U.lpm(AdminScreen.this, -1, -2, 4, 12, 0, 0));
                final TextView wait = U.small(AdminScreen.this, "Load ho raha hai…");
                hist.addView(wait);

                final JSONObject[] cfg = new JSONObject[1];
                final List<JSONObject>[] got = new List[3];
                bg(new Callable() {
                    public void call() throws Exception {
                        cfg[0] = Fire.getDoc("appConfig/notify");
                        got[0] = Fire.listDocs("tourUpdates", "createdAt desc", 60);
                        got[1] = Fire.listDocs("tourUpdateSeen", null, 5000);
                        got[2] = Fire.listDocs("appDevices", null, 5000);
                    }
                }, new Done() {
                    public void done(String err) {
                        hist.removeView(wait);
                        if (err != null) { hist.addView(U.small(AdminScreen.this, "Data nahi aaya (" + err + ")")); return; }
                        devCounts = countDevices(got[2]);
                        final JSONObject conf = cfg[0] == null ? new JSONObject() : cfg[0];
                        review.setText(conf.optString("reviewUrl"));
                        // switches
                        for (int i = 0; i < AUTO_TYPES.length; i++) {
                            final String[] a = AUTO_TYPES[i];
                            LinearLayout r = U.row(AdminScreen.this);
                            r.setGravity(Gravity.CENTER_VERTICAL);
                            r.setPadding(0, dp(10), 0, dp(10));
                            r.addView(emojiBubble(a[1], i % 2 == 0 ? 0xFFE7F4EC : 0xFFFFF4E8));
                            LinearLayout tx = U.col(AdminScreen.this);
                            tx.setPadding(dp(12), 0, dp(8), 0);
                            tx.addView(U.text(AdminScreen.this, a[2], 14.5f, U.INK, U.BOLD));
                            tx.addView(U.small(AdminScreen.this, a[3]));
                            r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
                            final Switch sw = new Switch(AdminScreen.this);
                            sw.setChecked(conf.optBoolean(a[0], !"pdfClean".equals(a[0])));
                            sw.setOnCheckedChangeListener(new android.widget.CompoundButton.OnCheckedChangeListener() {
                                public void onCheckedChanged(android.widget.CompoundButton b, final boolean on) {
                                    bg(new Callable() { public void call() throws Exception { Fire.setFields("appConfig/notify", new JSONObject().put(a[0], on)); } },
                                            new Done() { public void done(String err) { toast(err == null ? (on ? "Chalu" : "Band") + ": " + a[2] : "Nahi hua: " + err); } });
                                }
                            });
                            r.addView(sw);
                            if (i > 0) auto.addView(U.divider(AdminScreen.this));
                            auto.addView(r);
                        }
                        // stats
                        java.util.Map<String, Integer> seen = new java.util.HashMap<String, Integer>();
                        for (JSONObject s : got[1]) { String id = s.optString("updateId"); seen.put(id, (seen.containsKey(id) ? seen.get(id) : 0) + 1); }
                        int week = 0, sentTo = 0, seenAll = 0;
                        long weekAgo = System.currentTimeMillis() - 7L * 86400000L;
                        for (JSONObject u : got[0]) {
                            if (Notifier.millis(u.optString("createdAt")) > weekAgo) week++;
                            sentTo += u.optInt("phones", 0);
                            seenAll += seen.containsKey(u.optString("_id")) ? seen.get(u.optString("_id")) : 0;
                        }
                        pairRow(stats, stat(R.drawable.ic_people, TINTS[0], String.valueOf(got[2].size()), "Phones me My Trip"),
                                stat(R.drawable.ic_send, TINTS[2], String.valueOf(week), "Is hafte bheje"));
                        if (sentTo > 0) stats.addView(U.small(AdminScreen.this, "Group updates: " + Math.min(100, seenAll * 100 / sentTo) + "% customers ne app me dekha"),
                                U.lpm(AdminScreen.this, -1, -2, 4, 0, 0, 0));
                        // history
                        if (got[0].isEmpty()) hist.addView(U.small(AdminScreen.this, "Abhi tak koi group update nahi bheja."));
                        LinearLayout hc = card();
                        hc.setPadding(dp(12), dp(4), dp(12), dp(4));
                        int n = 0;
                        for (final JSONObject u : got[0]) {
                            LinearLayout r = U.row(AdminScreen.this);
                            r.setGravity(Gravity.CENTER_VERTICAL);
                            r.setPadding(0, dp(10), 0, dp(10));
                            String em = "📢";
                            for (String[] t : UPDATE_TYPES) if (t[0].equals(u.optString("type"))) em = t[1];
                            r.addView(emojiBubble(em, u.optBoolean("hidden") ? 0xFFF1F5F9 : 0xFFFFF4E8));
                            LinearLayout tx = U.col(AdminScreen.this);
                            tx.setPadding(dp(12), 0, dp(8), 0);
                            String t = u.optString("title") + (u.optString("newTime").length() > 0 ? " – " + u.optString("newTime") : "");
                            tx.addView(U.text(AdminScreen.this, t, 14.5f, u.optBoolean("hidden") ? U.MUTED : U.INK, U.BOLD));
                            int sc = seen.containsKey(u.optString("_id")) ? seen.get(u.optString("_id")) : 0;
                            tx.addView(U.small(AdminScreen.this, shortDate(u.optString("groupDate")) + " group · " + u.optInt("phones", 0) + " phones · " + sc + " ne dekha"
                                    + (u.optBoolean("hidden") ? " · chhupa hua" : u.optBoolean("pin") ? " · 📌 pin" : "")));
                            r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
                            r.addView(U.text(AdminScreen.this, Plus.ago(Notifier.millis(u.optString("createdAt"))), 11, U.MUTED, U.MEDIUM));
                            r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { updateActions(u); } });
                            if (n++ > 0) hc.addView(U.divider(AdminScreen.this));
                            hc.addView(r);
                        }
                        if (n > 0) hist.addView(hc);
                    }
                });
            }
        };
    }

    /** Pin / unpin or hide an update (never deleted). */
    void updateActions(final JSONObject u) {
        final boolean pin = u.optBoolean("pin"), hidden = u.optBoolean("hidden");
        String[] items = {pin ? "Pin hatao (upar se hatao)" : "Upar pin karo", hidden ? "Customers ko phir dikhao" : "Customers se chhupao"};
        new AlertDialog.Builder(getActivity()).setTitle(u.optString("title")).setItems(items, new DialogInterface.OnClickListener() {
            public void onClick(DialogInterface d, final int w) {
                bg(new Callable() {
                    public void call() throws Exception {
                        Fire.setFields("tourUpdates/" + u.optString("_id"), w == 0 ? new JSONObject().put("pin", !pin) : new JSONObject().put("hidden", !hidden));
                    }
                }, new Done() { public void done(String err) { toast(err == null ? "Ho gaya" : "Nahi hua: " + err); if (err == null) show(notifyHome()); } });
            }
        }).setNegativeButton("Band karo", null).show();
    }

    Runnable groupUpdatePage(final String preDate) {
        return new Runnable() {
            public void run() {
                title("Group update bhejo");
                if (dashBatches == null || devCounts == null) {
                    final TextView w = U.small(AdminScreen.this, "Groups load ho rahe hain…");
                    w.setPadding(dp(20), dp(10), 0, 0);
                    body.addView(w);
                    final List<JSONObject>[] got = new List[3];
                    bg(new Callable() {
                        public void call() throws Exception {
                            if (dashBatches == null) { got[0] = Fire.crmDocs("tourBatches"); got[1] = Fire.crmDocs("tourBookings"); }
                            got[2] = Fire.listDocs("appDevices", null, 5000);
                        }
                    }, new Done() {
                        public void done(String err) {
                            if (err != null) { w.setText("Data nahi aaya (" + err + "). Internet check karo."); return; }
                            if (got[0] != null) { dashBatches = got[0]; dashBookings = got[1]; }
                            devCounts = countDevices(got[2]);
                            show(groupUpdatePage(preDate));
                        }
                    });
                    return;
                }
                final String[] sel = {preDate, "time"};
                LinearLayout c = U.col(AdminScreen.this);
                body.addView(c);
                TextView l1 = label(c, "1 · GROUP CHUNO");
                l1.setPadding(dp(20), dp(6), 0, dp(6));
                // groups: upcoming and the ones still on tour (left up to 10 days ago)
                String from = MainScreen.isoOf(Data.addDays(new java.util.Date(), -10));
                final List<Group> gs = new ArrayList<Group>();
                for (Group g : groups(dashBatches, dashBookings)) if (g.date.compareTo(from) >= 0) gs.add(g);
                if (sel[0] == null && !gs.isEmpty()) {
                    sel[0] = gs.get(0).date;
                    for (Group g : gs) if (g.date.compareTo(today()) >= 0) { sel[0] = g.date; break; }
                }
                HorizontalScrollView hs = new HorizontalScrollView(AdminScreen.this);
                hs.setHorizontalScrollBarEnabled(false);
                final LinearLayout strip = U.row(AdminScreen.this);
                strip.setPadding(dp(16), 0, dp(6), dp(4));
                hs.addView(strip);
                c.addView(hs);
                final TextView sendB = U.button(AdminScreen.this, "Send", SAFF, Color.WHITE, R.drawable.ic_send);
                final Runnable[] paint = new Runnable[1];
                paint[0] = new Runnable() {
                    public void run() {
                        strip.removeAllViews();
                        for (final Group g : gs) {
                            boolean on = g.date.equals(sel[0]);
                            LinearLayout k = U.col(AdminScreen.this);
                            k.setBackground(on ? U.round(MainScreen.BRAND_GREEN, dp(18)) : U.roundStroke(Color.WHITE, dp(18), dp(1.5f), U.LINE));
                            k.setPadding(dp(14), dp(12), dp(14), dp(12));
                            int fg = on ? Color.WHITE : U.INK;
                            k.addView(U.text(AdminScreen.this, g.title.length() > 0 ? g.title : "Kashmir", 11.5f, on ? 0xCCFFFFFF : U.MUTED, U.MEDIUM));
                            k.addView(U.text(AdminScreen.this, shortDate(g.date), 19, fg, U.BOLD));
                            k.addView(U.text(AdminScreen.this, g.people + " yatri · " + g.bookings + " booking", 12, on ? 0xE6FFFFFF : U.MUTED, U.REGULAR));
                            TextView ph = U.chip(AdminScreen.this, "📱 " + phones(g.date) + " ke app me", on ? 0x2EFFFFFF : 0xFFF4F3EF, fg);
                            k.addView(ph, U.lpm(AdminScreen.this, -2, -2, 0, 6, 0, 0));
                            k.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { sel[0] = g.date; paint[0].run(); } });
                            strip.addView(k, U.lpm(AdminScreen.this, dp(150), -2, 0, 0, 10, 0));
                        }
                        sendB.setText(sel[0] == null ? "Pehle group chuno" : "Send to " + shortDate(sel[0]) + " group (" + phones(sel[0]) + " phones)");
                    }
                };
                if (gs.isEmpty()) c.addView(U.small(AdminScreen.this, "CRM me koi aane wala group nahi mila."));

                LinearLayout f = U.col(AdminScreen.this);
                f.setPadding(dp(16), 0, dp(16), 0);
                c.addView(f);
                label(f, "2 · KIS BAARE ME");
                final List<TextView> typeViews = new ArrayList<TextView>();
                LinearLayout grid = U.col(AdminScreen.this);
                LinearLayout rowT = null;
                for (int i = 0; i < UPDATE_TYPES.length; i++) {
                    final String[] t = UPDATE_TYPES[i];
                    if (i % 3 == 0) { rowT = U.row(AdminScreen.this); grid.addView(rowT, U.lpm(AdminScreen.this, -1, -2, 0, 6, 0, 0)); }
                    final TextView tv = U.text(AdminScreen.this, t[1] + "\n" + t[2], 12.5f, U.INK, U.BOLD);
                    tv.setGravity(Gravity.CENTER);
                    tv.setPadding(dp(4), dp(9), dp(4), dp(9));
                    tv.setTag(t[0]);
                    typeViews.add(tv);
                    tv.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) {
                            sel[1] = t[0];
                            for (TextView x : typeViews) {
                                boolean on = x.getTag().equals(sel[1]);
                                x.setBackground(on ? U.roundStroke(0xFFFFF4E8, dp(14), dp(1.5f), SAFF) : U.roundStroke(Color.WHITE, dp(14), dp(1.5f), U.LINE));
                                x.setTextColor(on ? 0xFFB45309 : U.INK);
                            }
                        }
                    });
                    LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
                    lp.setMargins(i % 3 == 0 ? 0 : dp(4), 0, i % 3 == 2 ? 0 : dp(4), 0);
                    rowT.addView(tv, lp);
                }
                f.addView(grid);
                typeViews.get(0).performClick();

                label(f, "3 · MESSAGE");
                final EditText title = input(f, "Title, jaise: Bus departure time changed", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
                LinearLayout tr = U.row(AdminScreen.this);
                final EditText oldT = input(null, "Purana time (optional)", InputType.TYPE_CLASS_TEXT);
                final EditText newT = input(null, "Naya time (optional)", InputType.TYPE_CLASS_TEXT);
                newT.setBackground(U.roundStroke(0xFFF9FAFB, dp(14), dp(1.5f), MainScreen.BRAND_GREEN));
                LinearLayout.LayoutParams a = new LinearLayout.LayoutParams(0, -2, 1); a.setMargins(0, dp(6), dp(5), 0);
                LinearLayout.LayoutParams b = new LinearLayout.LayoutParams(0, -2, 1); b.setMargins(dp(5), dp(6), 0, 0);
                tr.addView(oldT, a);
                tr.addView(newT, b);
                f.addView(tr);
                final EditText place = input(f, "Jagah (optional), jaise: Bhuj bus stand", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
                final EditText detail = input(f, "Detail, jaise: Bus ab late niklegi. Please time pe pahunch jana.", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
                detail.setMinLines(3);
                detail.setGravity(Gravity.TOP);
                final Switch push = switchRow(f, "Phone pe notification bhi bhejo", true);
                final Switch pin = switchRow(f, "My Trip me upar pin karo", true);
                f.addView(sendB, U.lpm(AdminScreen.this, -1, -2, 0, 16, 0, 0));
                TextView note = U.small(AdminScreen.this, "Sirf is group ke jo customer My Trip me hai unko jayega. Baaki groups ko nahi. Jinke phone me naya app (v6) hai unko phone pe notification, baaki ko app kholne pe My Trip me dikhega.");
                note.setGravity(Gravity.CENTER);
                f.addView(note, U.lpm(AdminScreen.this, -1, -2, 8, 8, 8, 0));
                paint[0].run();
                sendB.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        hideKeyboard();
                        if (sel[0] == null) { toast("Pehle group chuno"); return; }
                        final String t = title.getText().toString().trim();
                        if (t.length() == 0) { title.setError("Title likho"); return; }
                        final String date = sel[0];
                        new AlertDialog.Builder(getActivity()).setTitle("Bhej dein?")
                                .setMessage(shortDate(date) + " group ke " + phones(date) + " phones ko:\n\n" + t)
                                .setPositiveButton("Haan, bhejo", new DialogInterface.OnClickListener() {
                                    public void onClick(DialogInterface d, int w) {
                                        bg(new Callable() {
                                            public void call() throws Exception {
                                                Fire.addDoc("tourUpdates", new JSONObject().put("groupDate", date).put("type", sel[1]).put("title", t)
                                                        .put("body", detail.getText().toString().trim()).put("oldTime", oldT.getText().toString().trim())
                                                        .put("newTime", newT.getText().toString().trim()).put("place", place.getText().toString().trim())
                                                        .put("push", push.isChecked()).put("pin", pin.isChecked()).put("hidden", false)
                                                        .put("phones", phones(date)).put("by", "admin app"));
                                            }
                                        }, new Done() {
                                            public void done(String err) {
                                                if (err != null) { toast("Nahi gaya: " + err); return; }
                                                toast("Bhej diya ✓");
                                                onBackPressed();
                                            }
                                        });
                                    }
                                }).setNegativeButton("Ruko", null).show();
                    }
                });
            }
        };
    }

    Switch switchRow(LinearLayout parent, String text, boolean on) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setBackground(U.round(Color.WHITE, dp(14)));
        r.setPadding(dp(14), dp(10), dp(10), dp(10));
        r.addView(U.text(this, text, 14, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        Switch s = new Switch(this);
        s.setChecked(on);
        r.addView(s);
        parent.addView(r, U.lpm(this, -1, -2, 0, 10, 0, 0));
        return s;
    }

    View.OnClickListener openList(final Coll c) {
        return new View.OnClickListener() { public void onClick(View v) { go(listPage(c)); } };
    }

    void evenUp(LinearLayout grid) {
        LinearLayout row = (LinearLayout) grid.getChildAt(grid.getChildCount() - 1);
        if (row != null && row.getChildCount() == 1) {
            ((LinearLayout.LayoutParams) row.getChildAt(0).getLayoutParams()).setMargins(0, 0, dp(5), 0);
            View sp = new View(this);
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, 1, 1);
            p.setMargins(dp(5), 0, 0, 0);
            row.addView(sp, p);
        }
    }

    /** Two-column grid built from rows. */
    LinearLayout grid() { return U.col(this); }

    void tile(LinearLayout grid, int icon, String title, String sub, View.OnClickListener l) {
        LinearLayout row = grid.getChildCount() > 0 ? (LinearLayout) grid.getChildAt(grid.getChildCount() - 1) : null;
        if (row == null || row.getChildCount() >= 2) {
            row = U.row(this);
            grid.addView(row, U.lpm(this, -1, -2, 0, 0, 0, 10));
        }
        LinearLayout t = U.col(this);
        t.setBackground(U.ripple(U.round(Color.WHITE, dp(20)), 0x22035E43));
        U.soft(t);
        t.setPadding(dp(14), dp(14), dp(14), dp(14));
        FrameLayout ic = new FrameLayout(this);
        int[] tc = tint(title);
        ic.setBackground(U.round(tc[1], dp(14)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, icon, tc[0], 22), ip);
        t.addView(ic, new LinearLayout.LayoutParams(dp(44), dp(44)));
        TextView tt = U.text(this, title, 15, U.INK, U.BOLD);
        tt.setPadding(0, dp(10), 0, dp(2));
        t.addView(tt);
        TextView ts = U.text(this, sub, 12, U.MUTED, U.REGULAR);
        ts.setMaxLines(3);
        t.addView(ts);
        t.setOnClickListener(l);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, -1, 1);
        p.setMargins(row.getChildCount() == 0 ? 0 : dp(5), 0, row.getChildCount() == 0 ? dp(5) : 0, 0);
        row.addView(t, p);
    }

    // ---------------- form engine ----------------

    /** Build fields for data into parent; getters collect the edited values. */
    void form(LinearLayout parent, F[] fields, JSONObject data, List<Get> getters, boolean allowUpload) {
        for (F fd : fields) {
            if (fd.type == HEAD) {
                TextView h = U.text(this, fd.label, 17, U.GREEN, U.BOLD);
                h.setPadding(dp(2), dp(22), 0, dp(2));
                parent.addView(h);
                continue;
            }
            field(parent, fd, data, getters, allowUpload);
        }
    }

    void field(LinearLayout parent, final F fd, JSONObject data, List<Get> getters, final boolean allowUpload) {
        label(parent, fd.label);
        final Object val = data.opt(fd.key);
        String sv = val == null || val == JSONObject.NULL ? "" : String.valueOf(val);
        switch (fd.type) {
            case BOOL: {
                final Switch sw = new Switch(this);
                sw.setChecked(val instanceof Boolean ? (Boolean) val : "true".equals(sv));
                parent.addView(sw, U.lpm(this, -2, -2, 0, 4, 0, 0));
                getters.add(new Get() { public void into(JSONObject o) throws Exception { o.put(fd.key, sw.isChecked()); } });
                break;
            }
            case CHOICE: {
                final String[] sel = {sv.length() > 0 ? sv : fd.choices[0]};
                LinearLayout row = U.row(this);
                final List<TextView> chips = new ArrayList<TextView>();
                for (final String ch : fd.choices) {
                    final TextView c = U.chip(this, ch, Color.WHITE, U.INK);
                    c.setPadding(dp(14), dp(8), dp(14), dp(8));
                    chips.add(c);
                    c.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) { sel[0] = ch; styleChoice(chips, sel[0]); }
                    });
                    row.addView(c, U.lpm(this, -2, -2, 0, 0, 8, 0));
                }
                styleChoice(chips, sel[0]);
                HorizontalScrollView h = new HorizontalScrollView(this);
                h.setHorizontalScrollBarEnabled(false);
                h.addView(row);
                parent.addView(h, U.lpm(this, -1, -2, 0, 6, 0, 0));
                getters.add(new Get() { public void into(JSONObject o) throws Exception { o.put(fd.key, sel[0]); } });
                break;
            }
            case LIST: {
                final LinearLayout box = U.col(this);
                parent.addView(box);
                JSONArray a = val instanceof JSONArray ? (JSONArray) val : new JSONArray();
                for (int i = 0; i < a.length(); i++) listRow(box, a.optString(i));
                TextView add = smallButton("+ Add", U.GREEN);
                add.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { listRow(box, "").requestFocus(); } });
                parent.addView(add, U.lpm(this, -2, -2, 0, 8, 0, 0));
                getters.add(new Get() {
                    public void into(JSONObject o) throws Exception {
                        JSONArray out = new JSONArray();
                        for (int i = 0; i < box.getChildCount(); i++) {
                            EditText e = (EditText) ((LinearLayout) box.getChildAt(i)).getChildAt(0);
                            String s = e.getText().toString().trim();
                            if (s.length() > 0) out.put(s);
                        }
                        o.put(fd.key, out);
                    }
                });
                break;
            }
            case TABLE: {
                final LinearLayout box = U.col(this);
                parent.addView(box);
                final List<List<Get>> rows = new ArrayList<List<Get>>();
                JSONArray a = val instanceof JSONArray ? (JSONArray) val : new JSONArray();
                for (int i = 0; i < a.length(); i++) tableRow(box, fd, a.optJSONObject(i) != null ? a.optJSONObject(i) : new JSONObject(), rows, allowUpload);
                TextView add = smallButton("+ Row add karo", U.GREEN);
                add.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) { tableRow(box, fd, new JSONObject(), rows, allowUpload); }
                });
                parent.addView(add, U.lpm(this, -2, -2, 0, 8, 0, 0));
                getters.add(new Get() {
                    public void into(JSONObject o) throws Exception {
                        JSONArray out = new JSONArray();
                        for (int i = 0; i < box.getChildCount(); i++) {
                            View card = box.getChildAt(i);
                            @SuppressWarnings("unchecked") List<Get> g = (List<Get>) card.getTag();
                            JSONObject r = new JSONObject();
                            for (Get x : g) x.into(r);
                            out.put(r);
                        }
                        o.put(fd.key, out);
                    }
                });
                break;
            }
            case IMAGE:
            case URLIMG: {
                LinearLayout row = U.row(this);
                row.setGravity(Gravity.CENTER_VERTICAL);
                final ImageView th = new ImageView(this);
                th.setScaleType(ImageView.ScaleType.CENTER_CROP);
                th.setBackground(U.round(0xFFE5E7EB, dp(12)));
                U.clip(th, dp(12));
                if (sv.length() > 0) Img.load(th, Live.fix(Fire.fixImage(sv)), 200);
                row.addView(th, new LinearLayout.LayoutParams(dp(64), dp(64)));
                LinearLayout col = U.col(this);
                final EditText e = input(null, fd.type == IMAGE && allowUpload ? "Photo link ya gallery" : "Photo link (https://…)", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
                e.setText(sv);
                e.setTextSize(13);
                col.addView(e, new LinearLayout.LayoutParams(-1, -2));
                if (fd.type == IMAGE && allowUpload) {
                    TextView pick = smallButton("📷 Gallery se photo", U.GREEN);
                    pick.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) {
                            pickImage(new ImageDone() {
                                public void done(String ref) { e.setText(ref); Img.load(th, ref, 200); }
                            });
                        }
                    });
                    col.addView(pick, U.lpm(this, -2, -2, 0, 6, 0, 0));
                }
                e.setOnFocusChangeListener(new View.OnFocusChangeListener() {
                    public void onFocusChange(View v, boolean has) {
                        String s = e.getText().toString().trim();
                        if (!has && s.length() > 0) Img.load(th, Live.fix(Fire.fixImage(s)), 200);
                    }
                });
                LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(0, -2, 1);
                cp.setMargins(dp(10), 0, 0, 0);
                row.addView(col, cp);
                parent.addView(row, U.lpm(this, -1, -2, 0, 6, 0, 0));
                getters.add(new Get() { public void into(JSONObject o) throws Exception { o.put(fd.key, e.getText().toString().trim()); } });
                break;
            }
            default: {
                int type = fd.type == NUM ? InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL
                        : fd.type == PHONE ? InputType.TYPE_CLASS_PHONE
                        : fd.type == LONG ? InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
                        : InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES;
                final EditText e = input(parent, fd.type == DATE ? "YYYY-MM-DD" : "", type);
                if (val instanceof Double && ((Double) val) == Math.floor((Double) val)) sv = String.valueOf(((Double) val).longValue());
                e.setText(sv);
                if (fd.type == LONG) { e.setMinLines(3); e.setGravity(Gravity.TOP | Gravity.START); }
                if (fd.type == DATE) {
                    e.setFocusable(false);
                    e.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) {
                            Calendar cal = Calendar.getInstance();
                            String cur = e.getText().toString();
                            if (cur.matches("\\d{4}-\\d{2}-\\d{2}.*")) {
                                cal.set(Integer.parseInt(cur.substring(0, 4)), Integer.parseInt(cur.substring(5, 7)) - 1, Integer.parseInt(cur.substring(8, 10)));
                            }
                            new DatePickerDialog(getActivity(), new DatePickerDialog.OnDateSetListener() {
                                public void onDateSet(android.widget.DatePicker d, int y, int m, int day) {
                                    e.setText(String.format(Locale.US, "%04d-%02d-%02d", y, m + 1, day));
                                }
                            }, cal.get(Calendar.YEAR), cal.get(Calendar.MONTH), cal.get(Calendar.DAY_OF_MONTH)).show();
                        }
                    });
                }
                getters.add(new Get() {
                    public void into(JSONObject o) throws Exception {
                        String s = e.getText().toString().trim();
                        if (fd.type == NUM) {
                            if (s.length() == 0) return;
                            try { o.put(fd.key, s.contains(".") ? (Object) Double.parseDouble(s) : (Object) Long.parseLong(s)); }
                            catch (NumberFormatException x) { o.put(fd.key, s); }
                        } else if (fd.type == PHONE) {
                            o.put(fd.key, s);
                        } else o.put(fd.key, s);
                    }
                });
            }
        }
    }

    void styleChoice(List<TextView> chips, String sel) {
        for (TextView c : chips) {
            boolean on = c.getText().toString().equals(sel);
            c.setBackground(on ? U.round(U.GREEN, dp(20)) : U.roundStroke(Color.WHITE, dp(20), dp(1), U.LINE));
            c.setTextColor(on ? Color.WHITE : U.INK);
        }
    }

    EditText listRow(final LinearLayout box, String v) {
        final LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        EditText e = input(null, "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        e.setText(v);
        r.addView(e, new LinearLayout.LayoutParams(0, -2, 1));
        TextView x = U.text(this, "✕", 16, U.MUTED, U.BOLD);
        x.setGravity(Gravity.CENTER);
        x.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { box.removeView(r); } });
        r.addView(x, new LinearLayout.LayoutParams(dp(40), dp(40)));
        box.addView(r, U.lpm(this, -1, -2, 0, 6, 0, 0));
        return e;
    }

    void tableRow(final LinearLayout box, F fd, JSONObject row, List<List<Get>> rows, boolean allowUpload) {
        final LinearLayout card = U.col(this);
        card.setBackground(U.roundStroke(Color.WHITE, dp(18), dp(1), U.LINE));
        card.setPadding(dp(12), dp(8), dp(12), dp(14));
        LinearLayout hdr = U.row(this);
        hdr.setGravity(Gravity.CENTER_VERTICAL);
        final TextView num = U.text(this, "#" + (box.getChildCount() + 1), 13, U.GREEN, U.BOLD);
        hdr.addView(num, new LinearLayout.LayoutParams(0, -2, 1));
        TextView up = smallButton("↑", U.INK);
        up.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                int i = box.indexOfChild(card);
                if (i > 0) { box.removeView(card); box.addView(card, i - 1); renumber(box); }
            }
        });
        hdr.addView(up);
        TextView rm = smallButton("Hatao", 0xFFB91C1C);
        rm.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                new AlertDialog.Builder(getActivity()).setMessage("Ye row list se hatani hai? (Save karne par hi lagega)")
                        .setPositiveButton("Haan", new DialogInterface.OnClickListener() {
                            public void onClick(DialogInterface d, int w) { box.removeView(card); renumber(box); }
                        }).setNegativeButton("Nahi", null).show();
            }
        });
        hdr.addView(rm, U.lpm(this, -2, -2, 8, 0, 0, 0));
        card.addView(hdr);
        List<Get> g = new ArrayList<Get>();
        form(card, fd.cols, row, g, allowUpload);
        card.setTag(g);
        rows.add(g);
        box.addView(card, U.lpm(this, -1, -2, 0, 10, 0, 0));
    }

    void renumber(LinearLayout box) {
        for (int i = 0; i < box.getChildCount(); i++) {
            LinearLayout hdr = (LinearLayout) ((LinearLayout) box.getChildAt(i)).getChildAt(0);
            ((TextView) hdr.getChildAt(0)).setText("#" + (i + 1));
        }
    }

    TextView saveBar(final View.OnClickListener l) {
        TextView save = U.button(this, "Save karo", U.GREEN, Color.WHITE, R.drawable.ic_check);
        save.setOnClickListener(l);
        return save;
    }

    // ---------------- app content ----------------

    /** CONTENT split at its headings: each section is opened and saved on its own. */
    static List<F[]> contentSections() {
        List<F[]> out = new ArrayList<F[]>();
        List<F> cur = null;
        for (F fd : CONTENT) {
            if (fd.type == HEAD) { if (cur != null) out.add(cur.toArray(new F[0])); cur = new ArrayList<F>(); }
            if (cur != null) cur.add(fd);
        }
        if (cur != null) out.add(cur.toArray(new F[0]));
        return out;
    }

    Runnable contentEditor() {
        return new Runnable() {
            public void run() {
                title("App content");
                LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                c.addView(U.small(AdminScreen.this, "Ek section kholo, badlo aur Save dabao."));
                final List<F[]> secs = contentSections();
                for (int i = 0; i < secs.size(); i++) {
                    final F[] sec = secs.get(i);
                    StringBuilder sub = new StringBuilder();
                    for (int k = 1; k < sec.length; k++) { if (sub.length() > 0) sub.append(", "); sub.append(sec[k].label); }
                    LinearLayout r = U.row(AdminScreen.this);
                    r.setGravity(Gravity.CENTER_VERTICAL);
                    r.setBackground(U.ripple(U.round(Color.WHITE, dp(16)), 0x22035E43));
                    U.soft(r);
                    r.setPadding(dp(14), dp(12), dp(10), dp(12));
                    LinearLayout t = U.col(AdminScreen.this);
                    t.addView(U.text(AdminScreen.this, sec[0].label, 15, U.INK, U.BOLD));
                    TextView st = U.text(AdminScreen.this, sub.toString(), 12.5f, U.MUTED, U.REGULAR);
                    st.setMaxLines(1);
                    st.setEllipsize(android.text.TextUtils.TruncateAt.END);
                    t.addView(st);
                    r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
                    r.addView(U.text(AdminScreen.this, "›", 22, U.MUTED, U.REGULAR));
                    r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(contentSection(sec)); } });
                    c.addView(r, U.lpm(AdminScreen.this, -1, -2, 0, 10, 0, 0));
                }
                body.addView(c);
            }
        };
    }

    Runnable contentSection(final F[] sec) {
        return new Runnable() {
            public void run() {
                title(sec[0].label);
                final JSONObject data = Live.current(AdminScreen.this);
                final List<Get> getters = new ArrayList<Get>();
                LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                F[] fields = new F[sec.length - 1];
                System.arraycopy(sec, 1, fields, 0, fields.length);
                form(c, fields, data, getters, true);
                final TextView status = U.text(AdminScreen.this, "", 13, U.MUTED, U.MEDIUM);
                c.addView(saveBar(new View.OnClickListener() {
                    public void onClick(View v) {
                        hideKeyboard();
                        final JSONObject out;
                        try {
                            out = new JSONObject(Live.current(AdminScreen.this).toString());
                            for (Get g : getters) g.into(out);
                        } catch (Exception e) { status.setText("Error: " + e.getMessage()); return; }
                        status.setText("Save ho raha hai…");
                        bg(new Callable() {
                            public void call() throws Exception {
                                Fire.setFields("appConfig/content", new JSONObject().put("json", out.toString()));
                            }
                        }, new Done() {
                            public void done(String err) {
                                if (err != null) { status.setText("Save nahi hua: " + err); return; }
                                Live.useNow(AdminScreen.this, out);
                                status.setText("✓ Save ho gaya. Sabke app me agli baar kholte hi dikhega.");
                                toast("Save ho gaya");
                            }
                        });
                    }
                }), U.lpm(AdminScreen.this, -1, -2, 0, 24, 0, 0));
                status.setPadding(0, dp(10), 0, 0);
                c.addView(status);
                body.addView(c);
            }
        };
    }

    // ---------------- dashboard (office CRM, read only) ----------------

    /** Soft colour pairs {strong, light} so each kind of thing is easy to spot. */
    static final int[][] TINTS = {
            {0xFF035E43, 0xFFE6F2EE}, // green
            {0xFF1D4ED8, 0xFFDBEAFE}, // blue
            {0xFFC2410C, 0xFFFFEDD5}, // orange
            {0xFF6D28D9, 0xFFEDE9FE}, // purple
            {0xFFBE185D, 0xFFFCE7F3}, // pink
            {0xFF0F766E, 0xFFCCFBF1}, // teal
            {0xFFB45309, 0xFFFEF3C7}, // amber
            {0xFF0369A1, 0xFFE0F2FE}, // sky
    };
    static final String[] MON = {"Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"};

    static int[] tint(String key) {
        String[] fixed = {"App content", "App texts", "Customers (My Trip)", "Train tickets", "Website texts", "Packages", "Enquiries (CRM)", "Bookings", "Website trips", "Notifications"};
        int[] pick = {0, 3, 1, 6, 7, 2, 4, 0, 5, 6};
        for (int i = 0; i < fixed.length; i++) if (fixed[i].equals(key)) return TINTS[pick[i]];
        String k = key.toLowerCase(Locale.US);
        if (k.matches(".*(confirm|convert|fully paid|ready|upcoming|live|completed|released|3ac).*")) return TINTS[0];
        if (k.matches(".*(new|pending|advance|follow).*")) return TINTS[2];
        if (k.matches(".*(lost|cancel).*")) return new int[]{0xFF475569, 0xFFE2E8F0};
        if (k.matches(".*(contacted|sleeper).*")) return TINTS[1];
        return TINTS[(key.hashCode() & 0x7fffffff) % TINTS.length];
    }

    static String inr(long v) {
        String s = String.valueOf(Math.abs(v));
        if (s.length() > 3) {
            String last = s.substring(s.length() - 3), rest = s.substring(0, s.length() - 3);
            StringBuilder b = new StringBuilder();
            while (rest.length() > 2) { b.insert(0, "," + rest.substring(rest.length() - 2)); rest = rest.substring(0, rest.length() - 2); }
            s = rest + b + "," + last;
        }
        return (v < 0 ? "-₹" : "₹") + s;
    }

    static String today() { return new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new java.util.Date()); }

    static int daysTo(String iso) {
        try {
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US);
            return (int) Math.round((f.parse(iso.substring(0, 10)).getTime() - f.parse(today()).getTime()) / 86400000.0);
        } catch (Exception e) { return 0; }
    }

    static String shortDate(String iso) {
        try { return Integer.parseInt(iso.substring(8, 10)) + " " + MON[Integer.parseInt(iso.substring(5, 7)) - 1]; } catch (Exception e) { return iso; }
    }

    /** One group date with its CRM bookings. */
    static class Group {
        String date, title = ""; int seats, people, bookings; long pending; List<JSONObject> list = new ArrayList<JSONObject>();
    }

    static List<Group> groups(List<JSONObject> batches, List<JSONObject> bookings) {
        java.util.TreeMap<String, Group> m = new java.util.TreeMap<String, Group>();
        for (JSONObject b : batches) {
            String d = b.optString("departureDate");
            if (d.length() < 10) continue;
            d = d.substring(0, 10);
            Group g = m.get(d);
            if (g == null) { g = new Group(); g.date = d; m.put(d, g); }
            if (g.title.length() == 0) g.title = b.optString("destination");
            g.seats += b.optInt("totalSeats", 0);
        }
        for (JSONObject b : bookings) {
            if ("Cancelled".equalsIgnoreCase(b.optString("bookingStatus"))) continue;
            String d = b.optString("tourDate");
            if (d.length() < 10) continue;
            d = d.substring(0, 10);
            Group g = m.get(d);
            if (g == null) { g = new Group(); g.date = d; g.title = b.optString("destination"); m.put(d, g); }
            g.list.add(b);
            g.bookings++;
            g.people += b.optInt("membersCount", 0);
            g.pending += b.optLong("pendingAmount", 0);
        }
        return new ArrayList<Group>(m.values());
    }

    LinearLayout card() {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(20)));
        U.soft(c);
        c.setPadding(dp(14), dp(14), dp(14), dp(14));
        return c;
    }

    View iconBubble(int icon, int[] t, int size) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.round(t[1], dp(size / 3)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(size / 2), dp(size / 2));
        ip.gravity = Gravity.CENTER;
        f.addView(U.icon(this, icon, t[0], size / 2), ip);
        f.setLayoutParams(new LinearLayout.LayoutParams(dp(size), dp(size)));
        return f;
    }

    TextView avatar(String name, int size) {
        String n = name.trim();
        String[] parts = n.split("\\s+");
        String ini = n.length() == 0 ? "?" : (parts[0].substring(0, 1) + (parts.length > 1 && parts[1].length() > 0 ? parts[1].substring(0, 1) : "")).toUpperCase(Locale.US);
        int[] t = TINTS[(n.toLowerCase(Locale.US).hashCode() & 0x7fffffff) % TINTS.length];
        TextView a = U.text(this, ini, size / 2.6f, t[0], U.BOLD);
        a.setGravity(Gravity.CENTER);
        a.setBackground(U.round(t[1], dp(size / 2)));
        a.setLayoutParams(new LinearLayout.LayoutParams(dp(size), dp(size)));
        return a;
    }

    View stat(int icon, int[] t, String value, String label) {
        LinearLayout c = card();
        c.addView(iconBubble(icon, t, 40));
        TextView v = U.text(this, value, 22, U.INK, U.BOLD);
        v.setPadding(0, dp(10), 0, 0);
        v.setMaxLines(1);
        c.addView(v);
        TextView l = U.text(this, label, 12, U.MUTED, U.MEDIUM);
        l.setMaxLines(2);
        c.addView(l);
        return c;
    }

    void pairRow(LinearLayout box, View a, View b) {
        LinearLayout r = U.row(this);
        LinearLayout.LayoutParams pa = new LinearLayout.LayoutParams(0, -1, 1);
        pa.setMargins(0, 0, dp(5), 0);
        LinearLayout.LayoutParams pb = new LinearLayout.LayoutParams(0, -1, 1);
        pb.setMargins(dp(5), 0, 0, 0);
        r.addView(a, pa);
        r.addView(b, pb);
        box.addView(r, U.lpm(this, -1, -2, 0, 0, 0, 10));
    }

    /** Thin rounded bar: filled part of total. */
    View bar(int filled, int total, int color) {
        LinearLayout b = U.row(this);
        b.setBackground(U.round(0xFFEEF0F2, dp(4)));
        if (total <= 0) total = Math.max(filled, 1);
        float f = Math.min(1f, filled / (float) total);
        View fill = new View(this);
        fill.setBackground(U.round(filled > total ? 0xFFDC2626 : color, dp(4)));
        b.addView(fill, new LinearLayout.LayoutParams(0, -1, Math.max(f, 0.02f)));
        b.addView(new View(this), new LinearLayout.LayoutParams(0, -1, Math.max(1f - f, 0.0001f)));
        b.setLayoutParams(new LinearLayout.LayoutParams(-1, dp(8)));
        return b;
    }

    View groupCard(final Group g, boolean wide) {
        int[] t = g.date.compareTo(today()) < 0 ? new int[]{0xFF475569, 0xFFE2E8F0} : TINTS[0];
        LinearLayout c = card();
        c.setBackground(U.ripple(U.round(Color.WHITE, dp(20)), 0x22035E43));
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout dateBox = U.col(this);
        dateBox.setGravity(Gravity.CENTER);
        dateBox.setBackground(U.round(t[1], dp(14)));
        TextView day = U.text(this, g.date.substring(8, 10), 20, t[0], U.BOLD);
        day.setGravity(Gravity.CENTER);
        dateBox.addView(day);
        TextView mon = U.text(this, MON[Integer.parseInt(g.date.substring(5, 7)) - 1].toUpperCase(Locale.US), 11, t[0], U.BOLD);
        mon.setGravity(Gravity.CENTER);
        dateBox.addView(mon);
        top.addView(dateBox, new LinearLayout.LayoutParams(dp(54), dp(58)));
        LinearLayout tt = U.col(this);
        tt.setPadding(dp(12), 0, 0, 0);
        TextView name = U.text(this, shortDate(g.date) + " group", 16, U.INK, U.BOLD);
        tt.addView(name);
        int d = daysTo(g.date);
        String when = d > 1 ? d + " din baaki" : d == 1 ? "Kal nikalna hai" : d == 0 ? "Aaj nikalna hai" : "Ho gaya";
        TextView ch = U.chip(this, when, d < 0 ? 0xFFF1F5F9 : d <= 7 ? 0xFFFFEDD5 : TINTS[0][1], d < 0 ? 0xFF475569 : d <= 7 ? 0xFFC2410C : TINTS[0][0]);
        tt.addView(ch, U.lpm(this, -2, -2, 0, 4, 0, 0));
        top.addView(tt, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(top);
        LinearLayout seatRow = U.row(this);
        seatRow.addView(U.text(this, "Yatri", 12.5f, U.MUTED, U.MEDIUM), new LinearLayout.LayoutParams(0, -2, 1));
        seatRow.addView(U.text(this, g.people + (g.seats > 0 ? " / " + g.seats : ""), 12.5f, g.seats > 0 && g.people > g.seats ? 0xFFDC2626 : U.INK, U.BOLD));
        c.addView(seatRow, U.lpm(this, -1, -2, 0, 14, 0, 6));
        c.addView(bar(g.people, g.seats, t[0]));
        LinearLayout foot = U.row(this);
        foot.setGravity(Gravity.CENTER_VERTICAL);
        foot.addView(U.text(this, g.bookings + " booking", 13, U.INK, U.MEDIUM), new LinearLayout.LayoutParams(0, -2, 1));
        foot.addView(g.pending > 0 ? U.chip(this, inr(g.pending) + " baaki", TINTS[2][1], TINTS[2][0]) : U.chip(this, "✓ Sab paid", TINTS[0][1], TINTS[0][0]));
        c.addView(foot, U.lpm(this, -1, -2, 0, 12, 0, 0));
        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(groupPage(g)); } });
        c.setLayoutParams(wide ? U.lpm(this, -1, -2, 0, 0, 0, 10) : U.lpm(this, dp(250), -2, 0, 0, 10, 0));
        return c;
    }

    static List<JSONObject> dashBatches, dashBookings;

    /** Fill the dashboard from the CRM (in the background); shows a short note when offline. */
    void loadDash(final LinearLayout box) {
        final TextView wait = U.text(this, "CRM se data aa raha hai…", 13, U.MUTED, U.MEDIUM);
        wait.setPadding(dp(4), dp(14), 0, dp(4));
        box.addView(wait);
        final List<JSONObject>[] got = new List[2];
        bg(new Callable() {
            public void call() throws Exception { got[0] = Fire.crmDocs("tourBatches"); got[1] = Fire.crmDocs("tourBookings"); }
        }, new Done() {
            public void done(String err) {
                box.removeView(wait);
                if (err != null) {
                    TextView e = U.text(AdminScreen.this, "CRM ka data abhi nahi aaya (" + err + "). Internet check karo.", 13, U.MUTED, U.MEDIUM);
                    e.setPadding(dp(4), dp(14), 0, dp(4));
                    box.addView(e);
                    return;
                }
                dashBatches = got[0];
                dashBookings = got[1];
                renderDash(box);
            }
        });
    }

    void renderDash(LinearLayout box) {
        List<Group> all = groups(dashBatches, dashBookings);
        String now = today();
        List<Group> up = new ArrayList<Group>();
        int bk = 0, ppl = 0; long pend = 0;
        for (Group g : all) {
            pend += g.pending;
            if (g.date.compareTo(now) >= 0) { up.add(g); bk += g.bookings; ppl += g.people; }
        }
        Group next = up.isEmpty() ? null : up.get(0);
        pairRow(box, stat(R.drawable.ic_check, TINTS[0], String.valueOf(bk), "Aane wali bookings"),
                stat(R.drawable.ic_people, TINTS[1], String.valueOf(ppl), "Aane wale yatri"));
        pairRow(box, stat(R.drawable.ic_ticket, TINTS[2], inr(pend), "Baaki payment (sab groups)"),
                stat(R.drawable.ic_calendar, TINTS[3], next == null ? "-" : shortDate(next.date),
                        next == null ? "Koi group nahi" : "Agla group · " + (daysTo(next.date) <= 0 ? "aaj" : daysTo(next.date) + " din")));

        LinearLayout hdr = U.row(this);
        hdr.setGravity(Gravity.CENTER_VERTICAL);
        hdr.setPadding(dp(4), dp(18), 0, dp(10));
        hdr.addView(U.text(this, "Aane wale groups", 18, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        TextView allB = U.text(this, "Sab groups ›", 13.5f, U.GREEN, U.BOLD);
        allB.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(allGroupsPage()); } });
        hdr.addView(allB);
        box.addView(hdr);
        if (up.isEmpty()) {
            box.addView(U.small(this, "Abhi koi aane wala group nahi."));
            return;
        }
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        hs.setClipToPadding(false);
        LinearLayout strip = U.row(this);
        strip.setPadding(0, dp(2), 0, dp(6));
        for (Group g : up) strip.addView(groupCard(g, false));
        hs.addView(strip);
        box.addView(hs, new LinearLayout.LayoutParams(-1, -2));
    }

    Runnable allGroupsPage() {
        return new Runnable() {
            public void run() {
                title("Sab groups");
                LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                c.addView(U.small(AdminScreen.this, "CRM ki group dates. Upar aane wale, niche puraane."), U.lpm(AdminScreen.this, -1, -2, 0, 0, 0, 10));
                List<Group> all = groups(dashBatches, dashBookings);
                List<Group> past = new ArrayList<Group>();
                String now = today();
                for (Group g : all) { if (g.date.compareTo(now) >= 0) c.addView(groupCard(g, true)); else past.add(0, g); }
                if (!past.isEmpty()) {
                    TextView h = U.text(AdminScreen.this, "Puraane groups", 16, U.MUTED, U.BOLD);
                    h.setPadding(dp(4), dp(14), 0, dp(8));
                    c.addView(h);
                    for (Group g : past) c.addView(groupCard(g, true));
                }
                body.addView(c);
            }
        };
    }

    Runnable groupPage(final Group g) {
        return new Runnable() {
            public void run() {
                title(shortDate(g.date) + " group");
                LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                LinearLayout hc = U.col(AdminScreen.this);
                android.graphics.drawable.GradientDrawable gd = new android.graphics.drawable.GradientDrawable(
                        android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{U.GREEN, U.GREEN_DARK});
                gd.setCornerRadius(dp(24));
                hc.setBackground(gd);
                hc.setPadding(dp(18), dp(16), dp(18), dp(16));
                hc.addView(U.text(AdminScreen.this, g.title.length() > 0 ? g.title : "Group tour", 13, 0xCCFFFFFF, U.MEDIUM));
                hc.addView(U.text(AdminScreen.this, shortDate(g.date) + " " + g.date.substring(0, 4), 24, Color.WHITE, U.BOLD));
                LinearLayout nums = U.row(AdminScreen.this);
                nums.setPadding(0, dp(12), 0, 0);
                String[][] cells = {{String.valueOf(g.bookings), "booking"}, {g.people + (g.seats > 0 ? "/" + g.seats : ""), "yatri"}, {inr(g.pending), "baaki"}};
                for (String[] cell : cells) {
                    LinearLayout cc = U.col(AdminScreen.this);
                    cc.addView(U.text(AdminScreen.this, cell[0], 17, Color.WHITE, U.BOLD));
                    cc.addView(U.text(AdminScreen.this, cell[1], 12, 0xB3FFFFFF, U.REGULAR));
                    nums.addView(cc, new LinearLayout.LayoutParams(0, -2, 1));
                }
                hc.addView(nums);
                c.addView(hc, U.lpm(AdminScreen.this, -1, -2, 0, 0, 0, 14));
                TextView upd = U.button(AdminScreen.this, "Is group ko update bhejo", SAFF, Color.WHITE, R.drawable.ic_send);
                upd.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(groupUpdatePage(g.date)); } });
                c.addView(upd, U.lpm(AdminScreen.this, -1, -2, 0, 0, 0, 14));
                for (final JSONObject b : g.list) c.addView(bookingRow(b));
                c.addView(U.small(AdminScreen.this, "Ye data office CRM se hai. Badalna ho to CRM me badlo, yahan turant dikhega."), U.lpm(AdminScreen.this, -1, -2, 4, 10, 0, 0));
                body.addView(c);
            }
        };
    }

    View bookingRow(final JSONObject b) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setBackground(U.ripple(U.round(Color.WHITE, dp(18)), 0x22035E43));
        U.soft(r);
        r.setPadding(dp(12), dp(12), dp(10), dp(12));
        String name = b.optString("customerName").trim();
        r.addView(avatar(name, 44));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        TextView nm = U.text(this, name.length() > 0 ? name : "(bina naam)", 15, U.INK, U.BOLD);
        nm.setMaxLines(1);
        nm.setEllipsize(android.text.TextUtils.TruncateAt.END);
        t.addView(nm);
        t.addView(U.text(this, b.optString("customerPhone") + " · " + b.optInt("membersCount", 0) + " log", 12.5f, U.MUTED, U.REGULAR));
        LinearLayout chips = U.row(this);
        chips.setPadding(0, dp(6), 0, 0);
        boolean sl = b.optString("travelClass").toLowerCase(Locale.US).contains("sleeper");
        chips.addView(U.chip(this, sl ? "Sleeper" : "3AC", sl ? TINTS[7][1] : TINTS[3][1], sl ? TINTS[7][0] : TINTS[3][0]));
        long p = b.optLong("pendingAmount", 0);
        TextView pc = p > 0 ? U.chip(this, inr(p) + " baaki", TINTS[2][1], TINTS[2][0]) : U.chip(this, "✓ Paid", TINTS[0][1], TINTS[0][0]);
        chips.addView(pc, U.lpm(this, -2, -2, 6, 0, 0, 0));
        t.addView(chips);
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        View call = iconBubble(R.drawable.ic_call, TINTS[0], 40);
        call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(AdminScreen.this, b.optString("customerPhone")); } });
        r.addView(call);
        r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(bookingPage(b)); } });
        r.setLayoutParams(U.lpm(this, -1, -2, 0, 0, 0, 10));
        return r;
    }

    Runnable bookingPage(final JSONObject b) {
        return new Runnable() {
            public void run() {
                title("Booking");
                LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                LinearLayout top = card();
                LinearLayout tr = U.row(AdminScreen.this);
                tr.setGravity(Gravity.CENTER_VERTICAL);
                String name = b.optString("customerName").trim();
                tr.addView(avatar(name, 56));
                LinearLayout tt = U.col(AdminScreen.this);
                tt.setPadding(dp(12), 0, 0, 0);
                tt.addView(U.text(AdminScreen.this, name, 18, U.INK, U.BOLD));
                tt.addView(U.text(AdminScreen.this, b.optString("customerPhone") + (b.optString("city").length() > 0 ? " · " + b.optString("city") : ""), 13, U.MUTED, U.REGULAR));
                tt.addView(U.text(AdminScreen.this, b.optString("bookingNumber") + " · " + shortDate(b.optString("tourDate")) + " group", 12.5f, U.GREEN, U.MEDIUM));
                tr.addView(tt, new LinearLayout.LayoutParams(0, -2, 1));
                top.addView(tr);
                LinearLayout acts = U.row(AdminScreen.this);
                acts.setPadding(0, dp(14), 0, 0);
                TextView call = U.button(AdminScreen.this, "Call", U.GREEN, Color.WHITE, R.drawable.ic_call);
                call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(AdminScreen.this, b.optString("customerPhone")); } });
                TextView wa = U.button(AdminScreen.this, "WhatsApp", U.WA, Color.WHITE, R.drawable.ic_chat);
                wa.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.whatsapp(AdminScreen.this, "91" + Fire.phone10(b.optString("customerPhone")), ""); } });
                LinearLayout.LayoutParams l1 = new LinearLayout.LayoutParams(0, -2, 1); l1.setMargins(0, 0, dp(5), 0);
                LinearLayout.LayoutParams l2 = new LinearLayout.LayoutParams(0, -2, 1); l2.setMargins(dp(5), 0, 0, 0);
                acts.addView(call, l1);
                acts.addView(wa, l2);
                top.addView(acts);
                c.addView(top, U.lpm(AdminScreen.this, -1, -2, 0, 0, 0, 10));

                LinearLayout pay = card();
                pay.addView(U.h3(AdminScreen.this, "Payment"));
                long total = b.optLong("totalAmount", 0), adv = b.optLong("advancePaid", 0), pend = b.optLong("pendingAmount", 0);
                infoLine(pay, "Total", inr(total), U.INK);
                infoLine(pay, "Jama", inr(total - pend > 0 ? total - pend : adv), TINTS[0][0]);
                infoLine(pay, "Baaki", inr(pend), pend > 0 ? TINTS[2][0] : TINTS[0][0]);
                pay.addView(bar((int) Math.max(0, total - pend), (int) Math.max(1, total), TINTS[0][0]), U.lpm(AdminScreen.this, -1, dp(8), 0, 10, 0, 0));
                JSONArray hist = b.optJSONArray("paymentHistory");
                for (int i = 0; hist != null && i < hist.length(); i++) {
                    JSONObject h = hist.optJSONObject(i);
                    if (h == null) continue;
                    String when = h.optString("date");
                    infoLine(pay, (when.length() >= 10 ? shortDate(when) : "") + " · " + h.optString("paymentMethod", h.optString("paymentMode")), inr(h.optLong("amount", 0)), U.MUTED);
                }
                c.addView(pay, U.lpm(AdminScreen.this, -1, -2, 0, 0, 0, 10));

                LinearLayout trip = card();
                trip.addView(U.h3(AdminScreen.this, "Safar"));
                infoLine(trip, "Group", shortDate(b.optString("tourDate")) + " · " + b.optString("destination"), U.INK);
                infoLine(trip, "Train", b.optString("travelClass"), U.INK);
                infoLine(trip, "Log", b.optInt("adultsCount", 0) + " bade, " + b.optInt("kidsCount", 0) + " bachche", U.INK);
                if (b.optInt("couplesCount", 0) > 0) infoLine(trip, "Couple room", String.valueOf(b.optInt("couplesCount")), U.INK);
                infoLine(trip, "Booking ki", b.optString("bookedBy"), U.INK);
                JSONArray ms = b.optJSONArray("members");
                if (ms != null && ms.length() > 0) {
                    TextView mh = U.text(AdminScreen.this, "Yatri", 13, U.MUTED, U.BOLD);
                    mh.setPadding(0, dp(12), 0, dp(4));
                    trip.addView(mh);
                    for (int i = 0; i < ms.length(); i++) {
                        JSONObject m = ms.optJSONObject(i);
                        if (m == null) continue;
                        LinearLayout mr = U.row(AdminScreen.this);
                        mr.setGravity(Gravity.CENTER_VERTICAL);
                        mr.setPadding(0, dp(4), 0, dp(4));
                        mr.addView(avatar(m.optString("name"), 30));
                        TextView mt = U.text(AdminScreen.this, m.optString("name"), 14, U.INK, U.MEDIUM);
                        mt.setPadding(dp(10), 0, 0, 0);
                        mr.addView(mt, new LinearLayout.LayoutParams(0, -2, 1));
                        String age = m.optString("age");
                        mr.addView(U.text(AdminScreen.this, (age.length() > 0 ? age + " saal" : "") + (m.optString("gender").length() > 0 ? " · " + m.optString("gender") : ""), 12.5f, U.MUTED, U.REGULAR));
                        trip.addView(mr);
                    }
                }
                if (b.optString("specialNotes").trim().length() > 0) infoLine(trip, "Note", b.optString("specialNotes"), U.INK);
                c.addView(trip, U.lpm(AdminScreen.this, -1, -2, 0, 0, 0, 10));
                c.addView(U.small(AdminScreen.this, "Office CRM se, sirf dekhne ke liye."));
                body.addView(c);
            }
        };
    }

    void infoLine(LinearLayout box, String k, String v, int color) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(7), 0, 0);
        r.addView(U.text(this, k, 13.5f, U.MUTED, U.REGULAR), new LinearLayout.LayoutParams(0, -2, 1));
        TextView vt = U.text(this, v, 14, color, U.BOLD);
        vt.setGravity(Gravity.END);
        r.addView(vt, new LinearLayout.LayoutParams(0, -2, 1.4f));
        box.addView(r);
    }

    // ---------------- website texts and photos ----------------

    /** The list of website texts and photos with their defaults, published by the website itself. */
    static String siteRegistry() throws Exception {
        if (Fire.disabled) {
            String t = Fire.testDocs.get("url:site-texts.json");
            if (t == null) throw new Exception("offline");
            return t;
        }
        return Fire.get(U.SITE + "/site-texts.json?t=" + (System.currentTimeMillis() / 60000));
    }

    /** The owner's changes: siteConfig/texts holds one JSON string { key: { en, gu } }. */
    static JSONObject siteOverrides() throws Exception {
        JSONObject d = Fire.getDoc("siteConfig/texts");
        if (d == null) return new JSONObject();
        try { return new JSONObject(d.optString("json", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    static String siteValue(JSONObject ov, JSONObject item, String lang) {
        JSONObject v = ov.optJSONObject(item.optString("k"));
        String s = v == null ? "" : v.optString(lang, "").trim();
        return s.length() > 0 ? s : item.optString(lang, "");
    }

    Runnable siteEditor() {
        return new Runnable() {
            public void run() {
                title("Website texts");
                final LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                c.addView(U.small(AdminScreen.this, "sanzaritourism.com ke texts, price aur photos. Save karte hi website par turant badal jaata hai."));
                final TextView status = U.text(AdminScreen.this, "Load ho raha hai…", 13, U.MUTED, U.MEDIUM);
                status.setPadding(0, dp(12), 0, 0);
                c.addView(status);
                body.addView(c);
                final JSONObject[] reg = new JSONObject[1];
                final JSONObject[] ov = new JSONObject[1];
                bg(new Callable() {
                    public void call() throws Exception { reg[0] = new JSONObject(siteRegistry()); ov[0] = siteOverrides(); }
                }, new Done() {
                    public void done(String err) {
                        if (err != null) { status.setText("Load nahi hua (" + err + "). Internet check karke wapas kholo."); return; }
                        c.removeView(status);
                        JSONArray secs = reg[0].optJSONArray("sections");
                        for (int i = 0; secs != null && i < secs.length(); i++) {
                            final JSONObject sec = secs.optJSONObject(i);
                            JSONArray items = sec.optJSONArray("items");
                            int n = items == null ? 0 : items.length(), changed = 0;
                            for (int k = 0; k < n; k++) if (ov[0].has(items.optJSONObject(k).optString("k"))) changed++;
                            LinearLayout r = U.row(AdminScreen.this);
                            r.setGravity(Gravity.CENTER_VERTICAL);
                            r.setBackground(U.ripple(U.round(Color.WHITE, dp(16)), 0x22035E43));
                            U.soft(r);
                            r.setPadding(dp(14), dp(12), dp(10), dp(12));
                            LinearLayout t = U.col(AdminScreen.this);
                            t.addView(U.text(AdminScreen.this, sec.optString("title"), 15, U.INK, U.BOLD));
                            t.addView(U.text(AdminScreen.this, n + " cheezein" + (changed > 0 ? " · " + changed + " badli hui" : ""), 12.5f, changed > 0 ? U.GREEN : U.MUTED, U.REGULAR));
                            r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
                            r.addView(U.text(AdminScreen.this, "›", 22, U.MUTED, U.REGULAR));
                            r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(siteSection(sec, ov[0])); } });
                            c.addView(r, U.lpm(AdminScreen.this, -1, -2, 0, 10, 0, 0));
                        }
                    }
                });
            }
        };
    }

    Runnable siteSection(final JSONObject sec, final JSONObject ov) {
        return new Runnable() {
            public void run() {
                title(sec.optString("title"));
                final JSONArray items = sec.optJSONArray("items");
                final List<F> fields = new ArrayList<F>();
                final JSONObject data = new JSONObject();
                try {
                    for (int i = 0; items != null && i < items.length(); i++) {
                        JSONObject it = items.optJSONObject(i);
                        String k = it.optString("k"), label = it.optString("label");
                        boolean img = "image".equals(it.optString("type")), hasGu = it.has("gu");
                        int type = img ? IMAGE : it.optBoolean("long") ? LONG : TEXT;
                        fields.add(f(k + "|en", hasGu ? label + " · English" : label, type));
                        data.put(k + "|en", siteValue(ov, it, "en"));
                        if (hasGu) {
                            fields.add(f(k + "|gu", hasGu ? label + " · ગુજરાતી" : label, type));
                            data.put(k + "|gu", siteValue(ov, it, "gu"));
                        }
                    }
                } catch (Exception ignored) {}
                final List<Get> getters = new ArrayList<Get>();
                LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                c.addView(U.small(AdminScreen.this, "Koi box khali chhodoge to wahan purana (original) text ya photo wapas aa jayega."));
                form(c, fields.toArray(new F[0]), data, getters, true);
                final TextView status = U.text(AdminScreen.this, "", 13, U.MUTED, U.MEDIUM);
                c.addView(saveBar(new View.OnClickListener() {
                    public void onClick(View v) {
                        hideKeyboard();
                        final JSONObject out = new JSONObject();
                        try { for (Get g : getters) g.into(out); } catch (Exception e) { status.setText("Error: " + e.getMessage()); return; }
                        status.setText("Save ho raha hai…");
                        final JSONObject[] fresh = new JSONObject[1];
                        bg(new Callable() {
                            public void call() throws Exception {
                                // start from what is saved now, so a change made meanwhile on another phone is kept
                                JSONObject cur = siteOverrides();
                                for (int i = 0; items != null && i < items.length(); i++) {
                                    JSONObject it = items.optJSONObject(i);
                                    String k = it.optString("k");
                                    JSONObject val = new JSONObject();
                                    for (String lang : new String[]{"en", "gu"}) {
                                        if (!out.has(k + "|" + lang)) continue;
                                        String s = out.optString(k + "|" + lang).trim();
                                        if (s.length() > 0 && !s.equals(it.optString(lang, ""))) val.put(lang, s);
                                    }
                                    if (val.length() > 0) cur.put(k, val); else cur.remove(k);
                                }
                                Fire.setFields("siteConfig/texts", new JSONObject().put("json", cur.toString()));
                                fresh[0] = cur;
                            }
                        }, new Done() {
                            public void done(String err) {
                                if (err != null) { status.setText("Save nahi hua: " + err); return; }
                                try {
                                    java.util.Iterator<String> ks = ov.keys();
                                    List<String> old = new ArrayList<String>();
                                    while (ks.hasNext()) old.add(ks.next());
                                    for (String k : old) ov.remove(k);
                                    ks = fresh[0].keys();
                                    while (ks.hasNext()) { String k = ks.next(); ov.put(k, fresh[0].get(k)); }
                                } catch (Exception ignored) {}
                                status.setText("✓ Save ho gaya. Website par turant dikhega (page refresh karo).");
                                toast("Save ho gaya");
                            }
                        });
                    }
                }), U.lpm(AdminScreen.this, -1, -2, 0, 24, 0, 0));
                status.setPadding(0, dp(10), 0, 0);
                c.addView(status);
                body.addView(c);
            }
        };
    }

    // ---------------- app texts ----------------

    Runnable textsEditor() {
        return new Runnable() {
            public void run() {
                title("App texts");
                final LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                c.addView(U.small(AdminScreen.this, "Koi bhi text dhoondo, tap karo, aur English / ગુજરાતી / Hinglish me badlo. Khali chhodoge to purana text rahega."));
                final EditText q = input(c, "🔍 Text dhoondo (jaise: Book karo)", InputType.TYPE_CLASS_TEXT);
                final TextView count = U.small(AdminScreen.this, "");
                count.setPadding(dp(2), dp(8), 0, 0);
                c.addView(count);
                final LinearLayout list = U.col(AdminScreen.this);
                c.addView(list);
                body.addView(c);
                final JSONObject[] ov = {null};
                try { ov[0] = new JSONObject(prefs.getString("texts", "{}")); } catch (Exception e) { ov[0] = new JSONObject(); }
                final Runnable fill = new Runnable() {
                    public void run() { fillTexts(list, count, q.getText().toString().trim().toLowerCase(Locale.US), ov[0]); }
                };
                q.addTextChangedListener(new TextWatcher() {
                    public void beforeTextChanged(CharSequence s, int a, int b, int d) {}
                    public void onTextChanged(CharSequence s, int a, int b, int d) {}
                    public void afterTextChanged(Editable s) { ui.removeCallbacks(fill); ui.postDelayed(fill, 250); }
                });
                fill.run();
                // pick up the latest saved overrides from Firebase
                final JSONObject[] fresh = {null};
                bg(new Callable() {
                    public void call() throws Exception {
                        JSONObject d = Fire.getDoc("appConfig/texts");
                        fresh[0] = new JSONObject(d == null ? "{}" : d.optString("json", "{}"));
                    }
                }, new Done() {
                    public void done(String err) { if (err == null && fresh[0] != null) { ov[0] = fresh[0]; fill.run(); } }
                });
            }
        };
    }

    void fillTexts(final LinearLayout list, TextView count, String q, final JSONObject ov) {
        list.removeAllViews();
        int shown = 0, total = 0;
        for (final String k : sortedKeys()) {
            String[] b = L.builtIn(k);
            JSONArray o = ov.optJSONArray(k);
            String en = o != null && o.optString(0).length() > 0 ? o.optString(0) : b[0];
            if (q.length() > 0 && !(k.toLowerCase(Locale.US).contains(q) || en.toLowerCase(Locale.US).contains(q)
                    || b[1].contains(q) || (o != null && o.toString().toLowerCase(Locale.US).contains(q)))) continue;
            total++;
            if (shown >= 60) continue;
            shown++;
            LinearLayout r = U.col(this);
            r.setBackground(U.ripple(U.round(Color.WHITE, dp(16)), 0x22035E43));
            r.setPadding(dp(14), dp(10), dp(14), dp(10));
            LinearLayout top = U.row(this);
            TextView t = new TextView(this);
            t.setText(en);
            t.setTextSize(14.5f);
            t.setTextColor(U.INK);
            t.setTypeface(U.MEDIUM);
            t.setMaxLines(2);
            top.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
            if (o != null) top.addView(U.chip(this, "Badla", U.GOLD_LIGHT, 0xFF92400E));
            r.addView(top);
            if (!k.equals(en)) {
                TextView s = new TextView(this);
                s.setText(k);
                s.setTextSize(12);
                s.setTextColor(U.MUTED);
                s.setMaxLines(1);
                s.setEllipsize(android.text.TextUtils.TruncateAt.END);
                r.addView(s);
            }
            r.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { editText(k, ov, list); }
            });
            list.addView(r, U.lpm(this, -1, -2, 0, 8, 0, 0));
        }
        count.setText(total > shown ? shown + " / " + total + " dikh rahe hain. Dhoondo to aur milenge." : total + " text");
    }

    /** Texts starting with a letter first, then the rest (formats like "%d din"). */
    static List<String> sortedKeys() {
        List<String> a = new ArrayList<String>(), b = new ArrayList<String>();
        for (String k : L.keys()) (Character.isLetter(k.trim().length() > 0 ? k.trim().charAt(0) : '%') ? a : b).add(k);
        a.addAll(b);
        return a;
    }

    void editText(final String k, final JSONObject ov, final LinearLayout list) {
        String[] b = L.builtIn(k);
        JSONArray o = ov.optJSONArray(k);
        LinearLayout c = U.col(this);
        c.setPadding(dp(20), dp(8), dp(20), 0);
        if (k.contains("%")) {
            TextView w = U.text(this, "%d aur %s ki jagah number/naam aata hai, inhe waise hi rehne do.", 12.5f, 0xFF92400E, U.MEDIUM);
            c.addView(w);
        }
        label(c, "English");
        final EditText en = input(c, b[0], InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        en.setText(o != null && o.optString(0).length() > 0 ? o.optString(0) : b[0]);
        label(c, "ગુજરાતી");
        final EditText gu = input(c, b[1], InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        gu.setText(o != null && o.optString(1).length() > 0 ? o.optString(1) : b[1]);
        label(c, "Hinglish");
        final EditText hn = input(c, b[2], InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        hn.setText(o != null && o.optString(2).length() > 0 ? o.optString(2) : b[2]);
        ScrollView sv = new ScrollView(this);
        sv.addView(c);
        new AlertDialog.Builder(getActivity()).setTitle("Text badlo").setView(sv)
                .setPositiveButton("Save", new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int w) {
                        try {
                            ov.put(k, new JSONArray().put(en.getText().toString()).put(gu.getText().toString()).put(hn.getText().toString()));
                        } catch (Exception ignored) {}
                        saveTexts(ov, list);
                    }
                })
                .setNeutralButton("Purana text", new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int w) { ov.remove(k); saveTexts(ov, list); }
                })
                .setNegativeButton("Cancel", null).show();
    }

    void saveTexts(final JSONObject ov, final LinearLayout list) {
        final String raw = ov.toString();
        bg(new Callable() {
            public void call() throws Exception { Fire.setFields("appConfig/texts", new JSONObject().put("json", raw)); }
        }, new Done() {
            public void done(String err) {
                if (err != null) { toast("Save nahi hua: " + err); return; }
                prefs.edit().putString("texts", raw).apply();
                L.setOverrides(ov);
                toast("✓ Text save ho gaya");
                if (page != null) show(page);
            }
        });
    }

    // ---------------- Firestore lists ----------------

    Runnable listPage(final Coll cs) {
        return new Runnable() {
            public void run() {
                title(cs.title);
                final LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                LinearLayout bar = U.row(AdminScreen.this);
                bar.setGravity(Gravity.CENTER_VERTICAL);
                final EditText q = input(null, "🔍 Dhoondo", InputType.TYPE_CLASS_TEXT);
                bar.addView(q, new LinearLayout.LayoutParams(0, -2, 1));
                TextView add = U.button(AdminScreen.this, "+ Naya", U.GREEN, Color.WHITE, 0);
                add.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) { go(editPage(cs, null)); }
                });
                bar.addView(add, U.lpm(AdminScreen.this, -2, -2, 10, 0, 0, 0));
                c.addView(bar);
                final TextView status = U.small(AdminScreen.this, "Load ho raha hai…");
                status.setPadding(dp(2), dp(10), 0, 0);
                c.addView(status);
                final LinearLayout list = U.col(AdminScreen.this);
                c.addView(list);
                body.addView(c);
                final List<JSONObject> docs = new ArrayList<JSONObject>();
                final Runnable fill = new Runnable() {
                    public void run() { fillList(cs, list, status, docs, q.getText().toString().trim().toLowerCase(Locale.US)); }
                };
                q.addTextChangedListener(new TextWatcher() {
                    public void beforeTextChanged(CharSequence s, int a, int b, int d) {}
                    public void onTextChanged(CharSequence s, int a, int b, int d) {}
                    public void afterTextChanged(Editable s) { ui.removeCallbacks(fill); ui.postDelayed(fill, 250); }
                });
                bg(new Callable() {
                    public void call() throws Exception {
                        List<JSONObject> l;
                        try { l = Fire.listDocs(cs.coll, cs.orderBy, 400); }
                        catch (Exception e) { if (cs.orderBy == null) throw e; l = Fire.listDocs(cs.coll, null, 400); }
                        docs.addAll(l);
                    }
                }, new Done() {
                    public void done(String err) {
                        if (err != null) { status.setText("Load nahi hua: " + err); return; }
                        fill.run();
                    }
                });
            }
        };
    }

    void fillList(final Coll cs, LinearLayout list, TextView status, List<JSONObject> docs, String q) {
        list.removeAllViews();
        int n = 0;
        for (final JSONObject d : docs) {
            if (q.length() > 0 && !d.toString().toLowerCase(Locale.US).contains(q)) continue;
            if (++n > 150) continue;
            LinearLayout r = U.row(this);
            r.setGravity(Gravity.CENTER_VERTICAL);
            r.setBackground(U.ripple(U.round(Color.WHITE, dp(16)), 0x22035E43));
            U.soft(r);
            r.setPadding(dp(12), dp(12), dp(10), dp(12));
            String title = d.optString(cs.titleKey);
            r.addView(avatar(title, 42));
            LinearLayout t = U.col(this);
            t.setPadding(dp(12), 0, dp(6), 0);
            TextView tt = new TextView(this);
            tt.setText(title.length() > 0 ? title : "(bina naam)");
            tt.setTextSize(15);
            tt.setTextColor(U.INK);
            tt.setTypeface(U.BOLD);
            tt.setMaxLines(1);
            tt.setEllipsize(android.text.TextUtils.TruncateAt.END);
            t.addView(tt);
            StringBuilder sb = new StringBuilder();
            for (String k : cs.subKeys) {
                Object v = d.opt(k);
                if (v == null || v == JSONObject.NULL || String.valueOf(v).length() == 0) continue;
                String s = String.valueOf(v);
                if (s.matches("\\d{4}-\\d{2}-\\d{2}T.*")) s = s.substring(0, 10);
                if (sb.length() > 0) sb.append(" · ");
                sb.append(s);
            }
            TextView st = new TextView(this);
            st.setText(sb.toString());
            st.setTextSize(12.5f);
            st.setTextColor(U.MUTED);
            st.setMaxLines(1);
            st.setEllipsize(android.text.TextUtils.TruncateAt.END);
            t.addView(st);
            r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
            String badge = d.optString("status", d.optString("paymentStatus", d.optString("plan", "")));
            if (badge.length() > 0 && badge.length() < 18) {
                int[] bt = tint(badge.toLowerCase(Locale.US));
                r.addView(U.chip(this, badge, bt[1], bt[0]), U.lpm(this, -2, -2, 0, 0, 6, 0));
            }
            r.addView(U.text(this, "›", 22, U.MUTED, U.REGULAR));
            r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(editPage(cs, d)); } });
            list.addView(r, U.lpm(this, -1, -2, 0, 10, 0, 0));
        }
        status.setText(n == 0 ? "Kuch nahi mila." : n > 150 ? "150 / " + n + " dikh rahe hain. Dhoondo to aur milenge." : n + " " + (n == 1 ? "item" : "items"));
    }

    Runnable editPage(final Coll cs, final JSONObject doc) {
        return new Runnable() {
            public void run() {
                title(doc == null ? "Naya · " + cs.title : cs.title);
                final List<Get> getters = new ArrayList<Get>();
                LinearLayout c = U.col(AdminScreen.this);
                c.setPadding(dp(16), 0, dp(16), 0);
                LinearLayout card = U.card(AdminScreen.this);
                card.setPadding(dp(14), dp(4), dp(14), dp(16));
                form(card, cs.fields, doc == null ? new JSONObject() : doc, getters, false);
                c.addView(card);
                final TextView status = U.text(AdminScreen.this, "", 13, U.MUTED, U.MEDIUM);
                c.addView(saveBar(new View.OnClickListener() {
                    public void onClick(View v) {
                        hideKeyboard();
                        final JSONObject out = new JSONObject();
                        try { for (Get g : getters) g.into(out); } catch (Exception e) { status.setText("Error: " + e.getMessage()); return; }
                        final String path;
                        if (doc != null) path = cs.coll + "/" + doc.optString("_id");
                        else if (cs.phoneId != null) {
                            String ph = Fire.phone10(out.optString(cs.phoneId));
                            if (ph.length() != 10) { status.setText("Mobile number 10 digit ka hona chahiye"); return; }
                            try { out.put(cs.phoneId, ph); } catch (Exception ignored) {}
                            path = cs.coll + "/" + ph;
                        } else path = null;
                        status.setText("Save ho raha hai…");
                        bg(new Callable() {
                            public void call() throws Exception {
                                if (path != null) Fire.setFields(path, out);
                                else {
                                    if ("notifications".equals(cs.coll) || "packages".equals(cs.coll) || "crm".equals(cs.coll))
                                        out.put("timestamp", new JSONObject().put("_ts", true));
                                    Fire.addDoc(cs.coll, fixTimestamps(out));
                                }
                            }
                        }, new Done() {
                            public void done(String err) {
                                if (err != null) { status.setText("Save nahi hua: " + err); return; }
                                toast("✓ Save ho gaya");
                                stack.remove(stack.size() - 1);
                                show(listPage(cs));
                            }
                        });
                    }
                }), U.lpm(AdminScreen.this, -1, -2, 0, 18, 0, 0));
                status.setPadding(0, dp(10), 0, 0);
                c.addView(status);
                body.addView(c);
            }
        };
    }

    /** {"_ts":true} placeholders -> the current time, so new website items sort with the newest first. */
    static JSONObject fixTimestamps(JSONObject o) throws Exception {
        java.util.Iterator<String> it = o.keys();
        List<String> ts = new ArrayList<String>();
        while (it.hasNext()) { String k = it.next(); JSONObject v = o.optJSONObject(k); if (v != null && v.optBoolean("_ts")) ts.add(k); }
        for (String k : ts) o.put(k, new Fire.Ts());
        return o;
    }

    // ---------------- photos ----------------

    void pickImage(ImageDone done) {
        pendingImage = done;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
        i.setType("image/*");
        i.addCategory(Intent.CATEGORY_OPENABLE);
        try { startActivityForResult(Intent.createChooser(i, "Photo chuno"), PICK_IMAGE); }
        catch (Exception e) { toast("Gallery nahi khuli"); }
    }

    @Override
    public void onActivityResult(int request, int result, Intent data) {
        if (request != PICK_IMAGE || result != android.app.Activity.RESULT_OK || data == null || data.getData() == null) return;
        final Uri uri = data.getData();
        final ImageDone done = pendingImage;
        toast("Photo upload ho rahi hai…");
        final String[] ref = {null};
        bg(new Callable() {
            public void call() throws Exception { ref[0] = "fs:" + uploadImage(uri); }
        }, new Done() {
            public void done(String err) {
                if (err != null) { toast("Upload nahi hua: " + err); return; }
                toast("✓ Photo lag gayi. Ab Save dabao.");
                if (done != null) done.done(ref[0]);
            }
        });
    }

    /** Shrink to max 1280 px, JPEG under ~700 KB, store in Firestore appImages; returns the id. */
    String uploadImage(Uri uri) throws Exception {
        InputStream in = getContentResolver().openInputStream(uri);
        byte[] raw = Img.readAll(in);
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(raw, 0, raw.length, o);
        int sample = 1;
        while (Math.max(o.outWidth, o.outHeight) / (sample * 2) >= 1280) sample *= 2;
        BitmapFactory.Options o2 = new BitmapFactory.Options();
        o2.inSampleSize = sample;
        Bitmap b = BitmapFactory.decodeByteArray(raw, 0, raw.length, o2);
        if (b == null) throw new Exception("Photo padhi nahi gayi");
        float scale = Math.min(1f, 1280f / Math.max(b.getWidth(), b.getHeight()));
        if (scale < 1f) b = Bitmap.createScaledBitmap(b, Math.round(b.getWidth() * scale), Math.round(b.getHeight() * scale), true);
        byte[] jpg = null;
        for (int q = 80; q >= 40; q -= 10) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.JPEG, q, out);
            jpg = out.toByteArray();
            if (jpg.length < 700 * 1024) break;
        }
        String b64 = android.util.Base64.encodeToString(jpg, android.util.Base64.NO_WRAP);
        return Fire.addDoc("appImages", new JSONObject().put("data", b64).put("w", b.getWidth()).put("h", b.getHeight()).put("bytes", jpg.length));
    }
}
