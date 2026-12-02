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
            f("priceFrom", "Price (jaise ₹13,999)", TEXT),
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
            coll("Notifications", "Website ki notifications", R.drawable.ic_star, "notifications", "timestamp desc", null, "title",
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
                hc.addView(U.text(AdminScreen.this, "Sanzari control room", 20, Color.WHITE, U.BOLD));
                TextView hs = U.text(AdminScreen.this, "Yahan se app ka har text, photo aur website ki lists badlo. Save karte hi Firebase me jaata hai, customer ke app me agli baar kholte hi dikhega.", 13, 0xD9FFFFFF, U.REGULAR);
                hs.setPadding(0, dp(6), 0, 0);
                hc.addView(hs);
                body.addView(hc, U.lpm(AdminScreen.this, -1, -2, 16, 8, 16, 0));

                body.addView(U.section(AdminScreen.this, "App", null));
                LinearLayout g1 = grid();
                tile(g1, R.drawable.ic_home, "App content", "Banner, hero, dates, price, route, FAQ, trip plan, packing", new View.OnClickListener() {
                    public void onClick(View v) { go(contentEditor()); } });
                tile(g1, R.drawable.ic_chat, "App texts", "Har screen ka text, English / ગુજરાતી / Hinglish", new View.OnClickListener() {
                    public void onClick(View v) { go(textsEditor()); } });
                tile(g1, LISTS[0].icon, LISTS[0].title, LISTS[0].sub, openList(LISTS[0]));
                tile(g1, LISTS[1].icon, LISTS[1].title, LISTS[1].sub, openList(LISTS[1]));
                body.addView(pad(g1));

                body.addView(U.section(AdminScreen.this, "Website aur CRM", "Ye lists website aur app dono me use hoti hain."));
                LinearLayout g2 = grid();
                tile(g2, R.drawable.ic_explore, "Website texts", "Home aur Kashmir page ke texts, price aur photos", new View.OnClickListener() {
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
        ic.setBackground(U.round(U.GREEN_LIGHT, dp(14)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, icon, U.GREEN, 22), ip);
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
            r.setPadding(dp(14), dp(12), dp(10), dp(12));
            LinearLayout t = U.col(this);
            String title = d.optString(cs.titleKey);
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
