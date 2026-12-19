package com.sanzaritourism.app;

import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.text.Editable;
import android.text.InputType;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Login, Home, drawer, Tours, tour-date folder, bookings, booking detail, payment. */
abstract class StaffPages extends StaffKit {
    static final String PIN_SHA256 = "a058442fa0f684b09dbffab90169c1e174ff7c94581e550f3394551d988fe121"; // Accounts PIN

    String toursFilter = "Upcoming", searchQ = "", bookFilter = "All", batchTab = "Bookings", batchFilter = "All";
    boolean focusSearch;

    abstract Runnable leads();
    abstract View leadCard(JSONObject q);
    /** Leads tab, showing the leads made from office phone calls. */
    abstract void openCallLeads();
    abstract Runnable newBooking(JSONObject batch);
    abstract Runnable newInquiry();
    abstract Runnable payPick();
    abstract Runnable missedCalls();
    abstract Runnable money();
    abstract Runnable reports();
    abstract Runnable commission();
    abstract Runnable calculator();
    abstract Runnable askAi();
    abstract Runnable activity();
    abstract Runnable manifestAll();
    abstract void openAdmin();

    @Override
    void start() {
        if (!loggedIn()) { show(login()); return; }
        StaffData.loadCache(this);
        refresh(false);
        openTab(0);
        checkUpdates(false);
        if (CallLeads.on(this)) { CallLeads.schedule(this); if (CallLeads.hasPerms(this)) syncCalls(false); }
        openFromPopup();
    }

    /** Call popup buttons "Take payment" / "Open booking" / "Send receipt" open the app on that booking. */
    void openFromPopup() {
        String ob = getIntent().getStringExtra("openBooking");
        if (ob == null) return;
        String what = getIntent().getStringExtra("openWhat");
        for (JSONObject b : StaffData.get("tourBookings")) {
            if (!ob.equals(StaffData.str(b, "_id"))) continue;
            go(booking(b));
            if ("pay".equals(what)) go(payForm(b));
            else if ("receipt".equals(what)) shareReceipt(b);
            break;
        }
    }

    @Override
    public void onResume() {
        if (loggedIn() && StaffData.reloadIfNewer(this)) redraw(); // leads made by the call job / popup while away
        if (loggedIn()) refresh(false); // reads only when the phone copy is older than 30 min
        if (loggedIn() && CallLeads.on(this) && CallLeads.hasPerms(this)) syncCalls(false);
    }

    /** Office phone only: turn new calls into leads (no Firebase reads, only writes when there are calls). */
    void syncCalls(final boolean loud) {
        if (loud) toast("Checking calls...");
        new Thread(new Runnable() {
            public void run() {
                final int made = CallLeads.sync(StaffPages.this);
                ui.post(new Runnable() {
                    public void run() {
                        if (isFinishing()) return;
                        if (made > 0) toast(made + (made == 1 ? " new lead from calls" : " new leads from calls"));
                        else if (loud) toast(CallLeads.lastResult(StaffPages.this));
                        if (made > 0 || loud) redraw();
                    }
                });
            }
        }).start();
    }

    @Override
    Runnable tabPage(int i) {
        switch (i) {
            case 1: return tours();
            case 2: return leads();
            case 3: return money();
            case 4: return more();
            default: return home();
        }
    }

    abstract Runnable more();

    // ---------------- login ----------------

    String loginName = "Sahil";
    String pin = "";

    @Override
    Runnable login() {
        return new Runnable() {
            public void run() {
                darkTop = true;
                FrameLayout f = new FrameLayout(StaffPages.this);
                f.addView(new Px.PhotoView(StaffPages.this, "kashmir-winter", 0).shade(0.5f, 0.38f, 0.92f), fill());
                LinearLayout col = U.col(StaffPages.this);
                col.setPadding(0, statusH, 0, 0);
                f.addView(col, fill());
                content.addView(f, fill());

                LinearLayout brand = U.row(StaffPages.this);
                brand.setPadding(dp(24), dp(16), dp(24), 0);
                TextView s = tx("S", 15, Color.WHITE, Px.BOLD);
                s.setGravity(Gravity.CENTER);
                s.setBackground(Px.stroke(0x33FFFFFF, dp(12), dp(1), 0x44FFFFFF));
                brand.addView(s, new LinearLayout.LayoutParams(dp(40), dp(40)));
                TextView bn = tx("Sanzari Office", 15, Color.WHITE, Px.SEMI);
                bn.setPadding(dp(10), 0, 0, 0);
                brand.addView(bn);
                col.addView(brand);
                col.addView(new View(StaffPages.this), new LinearLayout.LayoutParams(-1, 0, 1));
                LinearLayout hl = U.col(StaffPages.this);
                hl.setPadding(dp(24), 0, dp(24), dp(16));
                TextView k = tx("STAFF ONLY", 12, 0xFFFFC58A, Px.SEMI);
                k.setLetterSpacing(0.12f);
                hl.addView(k);
                TextView h = tx("Welcome back.\nWho is using the app?", 36, Color.WHITE, Px.DISPLAY);
                h.setLetterSpacing(-0.035f);
                h.setLineSpacing(0, 1.0f);
                hl.addView(h, m(0, 8, 0, 0));
                col.addView(hl);

                final LinearLayout sheet = U.col(StaffPages.this);
                sheet.setBackground(Px.round(0xF7FAFAF8, dp(28)));
                sheet.setPadding(dp(16), dp(20), dp(16), dp(16));
                LinearLayout.LayoutParams sl = m(12, 0, 12, 12);
                col.addView(sheet, sl);
                drawLogin(sheet);
            }
        };
    }

    void drawLogin(final LinearLayout sheet) {
        sheet.removeAllViews();
        String[] names = {"Sahil", "Rizwan", "Mustak", "Office"};
        LinearLayout nr = U.row(this);
        for (int i = 0; i < names.length; i++) {
            final String n = names[i];
            boolean on = n.equals(loginName);
            LinearLayout c = U.col(this);
            c.setGravity(Gravity.CENTER_HORIZONTAL);
            c.setPadding(0, dp(12), 0, dp(12));
            c.setBackground(on ? Px.round(Px.DARK, dp(16)) : Px.stroke(Color.WHITE, dp(16), dp(1), Px.LINE));
            c.addView(avatar(n, 40));
            TextView t = tx(n, 12, on ? Color.WHITE : Px.INK, Px.MED);
            t.setPadding(0, dp(8), 0, 0);
            t.setGravity(Gravity.CENTER);
            c.addView(t, new LinearLayout.LayoutParams(-1, -2));
            c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { loginName = n; drawLogin(sheet); } });
            if (i > 0) nr.addView(new View(this), new LinearLayout.LayoutParams(dp(8), 1));
            nr.addView(c, w(1));
        }
        sheet.addView(nr);
        TextView other = tx("Someone else? Type the name", 12, Px.INK2, Px.MED);
        other.setGravity(Gravity.CENTER);
        other.setPadding(0, dp(10), 0, 0);
        other.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                ask("Your name", "e.g. Imran", "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS, new Pick() {
                    public void pick(String v) { if (v.length() >= 2) { loginName = v; drawLogin(sheet); } }
                });
            }
        });
        sheet.addView(other);
        LinearLayout dots = U.row(this);
        dots.setGravity(Gravity.CENTER);
        dots.setPadding(0, dp(16), 0, dp(16));
        for (int i = 0; i < 4; i++) {
            View d = new View(this);
            d.setBackground(i < pin.length() ? Px.round(Px.OR, dp(6)) : Px.stroke(0, dp(6), dp(2), 0xFFD9D6CF));
            LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(dp(12), dp(12));
            dl.setMargins(dp(8), 0, dp(8), 0);
            dots.addView(d, dl);
        }
        sheet.addView(dots);
        String[] keys = {"1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "<"};
        for (int r = 0; r < 4; r++) {
            LinearLayout row = U.row(this);
            for (int c = 0; c < 3; c++) {
                final String key = keys[r * 3 + c];
                View kv;
                if (key.equals("<")) {
                    FrameLayout fk = new FrameLayout(this);
                    fk.addView(Px.icon(this, "left", Px.INK, 22), new FrameLayout.LayoutParams(dp(22), dp(22), Gravity.CENTER));
                    kv = fk;
                } else {
                    TextView t = tx(key, 22, Px.INK, Px.MED);
                    t.setGravity(Gravity.CENTER);
                    if (key.length() > 0) t.setBackground(U.ripple(Px.round(Px.GREY_SOFT, dp(14)), 0x22EF7B10));
                    kv = t;
                }
                if (key.length() > 0) kv.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) { pinKey(key, sheet); }
                });
                if (c > 0) row.addView(new View(this), new LinearLayout.LayoutParams(dp(8), 1));
                row.addView(kv, new LinearLayout.LayoutParams(0, dp(52), 1));
            }
            sheet.addView(row, m(0, r > 0 ? 8 : 0, 0, 0));
        }
        TextView note = s12("Sanzari Accounts PIN · nothing is ever deleted");
        note.setGravity(Gravity.CENTER);
        note.setPadding(0, dp(12), 0, 0);
        sheet.addView(note);
    }

    void pinKey(String key, LinearLayout sheet) {
        if (key.equals("<")) { if (pin.length() > 0) pin = pin.substring(0, pin.length() - 1); }
        else if (pin.length() < 4) pin += key;
        drawLogin(sheet);
        if (pin.length() == 4) {
            if (PIN_SHA256.equals(AdminScreen.sha256(pin))) {
                prefs.edit().putString("name", loginName).apply();
                Live.prefs(this).edit().putLong("admin_until", System.currentTimeMillis() + 3650L * 86400000L).apply();
                pin = "";
                StaffData.loadCache(this);
                openTab(0);
                refresh(false);
            } else {
                pin = "";
                toast("Wrong PIN");
                drawLogin(sheet);
            }
        }
    }

    // ---------------- home ----------------

    List<JSONObject> upcomingBatches() {
        List<JSONObject> out = new ArrayList<JSONObject>();
        String today = StaffData.today();
        for (JSONObject b : StaffData.get("tourBatches"))
            if (StaffData.str(b, "departureDate").compareTo(today) >= 0) out.add(b);
        StaffData.sortBy(out, "departureDate", false);
        return out;
    }

    List<JSONObject> onTourBatches() {
        List<JSONObject> out = new ArrayList<JSONObject>();
        String today = StaffData.today();
        for (JSONObject b : StaffData.get("tourBatches")) {
            String dep = StaffData.str(b, "departureDate");
            if (dep.compareTo(today) < 0 && endDate(b).compareTo(today) >= 0) out.add(b);
        }
        StaffData.sortBy(out, "departureDate", true);
        return out;
    }

    /** Last day of a tour: returnDate, or departure + duration when returnDate is missing / same day. */
    static String endDate(JSONObject b) {
        String dep = StaffData.str(b, "departureDate"), ret = StaffData.str(b, "returnDate");
        int dur = (int) Math.max(1, StaffData.num(b, "durationDays"));
        try {
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US);
            java.util.Calendar c = java.util.Calendar.getInstance();
            c.setTime(f.parse(dep.substring(0, 10)));
            c.add(java.util.Calendar.DAY_OF_MONTH, dur - 1);
            String byDur = f.format(c.getTime());
            return ret.compareTo(byDur) > 0 ? ret : byDur;
        } catch (Throwable t) { return ret.length() > 0 ? ret : dep; }
    }

    /** Totals for one tour date: [pax, total, paid, due, bookings]. */
    double[] batchSums(String id) {
        double pax = 0, total = 0, due = 0, n = 0;
        for (JSONObject x : StaffData.bookingsOf(id)) {
            if (StaffData.cancelled(x)) continue;
            pax += pax(x);
            total += StaffData.num(x, "totalAmount");
            due += StaffData.due(x);
            n++;
        }
        return new double[]{pax, total, Math.max(0, total - due), due, n};
    }

    static boolean openLead(JSONObject q) {
        String s = StaffData.str(q, "status").toLowerCase(Locale.US);
        return !(s.contains("lost") || s.contains("convert") || s.contains("book") || s.contains("closed"));
    }

    Runnable home() {
        return new Runnable() {
            public void run() {
                LinearLayout col = page(true);
                LinearLayout top = U.row(StaffPages.this);
                top.setPadding(0, dp(8), 0, dp(12));
                TextView av = avatar(who(), 40);
                av.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openDrawer(); } });
                top.addView(av);
                LinearLayout nm = U.col(StaffPages.this);
                nm.setPadding(dp(12), 0, 0, 0);
                nm.addView(s12(new java.text.SimpleDateFormat("EEEE, d MMM", Locale.US).format(new java.util.Date())));
                nm.addView(one(h17(who())));
                top.addView(nm, w(1));
                top.addView(roundBtn(showMoney() ? "eye" : "eyeoff", false, new View.OnClickListener() { public void onClick(View v) { toggleMoney(); } }));
                top.addView(roundBtn("search", false, new View.OnClickListener() { public void onClick(View v) { searchQ = ""; focusSearch = true; go(bookings()); } }));
                top.addView(roundBtn("menu", false, new View.OnClickListener() { public void onClick(View v) { openDrawer(); } }));
                col.addView(top);

                if (StaffData.quotaBlocked()) col.addView(notice(StaffData.quotaText()), m(0, 0, 0, 12));
                if (StaffData.loadedAt == 0) { if (loading) skeleton(col, 0); else if (!StaffData.quotaBlocked()) empty(col, "No data yet. Pull down to refresh."); return; }

                // hero: next departure on a photo
                List<JSONObject> up = upcomingBatches();
                List<JSONObject> heroes = new ArrayList<JSONObject>(up);
                if (heroes.isEmpty()) heroes.addAll(onTourBatches());
                if (!heroes.isEmpty()) col.addView(heroPager(heroes), m(0, 0, 0, 12));

                // week chart
                double[] week = new double[7], prev = new double[7];
                java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US);
                String[] days = new String[14];
                java.util.Calendar cal = java.util.Calendar.getInstance();
                cal.add(java.util.Calendar.DAY_OF_MONTH, -13);
                for (int i = 0; i < 14; i++) { days[i] = f.format(cal.getTime()); cal.add(java.util.Calendar.DAY_OF_MONTH, 1); }
                for (StaffData.Entry e : StaffData.entries()) {
                    if (e.amount <= 0 || !e.kind.equals("tour")) continue;
                    for (int i = 0; i < 14; i++) if (days[i].equals(e.date)) { if (i < 7) prev[i] += e.amount; else week[i - 7] += e.amount; }
                }
                double wSum = 0, pSum = 0;
                for (int i = 0; i < 7; i++) { wSum += week[i]; pSum += prev[i]; }
                LinearLayout wc = card();
                wc.setPadding(dp(16), dp(16), dp(16), dp(8));
                LinearLayout wr = U.row(StaffPages.this);
                wr.setGravity(Gravity.TOP);
                LinearLayout wl = U.col(StaffPages.this);
                wl.addView(s12("Received this week"));
                LinearLayout vr = U.row(StaffPages.this);
                vr.addView(num(lakh(wSum), 28, Px.INK));
                if (pSum > 0 && showMoney()) {
                    double pc = (wSum - pSum) * 100 / pSum;
                    TextView p = pill((pc >= 0 ? "↑ " : "↓ ") + Math.round(Math.abs(pc)) + "%", pc >= 0 ? Px.GREEN : Px.RED, pc >= 0 ? Px.GREEN_SOFT : Px.RED_SOFT);
                    LinearLayout.LayoutParams pl = new LinearLayout.LayoutParams(-2, -2);
                    pl.leftMargin = dp(8);
                    vr.addView(p, pl);
                }
                wl.addView(vr);
                wr.addView(wl, w(1));
                wr.addView(s12("7 days"));
                wc.addView(wr);
                wc.addView(new Px.Area(StaffPages.this, week, Px.OR), new LinearLayout.LayoutParams(-1, dp(64)));
                LinearLayout dl = U.row(StaffPages.this);
                dl.setPadding(0, dp(4), 0, dp(4));
                java.text.SimpleDateFormat wdf = new java.text.SimpleDateFormat("EEE", Locale.US);
                for (int i = 7; i < 14; i++) {
                    String lab = "";
                    try { lab = wdf.format(f.parse(days[i])); } catch (Exception ignored) {}
                    TextView t = tx(lab, 11, Px.INK3, Px.REG);
                    t.setGravity(Gravity.CENTER);
                    dl.addView(t, w(1));
                }
                wc.addView(dl);
                col.addView(wc, m(0, 0, 0, 8));

                // KPIs
                String today = StaffData.today();
                int missed = 0, late = 0;
                double dues = 0;
                for (JSONObject c : StaffData.get("missed_calls")) if ("PENDING".equalsIgnoreCase(StaffData.str(c, "status"))) missed++;
                for (JSONObject q : StaffData.get("tourInquiries")) {
                    String fu = StaffData.str(q, "followUpDate");
                    if (openLead(q) && fu.length() >= 10 && fu.compareTo(today) <= 0) late++;
                }
                for (JSONObject b : StaffData.get("tourBookings")) if (!StaffData.cancelled(b)) dues += StaffData.due(b);
                col.addView(evenRow(
                        kpi("missed", Px.RED, Px.RED_SOFT, String.valueOf(missed), "Missed calls", Px.INK, new View.OnClickListener() { public void onClick(View v) { go(missedCalls()); } }),
                        kpi("chat", Px.OR_TXT, Px.OR_SOFT, String.valueOf(late), "Follow-ups", Px.INK, new View.OnClickListener() { public void onClick(View v) { openTab(2); } }),
                        kpi("rupee", Px.GREEN, Px.GREEN_SOFT, lakh(dues), "Total due", Px.INK, new View.OnClickListener() { public void onClick(View v) { bookFilter = "Due"; searchQ = ""; go(bookings()); } })), m(0, 0, 0, 8));

                // quick actions: 2 rows of 4, label centred under each icon
                String[][] acts = {{"plus", "New booking"}, {"rupee", "Take payment"}, {"chat", "New inquiry"}, {"book", "Bookings"},
                        {"clipboard", "Manifest"}, {"calc", "Calculator"}, {"sparkles", "Ask AI"}, {"history", "Activity"}};
                for (int row = 0; row < 2; row++) {
                    LinearLayout qa = U.row(StaffPages.this);
                    qa.setGravity(Gravity.TOP);
                    qa.setPadding(0, dp(row == 0 ? 16 : 12), 0, 0);
                    for (int i = row * 4; i < row * 4 + 4; i++) {
                        final int idx = i;
                        boolean hot = i < 2;
                        LinearLayout a = U.col(StaffPages.this);
                        a.setGravity(Gravity.CENTER_HORIZONTAL);
                        FrameLayout t = iconTile(acts[i][0], i == 0 ? Color.WHITE : hot ? Px.OR_TXT : i == 6 ? Px.OR : Px.INK,
                                i == 0 ? Px.OR : hot ? Px.OR_SOFT : i == 6 ? Px.OR_SOFT : Color.WHITE, 56, 18, 24);
                        if (i == 0) t.setBackground(Px.orange(dp(18)));
                        else if (!hot && i != 6) t.setBackground(Px.stroke(Color.WHITE, dp(18), dp(1), Px.LINE));
                        LinearLayout.LayoutParams il = new LinearLayout.LayoutParams(dp(56), dp(56));
                        il.gravity = Gravity.CENTER_HORIZONTAL;
                        a.addView(t, il);
                        TextView l = tx(acts[i][1], 12, Px.INK, Px.MED);
                        l.setGravity(Gravity.CENTER);
                        l.setSingleLine(true);
                        l.setEllipsize(TextUtils.TruncateAt.END);
                        l.setPadding(0, dp(8), 0, 0);
                        a.addView(l, new LinearLayout.LayoutParams(-1, -2));
                        a.setClickable(true);
                        a.setOnClickListener(new View.OnClickListener() {
                            public void onClick(View v) {
                                switch (idx) {
                                    case 0: go(newBooking(null)); break;
                                    case 1: go(payPick()); break;
                                    case 2: go(newInquiry()); break;
                                    case 3: searchQ = ""; bookFilter = "All"; go(bookings()); break;
                                    case 4: go(manifestAll()); break;
                                    case 5: go(calculator()); break;
                                    case 6: go(askAi()); break;
                                    default: go(activity());
                                }
                            }
                        });
                        qa.addView(a, new LinearLayout.LayoutParams(0, -2, 1));
                    }
                    col.addView(qa);
                }

                // leads made from office phone calls (last 3 days)
                List<JSONObject> cl = callLeads(3);
                if (!cl.isEmpty()) {
                    LinearLayout ch = U.row(StaffPages.this);
                    ch.setGravity(Gravity.CENTER_VERTICAL);
                    ch.setPadding(0, dp(20), 0, dp(8));
                    ch.addView(h17("Leads from calls"), w(1));
                    TextView ca = tx("See all " + callLeads(3650).size(), 12, Px.INK2, Px.MED);
                    ca.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openCallLeads(); } });
                    ch.addView(ca);
                    col.addView(ch);
                    for (int i = 0; i < cl.size() && i < 3; i++) col.addView(leadCard(cl.get(i)), m(0, 0, 0, 8));
                }

                // newest bookings
                LinearLayout sh = U.row(StaffPages.this);
                sh.setPadding(0, dp(20), 0, dp(8));
                sh.addView(h17("New bookings"), w(1));
                TextView all = tx("See all", 12, Px.INK2, Px.MED);
                all.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { searchQ = ""; bookFilter = "All"; go(bookings()); } });
                sh.addView(all);
                col.addView(sh);
                List<JSONObject> nb = new ArrayList<JSONObject>(StaffData.get("tourBookings"));
                StaffData.sortBy(nb, "createdAt", true);
                for (int i = 0; i < nb.size() && i < 5; i++) col.addView(bookingCard(nb.get(i), true), m(0, 0, 0, 8));
                TextView upd = s12(updatedText());
                upd.setGravity(Gravity.CENTER);
                col.addView(upd, m(0, 16, 0, 0));
            }
        };
    }

    /** Lead made or touched by the office phone (auto lead, or has call numbers). */
    static boolean isCallLead(JSONObject q) { return q.optBoolean("autoLead") || StaffData.num(q, "callCount") > 0; }

    /** Leads from office phone calls, newest first, made in the last `days` days. */
    static List<JSONObject> callLeads(int days) {
        String from = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new java.util.Date(System.currentTimeMillis() - (days - 1) * 86400000L));
        List<JSONObject> l = new ArrayList<JSONObject>();
        for (JSONObject q : StaffData.get("tourInquiries")) {
            if (isCallLead(q) && StaffData.str(q, "createdAt").compareTo(from) >= 0) l.add(q);
        }
        StaffData.sortBy(l, "createdAt", true);
        return l;
    }

    int heroPage = 0;

    /** Swipe left / right between the next tour dates; dots show where you are. */
    View heroPager(final List<JSONObject> list) {
        final int n = Math.min(list.size(), 6);
        LinearLayout box = U.col(this);
        final int pageW = getResources().getDisplayMetrics().widthPixels - dp(32);
        final int gap = dp(8);
        final android.widget.HorizontalScrollView hs = new android.widget.HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        hs.setOverScrollMode(View.OVER_SCROLL_NEVER);
        hs.setClipChildren(false);
        LinearLayout r = U.row(this);
        for (int i = 0; i < n; i++) {
            View h = heroCard(list.get(i));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(pageW, dp(236));
            if (i < n - 1) lp.rightMargin = gap;
            r.addView(h, lp);
        }
        hs.addView(r);
        box.addView(hs, new LinearLayout.LayoutParams(-1, dp(236)));
        final LinearLayout dots = U.row(this);
        dots.setGravity(Gravity.CENTER);
        dots.setPadding(0, dp(8), 0, 0);
        final Runnable drawDots = new Runnable() {
            public void run() {
                dots.removeAllViews();
                for (int i = 0; i < n; i++) {
                    View d = new View(StaffPages.this);
                    boolean on = i == heroPage;
                    d.setBackground(Px.round(on ? Px.OR : 0xFFDAD6CF, dp(3)));
                    LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(dp(on ? 18 : 6), dp(6));
                    dl.setMargins(dp(3), 0, dp(3), 0);
                    dots.addView(d, dl);
                }
            }
        };
        if (heroPage >= n) heroPage = 0;
        drawDots.run();
        if (n > 1) box.addView(dots);
        hs.setOnTouchListener(new View.OnTouchListener() {
            public boolean onTouch(View v, android.view.MotionEvent e) {
                int a = e.getActionMasked();
                if (a != android.view.MotionEvent.ACTION_UP && a != android.view.MotionEvent.ACTION_CANCEL) return false;
                float off = hs.getScrollX() - heroPage * (pageW + gap);
                int p = heroPage;
                if (off > dp(40)) p = Math.min(n - 1, p + 1);
                else if (off < -dp(40)) p = Math.max(0, p - 1);
                heroPage = p;
                hs.smoothScrollTo(p * (pageW + gap), 0);
                drawDots.run();
                return true;
            }
        });
        if (heroPage > 0) hs.post(new Runnable() { public void run() { hs.scrollTo(heroPage * (pageW + gap), 0); } });
        return box;
    }

    View heroCard(final JSONObject b) {
        final String id = StaffData.str(b, "_id");
        double[] s = batchSums(id);
        long seats = Math.round(StaffData.num(b, "totalSeats"));
        long dl = daysTo(StaffData.str(b, "departureDate"));
        FrameLayout f = new FrameLayout(this);
        Px.clip(f, dp(24));
        Px.lift(f, 3);
        f.addView(new Px.PhotoView(this, batchPhoto(b), 0).shade(0.4f, 0.42f, 0.92f), fill());
        LinearLayout c = U.col(this);
        c.setPadding(dp(16), dp(16), dp(16), dp(16));
        LinearLayout tr = U.row(this);
        TextView nd = glassPill(dl >= 0 ? "Next departure" : "On tour now");
        tr.addView(nd);
        tr.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        tr.addView(pill(dl > 0 ? "in " + dl + " days" : dl == 0 ? "Today" : "Day " + (1 - dl), Color.WHITE, Px.OR));
        c.addView(tr);
        c.addView(new View(this), new LinearLayout.LayoutParams(-1, 0, 1));
        LinearLayout br = U.row(this);
        br.setGravity(Gravity.BOTTOM);
        LinearLayout tl = U.col(this);
        TextView t = tx(cap(StaffData.str(b, "title")), 28, Color.WHITE, Px.DISPLAY);
        t.setLetterSpacing(-0.03f);
        t.setShadowLayer(dp(8), 0, dp(1), 0x66000000);
        tl.addView(one(t));
        tl.addView(one(tx(shortDest(StaffData.str(b, "destination")) + " · " + StaffData.str(b, "travelMode") + " · " + (int) s[4] + " bookings", 12, 0xCCFFFFFF, Px.REG)));
        br.addView(tl, w(1));
        br.addView(ring(seats > 0 ? s[0] / seats : 0, 56, Px.OR_L, 0x40FFFFFF, 5, (int) s[0] + "/" + seats, Color.WHITE, 12));
        c.addView(br);
        LinearLayout gl = U.row(this);
        gl.setBackground(Px.stroke(0x29FFFFFF, dp(14), dp(1), 0x3DFFFFFF));
        gl.setPadding(dp(12), dp(8), dp(12), dp(8));
        LinearLayout a1 = U.col(this);
        a1.addView(tx("Collected", 12, 0xBFFFFFFF, Px.REG));
        a1.addView(tx(lakh(s[2]), 15, Color.WHITE, Px.SEMI));
        gl.addView(a1, w(1));
        LinearLayout a2 = U.col(this);
        a2.addView(tx("Due", 12, 0xBFFFFFFF, Px.REG));
        a2.addView(tx(lakh(s[3]), 15, 0xFFFFC58A, Px.SEMI));
        gl.addView(a2, w(1));
        TextView open = tx("Open  →", 12, Color.WHITE, Px.SEMI);
        gl.addView(open);
        c.addView(gl, m(0, 12, 0, 0));
        f.addView(c, fill());
        f.setLayoutParams(new LinearLayout.LayoutParams(-1, dp(236)));
        f.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { batchTab = "Bookings"; batchFilter = "All"; go(batch(id)); } });
        return f;
    }

    static String clean(String s) {
        return s == null ? "" : s.replaceAll("[\\uD800-\\uDFFF\\uFFFD\\u2600-\\u27BF\\uFE0F]", "").replaceAll("\\s{2,}", " ").trim();
    }

    View entryRow(final StaffData.Entry e) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(12));
        boolean inc = e.amount >= 0;
        FrameLayout ic = iconTile(inc ? "in" : "out", inc ? Px.GREEN : Px.RED, inc ? Px.GREEN_SOFT : Px.RED_SOFT, 40, 20, 18);
        r.addView(ic);
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        t.addView(one(b15(cap(clean(e.title)))));
        t.addView(one(s12(StaffData.nice(e.date) + (e.wallet.length() > 0 ? " · " + e.wallet : "") + (e.sub.length() > 0 ? " · " + e.sub.replace("Tour payment · ", "") : ""))));
        r.addView(t, w(1));
        TextView v = tx((inc ? "+" : "−") + amt(Math.abs(e.amount)), 15, inc ? Px.GREEN : Px.INK, Px.SEMI);
        v.setSingleLine(true);
        r.addView(v);
        if (e.booking != null) {
            r.setBackground(U.ripple(new GradientDrawable(), 0x14EF7B10));
            r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(booking(e.booking)); } });
        }
        return r;
    }

    // ---------------- drawer ----------------

    void openDrawer() {
        FrameLayout f = new FrameLayout(this);
        f.setBackgroundColor(Px.DARK);
        // peek of the page on the right
        FrameLayout peek = new FrameLayout(this);
        peek.setBackground(Px.round(Px.BG, dp(32)));
        Px.lift(peek, 16);
        FrameLayout.LayoutParams pl = new FrameLayout.LayoutParams(dp(300), -1, Gravity.END);
        pl.setMargins(0, dp(72), -dp(220), dp(72));
        View ph = new Px.PhotoView(this, "sonamarg", dp(20));
        FrameLayout.LayoutParams phl = new FrameLayout.LayoutParams(-1, dp(180));
        phl.setMargins(dp(16), dp(56), dp(16), 0);
        peek.addView(ph, phl);
        peek.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { closeOverlay(); } });
        f.addView(peek, pl);

        android.widget.ScrollView sv = new android.widget.ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        LinearLayout col = U.col(this);
        col.setPadding(dp(8), statusH + dp(8), dp(8), dp(24));
        sv.addView(col);
        f.addView(sv, new FrameLayout.LayoutParams(dp(286), -1));

        LinearLayout hd = U.row(this);
        hd.setPadding(dp(12), dp(8), dp(12), dp(16));
        TextView s = tx("S", 15, Color.WHITE, Px.BOLD);
        s.setGravity(Gravity.CENTER);
        s.setBackground(Px.orange(dp(12)));
        hd.addView(s, new LinearLayout.LayoutParams(dp(36), dp(36)));
        LinearLayout ht = U.col(this);
        ht.setPadding(dp(12), 0, 0, 0);
        ht.addView(tx("Sanzari Office", 15, Color.WHITE, Px.SEMI));
        ht.addView(tx(who() + " · Tourism", 12, 0xFF8D8A83, Px.REG));
        hd.addView(ht, w(1));
        col.addView(hd);

        int missed = 0;
        for (JSONObject c : StaffData.get("missed_calls")) if ("PENDING".equalsIgnoreCase(StaffData.str(c, "status"))) missed++;
        drawerGroup(col, "Workspace", new Object[][]{
                {"home", "Dashboard", "", 0}, {"folder", "Tour Dates", String.valueOf(StaffData.get("tourBatches").size()), 1},
                {"book", "Bookings", String.valueOf(StaffData.get("tourBookings").size()), 2}, {"chat", "Inquiries & Leads", String.valueOf(StaffData.get("tourInquiries").size()), 3},
                {"missed", "Missed Calls", String.valueOf(missed), 4}});
        drawerGroup(col, "Add new", new Object[][]{{"plus", "New booking", "", 15}, {"rupee", "Take payment", "", 16}, {"chat", "New inquiry", "", 17}});
        drawerGroup(col, "Money", new Object[][]{{"wallet", "Wallets & Ledger", "", 5}, {"chart", "Reports & P&L", "", 6}, {"percent", "Mustak Commission", "", 7}});
        drawerGroup(col, "Tools", new Object[][]{{"clipboard", "Passengers Manifest", "", 8}, {"calc", "Tour Calculator", "", 9}, {"sparkles", "Ask AI", "", 10}, {"history", "Activity Logs", "", 11}});
        drawerGroup(col, "Admin", new Object[][]{{"smartphone", "Customer App", "", 12}, {"globe", "Website", "", 13}, {"settings", "Settings", "", 14}});
        ovMenu = sv; ovPeek = peek; ovItems = col;
        openOverlay(f);
        root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    void drawerGroup(LinearLayout col, String title, Object[][] items) {
        TextView h = sec(title);
        h.setTextColor(0xFF6F6B63);
        h.setPadding(dp(12), dp(16), dp(12), dp(6));
        col.addView(h);
        for (final Object[] it : items) {
            final int act = (Integer) it[3];
            boolean on = act == 0 && tab == 0;
            LinearLayout r = U.row(this);
            r.setPadding(dp(12), 0, dp(12), 0);
            r.setMinimumHeight(dp(42));
            r.setBackground(U.ripple(on ? Px.round(0x14FFFFFF, dp(12)) : Px.round(0, dp(12)), 0x22FFFFFF));
            r.addView(Px.icon(this, (String) it[0], on ? Px.OR_L : 0xFF8D8A83, 20));
            TextView t = tx((String) it[1], 15, on ? Color.WHITE : 0xFFD7D3CB, on ? Px.SEMI : Px.MED);
            t.setPadding(dp(12), 0, 0, 0);
            r.addView(t, w(1));
            if (((String) it[2]).length() > 0) r.addView(tx((String) it[2], 12, 0xFF8D8A83, Px.MED));
            r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { closeOverlay(); drawerGo(act); } });
            col.addView(r);
        }
    }

    void drawerGo(int a) {
        switch (a) {
            case 0: openTab(0); break;
            case 1: openTab(1); break;
            case 2: searchQ = ""; bookFilter = "All"; go(bookings()); break;
            case 3: openTab(2); break;
            case 4: go(missedCalls()); break;
            case 5: openTab(3); break;
            case 6: go(reports()); break;
            case 7: go(commission()); break;
            case 8: go(manifestAll()); break;
            case 9: go(calculator()); break;
            case 10: go(askAi()); break;
            case 11: go(activity()); break;
            case 12: case 13: openAdmin(); break;
            case 15: go(newBooking(null)); break;
            case 16: go(payPick()); break;
            case 17: go(newInquiry()); break;
            default: openTab(4);
        }
        if (page != null) redrawStatus();
    }

    void redrawStatus() {
        int f = View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE;
        if (!darkTop) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        root.setSystemUiVisibility(f);
    }

    @Override
    void closeOverlay() { super.closeOverlay(); redrawStatus(); }

    // ---------------- tours ----------------

    Runnable tours() {
        return new Runnable() {
            public void run() {
                LinearLayout col = page(true);
                LinearLayout tr = titleRow(col, "Tour Dates");
                tr.addView(roundBtn("plus", true, new View.OnClickListener() { public void onClick(View v) { go(newBooking(null)); } }));
                tr.addView(roundBtn("search", false, new View.OnClickListener() { public void onClick(View v) { searchQ = ""; focusSearch = true; bookFilter = "All"; go(bookings()); } }));
                String today = StaffData.today();
                List<JSONObject> on = onTourBatches(), up = upcomingBatches(), past = new ArrayList<JSONObject>();
                for (JSONObject b : StaffData.get("tourBatches")) if (!on.contains(b) && !up.contains(b)) past.add(b);
                StaffData.sortBy(past, "departureDate", true);
                col.addView(chips(new String[]{"Upcoming|Upcoming " + up.size(), "On tour|On tour " + on.size(), "Past|Past " + past.size(), "Private|No group"}, toursFilter, new Pick() {
                    public void pick(String v) { if (v.equals("Private")) { batchTab = "Bookings"; batchFilter = "All"; go(batch("")); return; } toursFilter = v; redraw(); }
                }), m(0, 4, 0, 8));
                if (StaffData.loadedAt == 0) { skeleton(col, 1); return; }
                if ("Upcoming".equals(toursFilter)) {
                    if (!on.isEmpty()) { col.addView(sec("On tour now"), m(0, 8, 0, 8)); for (JSONObject b : on) col.addView(batchCard(b), m(0, 0, 0, 8)); }
                    col.addView(sec("Upcoming"), m(0, 8, 0, 8));
                    for (JSONObject b : up) col.addView(batchCard(b), m(0, 0, 0, 8));
                    if (up.isEmpty()) empty(col, "No upcoming dates");
                } else {
                    List<JSONObject> l = "On tour".equals(toursFilter) ? on : past;
                    for (JSONObject b : l) col.addView(batchCard(b), m(0, 0, 0, 8));
                    if (l.isEmpty()) empty(col, "Nothing here");
                }
            }
        };
    }

    View batchCard(final JSONObject b) {
        final String id = StaffData.str(b, "_id");
        double[] s = batchSums(id);
        long seats = Math.round(StaffData.num(b, "totalSeats"));
        String dep = StaffData.str(b, "departureDate");
        long dl = daysTo(dep);
        LinearLayout c = U.row(this);
        c.setBackground(U.ripple(Px.stroke(Color.WHITE, dp(20), dp(1), Px.LINE), 0x14EF7B10));
        Px.lift(c, 1);
        c.setPadding(dp(8), dp(8), dp(12), dp(8));
        FrameLayout th = new FrameLayout(this);
        th.addView(new Px.PhotoView(this, batchPhoto(b), dp(14)).flat(0.38f), fill());
        LinearLayout dt = U.col(this);
        dt.setGravity(Gravity.CENTER);
        String[] dm = StaffData.dayMonth(dep);
        TextView mo = tx(dm[1].toUpperCase(Locale.US), 11, 0xE6FFFFFF, Px.SEMI);
        mo.setGravity(Gravity.CENTER);
        dt.addView(mo, new LinearLayout.LayoutParams(-1, -2));
        TextView dn = tx(dm[0].replaceFirst("^0", ""), 24, Color.WHITE, Px.DISPLAY);
        dn.setGravity(Gravity.CENTER);
        dt.addView(dn, new LinearLayout.LayoutParams(-1, -2));
        th.addView(dt, fill());
        c.addView(th, new LinearLayout.LayoutParams(dp(72), dp(72)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        t.addView(one(tx(cap(StaffData.str(b, "title")), 15, Px.INK, Px.SEMI)));
        t.addView(one(s12((int) s[4] + " bookings · " + (dl > 0 ? dl + " days left" : dl == 0 ? "Leaving today" : endDate(b).compareTo(StaffData.today()) >= 0 ? "On tour now" : "Completed"))));
        TextView mn = one(tx(lakh(s[2]) + "  of " + lakh(s[1]), 12, Px.INK, Px.MED));
        mn.setPadding(0, dp(6), 0, 0);
        t.addView(mn);
        c.addView(t, w(1));
        boolean over = seats > 0 && s[0] > seats;
        c.addView(ring(seats > 0 ? s[0] / seats : 0, 48, over ? Px.RED : Px.INK, Px.TRACK, 4, String.valueOf((int) s[0]), over ? Px.RED : Px.INK, 12));
        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { batchTab = "Bookings"; batchFilter = "All"; go(batch(id)); } });
        return c;
    }

    // ---------------- tour date folder ----------------

    Runnable batch(final String id) {
        return new Runnable() {
            public void run() {
                final JSONObject b = StaffData.batch(id);
                final List<JSONObject> bk = new ArrayList<JSONObject>();
                if (b == null) { for (JSONObject x : StaffData.get("tourBookings")) if (StaffData.batch(StaffData.str(x, "tourBatchId")) == null) bk.add(x); }
                else bk.addAll(StaffData.bookingsOf(id));
                StaffData.sortBy(bk, "customerName", false);
                LinearLayout col = page(false, false, 0);
                darkTop = true;
                // photo header
                FrameLayout hero = new FrameLayout(StaffPages.this);
                hero.addView(new Px.PhotoView(StaffPages.this, b == null ? "kashmir-winter" : batchPhoto(b), 0).shade(0.5f, 0.38f, 0.92f), fill());
                LinearLayout hc = U.col(StaffPages.this);
                hc.setPadding(dp(16), statusH + dp(8), dp(16), dp(36));
                LinearLayout bar = U.row(StaffPages.this);
                FrameLayout back = glassBtn("left", new View.OnClickListener() { public void onClick(View v) { onBackPressed(); } });
                ((LinearLayout.LayoutParams) back.getLayoutParams()).leftMargin = 0;
                bar.addView(back);
                bar.addView(new View(StaffPages.this), new LinearLayout.LayoutParams(0, 1, 1));
                bar.addView(glassBtn("share", new View.OnClickListener() { public void onClick(View v) { share(manifestText(b, bk)); } }));
                hc.addView(bar);
                hc.addView(new View(StaffPages.this), new LinearLayout.LayoutParams(-1, 0, 1));
                String title, sub;
                if (b == null) { title = "No group"; sub = "Private / custom bookings"; }
                else {
                    title = cap(StaffData.str(b, "title"));
                    sub = shortDest(StaffData.str(b, "destination")) + " · " + StaffData.nice(StaffData.str(b, "departureDate")) + " – " + StaffData.nice(endDate(b));
                    long dl = daysTo(StaffData.str(b, "departureDate"));
                    LinearLayout pr = U.row(StaffPages.this);
                    pr.addView(pill(dl > 0 ? "in " + dl + " days" : dl == 0 ? "Today" : endDate(b).compareTo(StaffData.today()) >= 0 ? "● On tour · day " + (1 - dl) : "Completed", Color.WHITE, Px.OR));
                    TextView tm = tx("  " + StaffData.str(b, "travelMode") + " · " + Math.round(StaffData.num(b, "durationDays")) + " days", 12, 0xD9FFFFFF, Px.REG);
                    pr.addView(tm);
                    hc.addView(pr);
                }
                TextView ht = tx(title, 34, Color.WHITE, Px.DISPLAY);
                ht.setLetterSpacing(-0.035f);
                hc.addView(one(ht), m(0, 8, 0, 0));
                hc.addView(one(tx(sub, 15, 0xCCFFFFFF, Px.REG)));
                hero.addView(hc, fill());
                col.addView(hero, new LinearLayout.LayoutParams(-1, dp(300) + statusH));

                LinearLayout body = U.col(StaffPages.this);
                body.setBackground(Px.round(Px.BG, dp(24)));
                body.setPadding(dp(16), dp(16), dp(16), 0);
                LinearLayout.LayoutParams bl = new LinearLayout.LayoutParams(-1, -2);
                bl.topMargin = -dp(24);
                col.addView(body, bl);

                double[] s = b == null ? new double[5] : batchSums(id);
                if (b == null) for (JSONObject x : bk) if (!StaffData.cancelled(x)) { s[0] += pax(x); s[1] += StaffData.num(x, "totalAmount"); s[3] += StaffData.due(x); s[4]++; }
                if (b == null) s[2] = s[1] - s[3];
                long seats = b == null ? 0 : Math.round(StaffData.num(b, "totalSeats"));
                body.addView(evenRow(stat("Passengers", (int) s[0] + (seats > 0 ? "/" + seats : ""), seats > 0 && s[0] > seats ? Px.RED : Px.INK),
                        stat("Collected", lakh(s[2]), Px.GREEN), stat("Due", lakh(s[3]), s[3] > 0 ? Px.RED : Px.INK)));
                body.addView(segment(new String[]{"Bookings", "Passengers", "Expenses", "Rates"}, batchTab, new Pick() {
                    public void pick(String v) { batchTab = v; redraw(); }
                }), m(0, 16, 0, 8));
                if ("Passengers".equals(batchTab)) passengers(body, b, bk);
                else if ("Expenses".equals(batchTab)) kharcha(body, id, s);
                else if ("Rates".equals(batchTab)) rates(body, b);
                else bookingsTab(body, bk);
                if (b != null && "Bookings".equals(batchTab)) {
                    TextView nb = button("Add a booking to this date", "plus", 0);
                    nb.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(newBooking(b)); } });
                    bottomButton(nb);
                }
            }
        };
    }

    void bookingsTab(final LinearLayout body, final List<JSONObject> bk) {
        int due = 0, paid = 0, tick = 0;
        for (JSONObject x : bk) {
            if (StaffData.cancelled(x)) continue;
            if (StaffData.due(x) > 0) due++; else paid++;
            if (!"2_WAY".equals(StaffData.str(x, "ticketStatus"))) tick++;
        }
        body.addView(chips(new String[]{"All|All " + bk.size(), "Due|Due " + due, "Paid|Paid " + paid, "Tickets|Ticket pending " + tick}, batchFilter, new Pick() {
            public void pick(String v) { batchFilter = v; redraw(); }
        }), m(0, 4, 0, 4));
        int n = 0;
        for (JSONObject x : bk) {
            boolean ok = "All".equals(batchFilter)
                    || ("Due".equals(batchFilter) && StaffData.due(x) > 0 && !StaffData.cancelled(x))
                    || ("Paid".equals(batchFilter) && StaffData.due(x) == 0 && !StaffData.cancelled(x))
                    || ("Tickets".equals(batchFilter) && !StaffData.cancelled(x) && !"2_WAY".equals(StaffData.str(x, "ticketStatus")));
            if (!ok) continue;
            n++;
            body.addView(bookingCard(x, false), m(0, 0, 0, 8));
        }
        if (n == 0) empty(body, "No one in this list");
    }

    /** Booking card: name, number, pax, total, received, baaki on the outside. Style from prefs (0 A, 1 B, 2 C, 3 D). */
    View bookingCard(final JSONObject b, boolean showTour) {
        int style = prefs.getInt("cardStyle", 0);
        final String name = cap(StaffData.str(b, "customerName"));
        final String phone = StaffData.str(b, "customerPhone");
        String p10 = StaffData.phone10(phone);
        String ph = p10.length() == 10 ? "+91 " + p10.substring(0, 5) + " " + p10.substring(5) : phone;
        double total = StaffData.num(b, "totalAmount"), got = StaffData.paid(b), due = StaffData.due(b);
        boolean cancel = StaffData.cancelled(b);
        float f = total > 0 ? (float) Math.min(1, got / total) : (due <= 0 ? 1 : 0);
        String where = showTour ? StaffData.nice(StaffData.str(b, "tourDate")) : (StaffData.str(b, "city").length() > 0 ? cap(StaffData.str(b, "city")) : StaffData.str(b, "bookingNumber"));
        LinearLayout c = U.col(this);
        View.OnClickListener open = new View.OnClickListener() { public void onClick(View v) { go(booking(b)); } };
        if (style == 2) {
            // C: mini boarding pass
            Px.clip(c, dp(20));
            LinearLayout top = U.row(this);
            top.setBackgroundColor(Px.DARK);
            top.setPadding(dp(14), dp(12), dp(10), dp(12));
            LinearLayout tt = U.col(this);
            tt.addView(one(tx(name, 15, Color.WHITE, Px.SEMI)));
            tt.addView(one(tx(ph + " · " + where, 12, 0xFF9C988F, Px.REG)));
            top.addView(tt, w(1));
            top.addView(miniIcon("phone", 0xFF7BD49A, 0xFF2A2720, new View.OnClickListener() { public void onClick(View v) { if (phone.length() > 0) U.call(StaffPages.this, phone); } }));
            top.addView(miniIcon("chat", Px.OR_L, 0xFF2A2720, new View.OnClickListener() { public void onClick(View v) { if (phone.length() > 0) U.whatsapp(StaffPages.this, "91" + StaffData.phone10(phone), ""); } }));
            c.addView(top);
            LinearLayout bot = U.row(this);
            bot.setBackgroundColor(Color.WHITE);
            bot.setPadding(dp(14), dp(12), dp(14), dp(12));
            bot.addView(cell("Pax", String.valueOf(pax(b)), Px.INK), w(1));
            bot.addView(cell("Total", amt(total), Px.INK), w(1.3f));
            bot.addView(cell("Received", amt(got), Px.GREEN), w(1.3f));
            bot.addView(cell("Due", cancel ? "Cancel" : due > 0 ? amt(due) : "0", due > 0 && !cancel ? Px.RED : Px.GREEN), w(1.3f));
            c.addView(bot);
            Px.lift(c, 2);
        } else if (style == 0 || style == 3) {
            c.setBackground(Px.stroke(Color.WHITE, dp(18), dp(1), Px.LINE));
            c.setPadding(dp(style == 3 ? 18 : 12), dp(12), dp(12), dp(12));
            LinearLayout r = U.row(this);
            if (style == 0) r.addView(avatar(name, 36));
            LinearLayout tt = U.col(this);
            tt.setPadding(style == 0 ? dp(10) : 0, 0, dp(6), 0);
            LinearLayout nr = U.row(this);
            TextView nm = b15(name);
            nm.setSingleLine(true);
            nm.setEllipsize(android.text.TextUtils.TruncateAt.END);
            nr.addView(nm, new LinearLayout.LayoutParams(0, -2, 1));
            tt.addView(nr);
            String tr = Receipt.travel(b);
            tt.addView(one(s12(ph + " · " + pax(b) + " pax" + (style == 3 ? " · " + where : ""))));
            r.addView(tt, w(1));
            if (style == 0 && tr.length() > 0) {
                TextView cl = pill(tr, tr.equals("AC") ? Px.BLUE : Px.INK2, tr.equals("AC") ? Px.BLUE_SOFT : Px.GREY_SOFT);
                r.addView(cl);
            }
            r.addView(miniIcon("phone", Px.GREEN, Px.GREEN_SOFT, new View.OnClickListener() { public void onClick(View v) { if (phone.length() > 0) U.call(StaffPages.this, phone); } }));
            if (style == 0) r.addView(miniIcon("chat", 0xFF1E9E55, 0xFFE6F6EC, new View.OnClickListener() { public void onClick(View v) { if (phone.length() > 0) U.whatsapp(StaffPages.this, "91" + StaffData.phone10(phone), ""); } }));
            c.addView(r);
            if (style == 0) {
                LinearLayout m3 = U.row(this);
                m3.setBackground(Px.round(Px.BG, dp(12)));
                m3.setPadding(dp(10), dp(6), dp(10), dp(6));
                m3.addView(cell("Total", amt(total), Px.INK), w(1));
                m3.addView(cell("Received", amt(got), Px.GREEN), w(1));
                m3.addView(cell("Due", cancel ? "Cancel" : due > 0 ? amt(due) : "Paid ✓", due > 0 && !cancel ? Px.RED : Px.GREEN), w(1));
                c.addView(m3, m(0, 10, 0, 0));
                View pg = progress(f, Px.GREEN);
                pg.getLayoutParams().height = dp(4);
                c.addView(pg, m(0, 8, 0, 0));
                ((LinearLayout.LayoutParams) c.getChildAt(c.getChildCount() - 1).getLayoutParams()).height = dp(4);
            } else {
                LinearLayout seg = U.row(this);
                Px.clip(seg, dp(10));
                TextView g = tx("Received " + amt(got), 11, Px.GREEN, Px.SEMI);
                g.setSingleLine(true);
                g.setGravity(Gravity.CENTER_VERTICAL);
                g.setPadding(dp(8), 0, dp(4), 0);
                g.setBackgroundColor(Px.GREEN_SOFT);
                seg.addView(g, new LinearLayout.LayoutParams(0, -1, Math.max(f, 0.3f)));
                if (due > 0 && !cancel) {
                    TextView d = tx("Due " + amt(due), 11, Px.RED, Px.SEMI);
                    d.setSingleLine(true);
                    d.setGravity(Gravity.CENTER_VERTICAL);
                    d.setPadding(dp(8), 0, dp(4), 0);
                    d.setBackgroundColor(Px.RED_SOFT);
                    seg.addView(d, new LinearLayout.LayoutParams(0, -1, Math.max(1 - f, 0.3f)));
                }
                c.addView(seg, new LinearLayout.LayoutParams(-1, dp(28)));
                ((LinearLayout.LayoutParams) seg.getLayoutParams()).topMargin = dp(10);
                c.addView(s12("Total " + amt(total) + (cancel ? " · Cancelled" : due <= 0 ? " · Full paid" : "")), m(0, 6, 0, 0));
                final int k = cancel ? Px.INK3 : f >= 1 ? Px.GREEN : f >= 0.5f ? Px.OR : Px.RED;
                FrameLayout fr = new FrameLayout(this);
                Px.clip(fr, dp(20));
                fr.addView(c, new FrameLayout.LayoutParams(-1, -2));
                View bar = new View(this);
                bar.setBackgroundColor(k);
                fr.addView(bar, new FrameLayout.LayoutParams(dp(5), -1));
                fr.setOnClickListener(open);
                fr.setClickable(true);
                return fr;
            }
        } else {
            // B: ring + baaki
            c = U.row(this);
            c.setBackground(Px.stroke(Color.WHITE, dp(20), dp(1), Px.LINE));
            c.setPadding(dp(14), dp(14), dp(14), dp(14));
            c.addView(ring(f, 52, f >= 1 ? Px.GREEN : Px.OR, Px.TRACK, 5, Math.round(f * 100) + "%", Px.INK, 12));
            LinearLayout tt = U.col(this);
            tt.setPadding(dp(12), 0, dp(8), 0);
            tt.addView(one(b15(name)));
            tt.addView(one(s12(ph + " · " + pax(b) + " pax" + (showTour ? " · " + where : ""))));
            TextView mm = s12("Total " + amt(total) + " · Received " + amt(got));
            mm.setPadding(0, dp(3), 0, 0);
            tt.addView(one(mm));
            c.addView(tt, w(1));
            LinearLayout a = U.col(this);
            a.setGravity(Gravity.END);
            if (cancel) a.addView(pill("Cancelled", Px.INK2, Px.GREY_SOFT));
            else if (due > 0) { a.addView(num(amt(due), 17, Px.RED)); a.addView(s12("due")); }
            else a.addView(pill("✓ Paid", Px.GREEN, Px.GREEN_SOFT));
            c.addView(a);
        }
        c.setClickable(true);
        c.setOnClickListener(open);
        return c;
    }

    /** Language picked in the share sheet (starts from More > Message language). */
    String shareLang = "en";

    /** Share sheet: receipt preview, language chips, and where to send it. */
    void shareReceipt(final JSONObject b) {
        shareLang = StaffLang.get(this);
        final LinearLayout c = U.col(this);
        final android.app.Dialog[] dlg = new android.app.Dialog[1];
        shareBody(c, b, dlg);
        dlg[0] = sheet(c);
    }

    void shareBody(final LinearLayout c, final JSONObject b, final android.app.Dialog[] dlg) {
        c.removeAllViews();
        final String p10 = StaffData.phone10(StaffData.str(b, "customerPhone"));
        final String nice = p10.length() == 10 ? "+91 " + p10.substring(0, 5) + " " + p10.substring(5) : "";
        c.addView(h17("Send receipt"));
        c.addView(s12(cap(StaffData.str(b, "customerName")) + (nice.length() > 0 ? " · " + nice : "")), m(0, 2, 0, 0));

        // live preview of the receipt that will be sent
        FrameLayout pv = new FrameLayout(this);
        pv.setBackground(Px.round(0xFFF3F1ED, dp(16)));
        pv.setPadding(dp(12), dp(12), dp(12), dp(12));
        try {
            ImageView iv = new ImageView(this);
            iv.setImageBitmap(Receipt.draw(b, prefs.getInt("receiptStyle", 0), shareLang));
            iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
            pv.addView(iv, new FrameLayout.LayoutParams(-1, dp(250)));
        } catch (Throwable t) { pv.addView(s12("Preview not available")); }
        c.addView(pv, m(0, 12, 0, 12));

        c.addView(tx("Language", 12, Px.INK3, Px.MED), m(0, 0, 0, 6));
        String[] langs = new String[StaffLang.CODES.length];
        for (int i = 0; i < langs.length; i++) langs[i] = StaffLang.CODES[i] + "|" + StaffLang.NAMES[i];
        c.addView(chips(langs, shareLang, new Pick() { public void pick(String v) { shareLang = v; shareBody(c, b, dlg); } }), m(0, 0, 0, 8));

        if (p10.length() == 10)
            c.addView(optionRow("chat", Color.WHITE, 0xFF25D366, "WhatsApp to customer", "Receipt image to " + nice, new View.OnClickListener() {
                public void onClick(View v) { close(dlg); sendReceipt(b, p10, "wa"); }
            }));
        c.addView(optionRow("share", Px.INK, Px.GREY_SOFT, "Share to other apps", "Receipt image · any app or group", new View.OnClickListener() {
            public void onClick(View v) { close(dlg); sendReceipt(b, p10, "any"); }
        }));
        c.addView(optionRow("type", Px.INK, Px.GREY_SOFT, "Send as text", "Short message, no image", new View.OnClickListener() {
            public void onClick(View v) { close(dlg); share(summary(b, shareLang)); }
        }));
        c.addView(optionRow("download", Px.INK, Px.GREY_SOFT, "Save to phone", "Photos › Pictures › Sanzari", new View.OnClickListener() {
            public void onClick(View v) { close(dlg); sendReceipt(b, p10, "save"); }
        }));
    }

    static void close(android.app.Dialog[] d) { try { if (d[0] != null) d[0].dismiss(); } catch (Throwable ignored) {} }

    void sendReceipt(JSONObject b, String p10, String how) {
        try {
            android.net.Uri u = Receipt.save(this, Receipt.draw(b, prefs.getInt("receiptStyle", 0), shareLang), "Sanzari-receipt-" + StaffData.str(b, "bookingNumber") + "-" + System.currentTimeMillis());
            if ("save".equals(how)) { toast("Saved in Pictures › Sanzari"); return; }
            android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_SEND);
            i.setType("image/png");
            i.putExtra(android.content.Intent.EXTRA_STREAM, u);
            i.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if ("wa".equals(how)) {
                i.setPackage("com.whatsapp");
                i.putExtra("jid", "91" + p10 + "@s.whatsapp.net");
                try { startActivity(i); return; } catch (Throwable t) {
                    i.setPackage("com.whatsapp.w4b");
                    try { startActivity(i); return; } catch (Throwable t2) { i.setPackage(null); i.removeExtra("jid"); }
                }
            }
            startActivity(android.content.Intent.createChooser(i, "Share receipt"));
        } catch (Throwable t) { toast("Could not make receipt: " + t.getMessage()); }
    }

    View cell(String label, String value, int color) {
        LinearLayout c = U.col(this);
        c.addView(one(tx(label, 11, Px.INK3, Px.REG)));
        TextView v = num(value, 14, color);
        v.setSingleLine(true);
        c.addView(v);
        return c;
    }

    FrameLayout miniIcon(String icon, int fg, int bg, View.OnClickListener l) {
        FrameLayout f = iconTile(icon, fg, bg, 34, 12, 16);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(34), dp(34));
        lp.leftMargin = dp(6);
        f.setLayoutParams(lp);
        f.setClickable(true);
        f.setOnClickListener(l);
        return f;
    }

    View progress(float f, int color) {
        FrameLayout t = new FrameLayout(this);
        t.setBackground(Px.round(Px.TRACK, dp(3)));
        View v = new View(this);
        v.setBackground(Px.round(color, dp(3)));
        t.addView(v, new FrameLayout.LayoutParams(0, -1));
        final View fv = v;
        final float ff = f;
        t.addOnLayoutChangeListener(new View.OnLayoutChangeListener() {
            public void onLayoutChange(View p, int l, int tp, int r, int bt, int ol, int ot, int or, int ob) {
                int w = Math.round((r - l) * ff);
                if (fv.getLayoutParams().width != w) { fv.getLayoutParams().width = w; fv.post(new Runnable() { public void run() { fv.requestLayout(); } }); }
            }
        });
        t.setLayoutParams(new LinearLayout.LayoutParams(-1, dp(6)));
        return t;
    }

    View bookingRow(final JSONObject b, boolean showTour) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(12));
        double due = StaffData.due(b);
        boolean cancel = StaffData.cancelled(b);
        r.addView(avatar(StaffData.str(b, "customerName"), 40));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        t.addView(one(b15(cap(StaffData.str(b, "customerName")))));
        String sub = (showTour ? cap(StaffData.str(b, "tourBatchTitle").length() > 0 ? StaffData.str(b, "tourBatchTitle") : StaffData.nice(StaffData.str(b, "tourDate"))) : StaffData.str(b, "bookingNumber"))
                + " · " + pax(b) + " pax" + (StaffData.str(b, "city").length() > 0 ? " · " + cap(StaffData.str(b, "city")) : "");
        t.addView(one(s12(sub)));
        r.addView(t, w(1));
        LinearLayout a = U.col(this);
        a.setGravity(Gravity.END);
        if (cancel) a.addView(pill("Cancelled", Px.INK2, Px.GREY_SOFT));
        else if (due > 0) { a.addView(tx(lakh(due), 15, Px.RED, Px.SEMI)); a.addView(tx("due", 12, Px.INK3, Px.REG)); }
        else a.addView(pill("✓ Paid", Px.GREEN, Px.GREEN_SOFT));
        r.addView(a);
        r.setBackground(U.ripple(new GradientDrawable(), 0x14EF7B10));
        r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(booking(b)); } });
        return r;
    }

    void passengers(LinearLayout body, JSONObject b, List<JSONObject> bk) {
        int ad = 0, kid = 0, inf = 0;
        List<String[]> ppl = new ArrayList<String[]>();
        for (JSONObject x : bk) {
            if (StaffData.cancelled(x)) continue;
            JSONArray mem = x.optJSONArray("members");
            for (int i = 0; mem != null && i < mem.length(); i++) {
                JSONObject p = mem.optJSONObject(i);
                if (p == null) continue;
                String age = StaffData.str(p, "age");
                double ag = -1;
                try { ag = Double.parseDouble(age.trim()); } catch (Exception ignored) {}
                if (ag >= 0 && ag < 5) inf++; else if (ag >= 5 && ag < 12) kid++; else ad++;
                ppl.add(new String[]{StaffData.str(p, "name"), age, StaffData.str(p, "gender"), StaffData.str(x, "customerName"), StaffData.str(x, "bookingNumber")});
            }
        }
        body.addView(evenRow(stat("Adults", String.valueOf(ad), Px.INK), stat("Kids 5–11", String.valueOf(kid), Px.INK), stat("Infants", String.valueOf(inf), Px.INK)), m(0, 4, 0, 8));
        final String text = manifestText(b, bk);
        body.addView(evenRow(mini("WhatsApp / Share", "share", Px.INK, 0, true), mini("Copy list", "clipboard", Px.INK, 0, true)), m(0, 0, 0, 8));
        LinearLayout acts = (LinearLayout) body.getChildAt(body.getChildCount() - 1);
        ((FrameLayout) acts.getChildAt(0)).getChildAt(0).setOnClickListener(new View.OnClickListener() { public void onClick(View v) { share(text); } });
        ((FrameLayout) acts.getChildAt(2)).getChildAt(0).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                cm.setPrimaryClip(android.content.ClipData.newPlainText("manifest", text));
                toast("List copied");
            }
        });
        for (int i = 0; i < ppl.size(); i++) {
            String[] p = ppl.get(i);
            LinearLayout r = U.row(this);
            r.setPadding(0, dp(10), 0, dp(10));
            TextView no = tx(String.valueOf(i + 1), 12, Px.INK3, Px.SEMI);
            r.addView(no, new LinearLayout.LayoutParams(dp(28), -2));
            LinearLayout t = U.col(this);
            t.addView(one(b15(cap(p[0]))));
            t.addView(one(s12(cap(p[3]) + " · " + p[4])));
            r.addView(t, w(1));
            String g = p[2].toLowerCase(Locale.US).startsWith("f") ? "F" : p[2].length() > 0 ? "M" : "";
            r.addView(pill((g.length() > 0 ? g + " · " : "") + (p[1].length() > 0 ? p[1] : "–"), Px.INK2, Px.GREY_SOFT));
            if (i > 0) body.addView(line());
            body.addView(r);
        }
        if (ppl.isEmpty()) empty(body, "Could not make passenger list");
    }

    String manifestText(JSONObject b, List<JSONObject> bk) {
        StringBuilder sb = new StringBuilder();
        sb.append("*Sanzari Tourism · Passenger list*\n");
        if (b != null) sb.append(cap(StaffData.str(b, "title"))).append(" · ").append(shortDest(StaffData.str(b, "destination"))).append("\n");
        sb.append("\n");
        int n = 0;
        for (JSONObject x : bk) {
            if (StaffData.cancelled(x)) continue;
            JSONArray mem = x.optJSONArray("members");
            for (int i = 0; mem != null && i < mem.length(); i++) {
                JSONObject p = mem.optJSONObject(i);
                if (p == null) continue;
                n++;
                sb.append(n).append(". ").append(cap(StaffData.str(p, "name")));
                String age = StaffData.str(p, "age"), g = StaffData.str(p, "gender");
                if (age.length() > 0 || g.length() > 0) sb.append(" (").append(g.length() > 0 ? g.substring(0, 1).toUpperCase(Locale.US) : "").append(age.length() > 0 ? (g.length() > 0 ? ", " : "") + age : "").append(")");
                sb.append(" · ").append(StaffData.str(x, "bookingNumber")).append("\n");
            }
        }
        sb.append("\nTotal ").append(n).append(" passengers");
        return sb.toString();
    }

    void kharcha(LinearLayout body, String id, double[] s) {
        double tot = 0;
        List<JSONObject> ex = new ArrayList<JSONObject>();
        for (JSONObject e : StaffData.get("tourExpenses")) if (id.length() > 0 && id.equals(StaffData.str(e, "tourBatchId"))) { ex.add(e); tot += StaffData.num(e, "amount"); }
        StaffData.sortBy(ex, "date", true);
        body.addView(evenRow(stat("Expenses", lakh(tot), Px.INK), stat("Profit in hand", lakh(s[2] - tot), s[2] - tot >= 0 ? Px.GREEN : Px.RED)), m(0, 4, 0, 8));
        for (int i = 0; i < ex.size(); i++) {
            JSONObject e = ex.get(i);
            StaffData.Entry en = new StaffData.Entry();
            en.amount = -StaffData.num(e, "amount");
            en.date = StaffData.day(StaffData.str(e, "date"));
            en.title = StaffData.str(e, "description").length() > 0 ? StaffData.str(e, "description") : StaffData.str(e, "category");
            en.wallet = StaffData.str(e, "walletName");
            en.sub = StaffData.str(e, "category");
            en.kind = "tourExpense";
            if (i > 0) body.addView(line());
            body.addView(entryRow(en));
        }
        if (ex.isEmpty()) empty(body, "No expenses for this date");
    }

    void rates(LinearLayout body, JSONObject b) {
        if (b == null) { empty(body, "No rates for bookings without a group"); return; }
        LinearLayout c = listCard();
        String[][] rows = {{"AC Train", "priceAcTrain"}, {"Non-AC Train", "priceNonAcTrain"}, {"Flight", "priceFlight"}, {"Child (half)", "priceChildHalf"}, {"Base per person", "basePricePerPerson"}};
        int n = 0;
        for (String[] r : rows) {
            double v = StaffData.num(b, r[1]);
            if (v <= 0) continue;
            LinearLayout row = U.row(this);
            row.setPadding(0, dp(14), 0, dp(14));
            row.addView(tx(r[0], 15, Px.INK2, Px.REG), w(1));
            row.addView(tx(StaffData.money(v), 15, Px.INK, Px.SEMI));
            if (n++ > 0) c.addView(line());
            c.addView(row);
        }
        body.addView(c, m(0, 4, 0, 8));
        String[][] info = {{"Pickup", StaffData.str(b, "pickupCity")}, {"Tour type", StaffData.str(b, "tourType")}, {"Status", StaffData.str(b, "status")}, {"Notes", StaffData.str(b, "notes")}};
        LinearLayout c2 = listCard();
        n = 0;
        for (String[] r : info) {
            if (r[1].length() == 0) continue;
            LinearLayout row = U.row(this);
            row.setPadding(0, dp(14), 0, dp(14));
            row.addView(tx(r[0], 15, Px.INK2, Px.REG), w(1));
            TextView v = tx(r[1], 15, Px.INK, Px.MED);
            v.setGravity(Gravity.END);
            row.addView(v, w(1.4f));
            if (n++ > 0) c2.addView(line());
            c2.addView(row);
        }
        if (n > 0) body.addView(c2, m(0, 0, 0, 8));
        TextView pdf = button("Kashmir itinerary PDF", "file", 2);
        pdf.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.open(StaffPages.this, "https://sanzaritourism.com/downloads/kashmir-itinerary-2026.pdf"); } });
        body.addView(pdf, m(0, 4, 0, 0));
    }

    // ---------------- bookings search ----------------

    Runnable bookings() {
        return new Runnable() {
            public void run() {
                LinearLayout col = page(false);
                backRow(col, null);
                col.addView(h28("Bookings"), m(0, 0, 0, 12));
                LinearLayout sb = U.row(StaffPages.this);
                sb.setBackground(Px.stroke(Color.WHITE, dp(14), dp(1), Px.LINE));
                sb.setPadding(dp(14), 0, dp(8), 0);
                sb.addView(Px.icon(StaffPages.this, "search", Px.INK3, 18));
                final EditText q = new EditText(StaffPages.this);
                q.setHint("Name, mobile or booking no.");
                q.setText(searchQ);
                q.setSingleLine(true);
                q.setTextSize(15);
                q.setTypeface(Px.REG);
                q.setTextColor(Px.INK);
                q.setHintTextColor(Px.INK3);
                q.setBackground(null);
                q.setPadding(dp(8), dp(12), dp(8), dp(12));
                sb.addView(q, w(1));
                col.addView(sb, m(0, 0, 0, 12));
                final LinearLayout chipsBox = U.col(StaffPages.this);
                col.addView(chipsBox);
                final LinearLayout list = U.col(StaffPages.this);
                col.addView(list);
                final Runnable[] fill = new Runnable[1];
                fill[0] = new Runnable() {
                    public void run() {
                        list.removeAllViews();
                        chipsBox.removeAllViews();
                        String ql = searchQ.toLowerCase(Locale.US), qd = searchQ.replaceAll("[^0-9]", "");
                        List<JSONObject> hits = new ArrayList<JSONObject>();
                        int due = 0, paid = 0, all = 0;
                        for (JSONObject b : StaffData.get("tourBookings")) {
                            String hay = (StaffData.str(b, "customerName") + " " + StaffData.str(b, "bookingNumber") + " " + StaffData.str(b, "city") + " " + StaffData.str(b, "tourBatchTitle")).toLowerCase(Locale.US);
                            boolean ph = qd.length() >= 4 && StaffData.phone10(StaffData.str(b, "customerPhone")).contains(qd);
                            if (ql.length() > 0 && !hay.contains(ql) && !ph) continue;
                            all++;
                            boolean isDue = StaffData.due(b) > 0 && !StaffData.cancelled(b);
                            if (isDue) due++; else if (!StaffData.cancelled(b)) paid++;
                            if ("Due".equals(bookFilter) && !isDue) continue;
                            if ("Paid".equals(bookFilter) && (isDue || StaffData.cancelled(b))) continue;
                            hits.add(b);
                        }
                        StaffData.sortBy(hits, "Due".equals(bookFilter) ? "tourDate" : "updatedAt", !"Due".equals(bookFilter));
                        chipsBox.addView(chips(new String[]{"All|All " + all, "Due|Due " + due, "Paid|Paid " + paid}, bookFilter, new Pick() {
                            public void pick(String v) { bookFilter = v; fill[0].run(); }
                        }), m(0, 0, 0, 4));
                        for (int i = 0; i < hits.size() && i < 120; i++) {
                            list.addView(bookingCard(hits.get(i), true), m(0, 0, 0, 8));
                        }
                        if (hits.isEmpty()) empty(list, "Nothing found");
                    }
                };
                q.addTextChangedListener(new TextWatcher() {
                    public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
                    public void onTextChanged(CharSequence s, int a, int b, int c) {}
                    public void afterTextChanged(Editable s) { searchQ = s.toString().trim(); fill[0].run(); }
                });
                fill[0].run();
                if (focusSearch) {
                    focusSearch = false;
                    q.requestFocus();
                    ui.postDelayed(new Runnable() { public void run() { ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).showSoftInput(q, 0); } }, 200);
                }
            }
        };
    }

    // ---------------- booking detail ----------------

    Runnable booking(final JSONObject b0) {
        return new Runnable() {
            public void run() {
                final JSONObject b = fresh("tourBookings", b0);
                LinearLayout col = page(false);
                final String phone = StaffData.str(b, "customerPhone");
                backRow(col, StaffData.str(b, "bookingNumber"));
                final double total = StaffData.num(b, "totalAmount"), due = StaffData.due(b), paid = Math.max(0, total - due);
                final boolean cancel = StaffData.cancelled(b);

                // boarding pass ticket
                LinearLayout pass = U.col(StaffPages.this);
                Px.clip(pass, dp(24));
                LinearLayout top = U.col(StaffPages.this);
                top.setBackgroundColor(Px.DARK);
                top.setPadding(dp(16), dp(16), dp(16), dp(16));
                LinearLayout r1 = U.row(StaffPages.this);
                r1.addView(avatar(StaffData.str(b, "customerName"), 40));
                LinearLayout nm = U.col(StaffPages.this);
                nm.setPadding(dp(12), 0, dp(8), 0);
                nm.addView(one(tx(cap(StaffData.str(b, "customerName")), 17, Color.WHITE, Px.SEMI)));
                nm.addView(one(tx((StaffData.str(b, "city").length() > 0 ? cap(StaffData.str(b, "city")) + " · " : "") + pax(b) + " passengers", 12, 0xFFA8A49C, Px.REG)));
                r1.addView(nm, w(1));
                String cat = StaffData.str(b, "packageCategory");
                if (cancel) r1.addView(pill("Cancelled", 0xFFFFB4A8, 0xFF3A221D));
                else if (cat.length() > 0) r1.addView(pill(cat, 0xFFFFC58A, Px.DARK3));
                top.addView(r1);
                LinearLayout r2 = U.row(StaffPages.this);
                r2.setPadding(0, dp(20), 0, 0);
                LinearLayout fr = U.col(StaffPages.this);
                fr.addView(tx("FROM", 11, 0xFF8D8A83, Px.SEMI));
                fr.addView(tx("BHUJ", 26, Color.WHITE, Px.DISPLAY));
                r2.addView(fr);
                FrameLayout mid = new FrameLayout(StaffPages.this);
                View dash = dashLine();
                mid.addView(dash, new FrameLayout.LayoutParams(-1, dp(2), Gravity.CENTER_VERTICAL));
                FrameLayout trn = new FrameLayout(StaffPages.this);
                trn.setBackgroundColor(Px.DARK);
                trn.setPadding(dp(6), 0, dp(6), 0);
                trn.addView(Px.icon(StaffPages.this, "train", Px.OR_L, 18));
                mid.addView(trn, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
                LinearLayout.LayoutParams ml = new LinearLayout.LayoutParams(0, dp(24), 1);
                ml.setMargins(dp(12), dp(14), dp(12), 0);
                r2.addView(mid, ml);
                LinearLayout to = U.col(StaffPages.this);
                to.setGravity(Gravity.END);
                to.addView(tx("TO", 11, 0xFF8D8A83, Px.SEMI));
                to.addView(tx(shortDest(StaffData.str(b, "destination")).toUpperCase(Locale.US).split(" ")[0], 26, Color.WHITE, Px.DISPLAY));
                r2.addView(to);
                top.addView(r2);
                LinearLayout r3 = U.row(StaffPages.this);
                r3.setPadding(0, dp(8), 0, 0);
                String tt = StaffData.str(b, "tourBatchTitle").length() > 0 ? cap(StaffData.str(b, "tourBatchTitle")) : StaffData.nice(StaffData.str(b, "tourDate"));
                r3.addView(tx(tt + " · " + StaffData.str(b, "travelClass").replace(" Train", ""), 12, 0xFFA8A49C, Px.REG), w(1));
                String ts = StaffData.str(b, "ticketStatus");
                r3.addView(tx("2_WAY".equals(ts) ? "Ticket ✓ 2-way" : "1_WAY".equals(ts) ? "Ticket 1-way" : "Ticket pending", 12, "2_WAY".equals(ts) ? 0xFF8FE0B0 : 0xFFFFC58A, Px.MED));
                top.addView(r3);
                pass.addView(top);
                // perforation
                FrameLayout perf = new FrameLayout(StaffPages.this);
                perf.setBackgroundColor(Color.WHITE);
                View pd = dashLineLight();
                perf.addView(pd, new FrameLayout.LayoutParams(-1, dp(2), Gravity.CENTER_VERTICAL));
                View n1 = new View(StaffPages.this);
                n1.setBackground(Px.round(Px.BG, dp(10)));
                FrameLayout.LayoutParams n1l = new FrameLayout.LayoutParams(dp(20), dp(20), Gravity.START | Gravity.CENTER_VERTICAL);
                n1l.leftMargin = -dp(10);
                perf.addView(n1, n1l);
                View n2 = new View(StaffPages.this);
                n2.setBackground(Px.round(Px.BG, dp(10)));
                FrameLayout.LayoutParams n2l = new FrameLayout.LayoutParams(dp(20), dp(20), Gravity.END | Gravity.CENTER_VERTICAL);
                n2l.rightMargin = -dp(10);
                perf.addView(n2, n2l);
                pass.addView(perf, new LinearLayout.LayoutParams(-1, dp(20)));
                LinearLayout bot = U.row(StaffPages.this);
                bot.setBackgroundColor(Color.WHITE);
                bot.setPadding(dp(16), dp(4), dp(16), dp(16));
                double fr2 = total > 0 ? paid / total : 0;
                bot.addView(ring(fr2, 64, Px.GREEN, Px.TRACK, 6, Math.round(fr2 * 100) + "%", Px.INK, 13));
                LinearLayout pv = U.col(StaffPages.this);
                pv.setPadding(dp(16), 0, 0, 0);
                pv.addView(s12("Paid"));
                LinearLayout pr = U.row(StaffPages.this);
                pr.setGravity(Gravity.BOTTOM);
                pr.addView(num(amt(paid), 17, Px.INK));
                pr.addView(tx("  / " + amt(total), 12, Px.INK2, Px.REG));
                pv.addView(pr);
                pv.addView(s12(cancel ? "Status" : "Due"), m(0, 4, 0, 0));
                pv.addView(num(cancel ? "Cancelled" : due > 0 ? amt(due) : "Fully paid", 17, cancel ? Px.INK2 : due > 0 ? Px.RED : Px.GREEN));
                bot.addView(pv, w(1));
                pass.addView(bot);
                FrameLayout passWrap = new FrameLayout(StaffPages.this);
                passWrap.addView(pass);
                Px.lift(passWrap, 8);
                passWrap.setBackground(Px.round(Color.WHITE, dp(24)));
                col.addView(passWrap, m(0, 0, 0, 16));

                // round actions
                LinearLayout ar = U.row(StaffPages.this);
                Object[][] acts = {{"phone", "Call", Px.GREEN, Px.GREEN_SOFT}, {"chat", due > 0 && !cancel ? "Reminder" : "WhatsApp", Px.GREEN, Px.GREEN_SOFT},
                        {"share", "Share", Px.INK, Px.GREY_SOFT}, {"folder", "Tour date", Px.INK, Px.GREY_SOFT}};
                for (int i = 0; i < acts.length; i++) {
                    final int idx = i;
                    LinearLayout a = U.col(StaffPages.this);
                    a.setGravity(Gravity.CENTER_HORIZONTAL);
                    LinearLayout.LayoutParams il = new LinearLayout.LayoutParams(dp(48), dp(48));
                    il.gravity = Gravity.CENTER_HORIZONTAL;
                    a.addView(iconTile((String) acts[i][0], (Integer) acts[i][2], (Integer) acts[i][3], 48, 16, 22), il);
                    TextView l = tx((String) acts[i][1], 12, Px.INK, Px.MED);
                    l.setGravity(Gravity.CENTER);
                    l.setSingleLine(true);
                    l.setPadding(0, dp(6), 0, 0);
                    a.addView(l, new LinearLayout.LayoutParams(-1, -2));
                    a.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) {
                            if (idx == 0) { if (phone.length() > 0) U.call(StaffPages.this, phone); }
                            else if (idx == 1) { if (phone.length() > 0) U.whatsapp(StaffPages.this, "91" + StaffData.phone10(phone), due > 0 && !cancel ? reminder(b, due, StaffLang.get(StaffPages.this)) : ""); }
                            else if (idx == 2) shareReceipt(b);
                            else { String bid = StaffData.str(b, "tourBatchId"); batchTab = "Bookings"; batchFilter = "All"; go(batch(StaffData.batch(bid) == null ? "" : bid)); }
                        }
                    });
                    ar.addView(a, new LinearLayout.LayoutParams(0, -2, 1));
                }
                col.addView(ar, m(0, 0, 0, 8));

                // travellers
                JSONArray mem = b.optJSONArray("members");
                col.addView(h17("Passengers · " + pax(b)), m(0, 16, 0, 4));
                for (int i = 0; mem != null && i < mem.length(); i++) {
                    JSONObject p = mem.optJSONObject(i);
                    if (p == null) continue;
                    LinearLayout pr2 = U.row(StaffPages.this);
                    pr2.setPadding(0, dp(10), 0, dp(10));
                    pr2.addView(avatar(StaffData.str(p, "name"), 32));
                    TextView pn = one(b15(cap(StaffData.str(p, "name"))));
                    pn.setPadding(dp(12), 0, 0, 0);
                    pr2.addView(pn, w(1));
                    String age = StaffData.str(p, "age"), gen = StaffData.str(p, "gender");
                    pr2.addView(pill((gen.length() > 0 ? gen.substring(0, 1).toUpperCase(Locale.US) + " · " : "") + (age.length() > 0 ? age + " yrs" : "–"), Px.INK2, Px.GREY_SOFT));
                    if (i > 0) col.addView(line());
                    col.addView(pr2);
                }

                // payments
                col.addView(h17("Payments"), m(0, 16, 0, 4));
                JSONArray h = b.optJSONArray("paymentHistory");
                int n = 0;
                for (int i = h == null ? -1 : h.length() - 1; i >= 0; i--) {
                    JSONObject p = h.optJSONObject(i);
                    if (p == null) continue;
                    LinearLayout r = U.row(StaffPages.this);
                    r.setPadding(0, dp(12), 0, dp(12));
                    r.addView(iconTile("in", Px.GREEN, Px.GREEN_SOFT, 40, 20, 18));
                    LinearLayout t = U.col(StaffPages.this);
                    t.setPadding(dp(12), 0, dp(8), 0);
                    String note = clean(StaffData.str(p, "notes"));
                    t.addView(one(b15(note.length() > 0 ? note : "Payment")));
                    t.addView(one(s12(StaffData.nice(StaffData.day(StaffData.str(p, "date"))) + " · " + StaffData.str(p, "paymentMode") + " · " + StaffData.str(p, "walletName")
                            + (StaffData.str(p, "receivedBy").length() > 0 ? " · " + StaffData.str(p, "receivedBy") : ""))));
                    r.addView(t, w(1));
                    r.addView(tx("+" + amt(StaffData.num(p, "amount")), 15, Px.GREEN, Px.SEMI));
                    if (n++ > 0) col.addView(line());
                    col.addView(r);
                }
                double adv = (h == null || h.length() == 0) ? StaffData.num(b, "advancePaid") : 0;
                if (adv > 0.5) {
                    LinearLayout r = U.row(StaffPages.this);
                    r.setPadding(0, dp(12), 0, dp(12));
                    r.addView(iconTile("in", Px.GREEN, Px.GREEN_SOFT, 40, 20, 18));
                    LinearLayout t = U.col(StaffPages.this);
                    t.setPadding(dp(12), 0, dp(8), 0);
                    t.addView(one(b15("Advance (at booking)")));
                    t.addView(one(s12(StaffData.nice(StaffData.day(StaffData.str(b, "createdAt"))) + (StaffData.str(b, "bookedBy").length() > 0 ? " · " + StaffData.str(b, "bookedBy") : ""))));
                    r.addView(t, w(1));
                    r.addView(tx("+" + amt(adv), 15, Px.GREEN, Px.SEMI));
                    if (n++ > 0) col.addView(line());
                    col.addView(r);
                }
                if (n == 0) empty(col, "No payment entries");
                String notes = StaffData.str(b, "specialNotes");
                if (notes.length() > 0) {
                    LinearLayout nc = card();
                    nc.addView(sec("Note"));
                    TextView nt = tx(notes, 15, Px.INK, Px.REG);
                    nt.setPadding(0, dp(6), 0, 0);
                    nc.addView(nt);
                    col.addView(nc, m(0, 16, 0, 0));
                }
                if (cancel && b.optJSONObject("cancellationDetails") != null) {
                    JSONObject cd = b.optJSONObject("cancellationDetails");
                    LinearLayout cc = card();
                    cc.addView(sec("Cancellation"));
                    cc.addView(b15(StaffData.nice(StaffData.str(cd, "cancelDate")) + " · " + StaffData.str(cd, "policySlab")), m(0, 6, 0, 0));
                    cc.addView(s12("Refund " + amt(StaffData.num(cd, "refundAmount")) + " · Charge " + amt(StaffData.num(cd, "cancellationCharge"))));
                    col.addView(cc, m(0, 16, 0, 0));
                }
                TextView by = s12("Booked by " + StaffData.str(b, "bookedBy") + " · " + StaffData.nice(StaffData.day(StaffData.str(b, "createdAt"))));
                by.setGravity(Gravity.CENTER);
                col.addView(by, m(0, 16, 0, 0));
                if (!cancel && due > 0) {
                    TextView rec = button("Receive payment", "rupee", 0);
                    rec.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { payAmount = String.valueOf(Math.round(due)); payMode = "UPI"; payWallet = null; payNote = ""; go(payForm(b)); } });
                    bottomButton(rec);
                }
            }
        };
    }

    View dashLine() { return new Dash(this, 0xFF3A362E); }
    View dashLineLight() { return new Dash(this, 0xFFE2DFD8); }

    static class Dash extends View {
        final android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        Dash(android.content.Context c, int color) {
            super(c);
            p.setColor(color);
            p.setStrokeWidth(U.dp(c, 2));
            p.setPathEffect(new android.graphics.DashPathEffect(new float[]{U.dp(c, 5), U.dp(c, 5)}, 0));
        }
        @Override protected void onDraw(android.graphics.Canvas c) { c.drawLine(0, getHeight() / 2f, getWidth(), getHeight() / 2f, p); }
    }

    static String reminder(JSONObject b, double due, String lang) {
        return StaffLang.reminder(lang, cap(StaffData.str(b, "customerName")), shortDest(StaffData.str(b, "destination")),
                StaffData.nice(StaffData.str(b, "tourDate")), StaffData.str(b, "bookingNumber"), StaffData.money(due));
    }

    static String summary(JSONObject b, String lang) {
        double total = StaffData.num(b, "totalAmount"), due = StaffData.due(b);
        return StaffLang.summary(lang, StaffData.str(b, "bookingNumber"), cap(StaffData.str(b, "customerName")),
                shortDest(StaffData.str(b, "destination")), StaffData.nice(StaffData.str(b, "tourDate")), pax(b),
                StaffData.money(total), StaffData.money(Math.max(0, total - due)), due > 0 ? StaffData.money(due) : null);
    }

    // ---------------- receive payment (dark keypad screen) ----------------

    String payAmount = "", payMode = "UPI", payWallet, payNote = "";

    List<String> tourWallets() {
        List<String> ws = new ArrayList<String>();
        for (JSONObject w : StaffData.get("wallets")) {
            String n = StaffData.str(w, "name");
            if ("tourism".equals(StaffData.str(w, "scope")) || n.toLowerCase(Locale.US).contains("(tour)")) ws.add(n);
        }
        if (ws.isEmpty()) ws.add("Rizwan (Tour)");
        return ws;
    }

    Runnable payForm(final JSONObject b) {
        return new Runnable() {
            public void run() {
                darkTop = true;
                final double due = StaffData.due(b);
                if (payWallet == null) {
                    List<String> ws = tourWallets();
                    payWallet = ws.get(0);
                    for (String n : ws) if (n.toLowerCase(Locale.US).contains(who().toLowerCase(Locale.US).split(" ")[0])) payWallet = n;
                }
                LinearLayout col = U.col(StaffPages.this);
                col.setBackgroundColor(Px.DARK);
                col.setPadding(dp(16), statusH + dp(8), dp(16), dp(20));
                content.addView(col, fill());
                LinearLayout top = U.row(StaffPages.this);
                FrameLayout x = glassBtn("x", new View.OnClickListener() { public void onClick(View v) { onBackPressed(); } });
                ((LinearLayout.LayoutParams) x.getLayoutParams()).leftMargin = 0;
                top.addView(x);
                LinearLayout tt = U.col(StaffPages.this);
                tt.setGravity(Gravity.CENTER_HORIZONTAL);
                tt.addView(tx("Receive payment", 15, Color.WHITE, Px.SEMI));
                tt.addView(one(tx(cap(StaffData.str(b, "customerName")), 12, 0xFF8D8A83, Px.REG)));
                top.addView(tt, w(1));
                top.addView(new View(StaffPages.this), new LinearLayout.LayoutParams(dp(40), 1));
                col.addView(top);

                double a = parse(payAmount);
                TextView big = tx("₹" + (payAmount.length() == 0 ? "0" : StaffData.money(a).replace("₹", "")), 56, Color.WHITE, Px.DISPLAY);
                big.setLetterSpacing(-0.04f);
                big.setGravity(Gravity.CENTER);
                big.setSingleLine(true);
                col.addView(big, m(0, 16, 0, 0));
                TextView info = tx(a > due + 0.5 ? "Due " + StaffData.money(due) + " is less than this" : "Due " + StaffData.money(due) + " · after this " + StaffData.money(Math.max(0, due - a)), 12, a > due + 0.5 ? 0xFFFF8A75 : 0xFF8D8A83, Px.REG);
                info.setGravity(Gravity.CENTER);
                col.addView(info);
                LinearLayout quick = U.row(StaffPages.this);
                quick.setGravity(Gravity.CENTER);
                quick.setPadding(0, dp(12), 0, 0);
                String[] modes = {"UPI", "Cash", "Online"};
                String[] modeLabel = {"UPI", "Cash", "Bank"};
                for (int i = 0; i < modes.length; i++) {
                    final String md = modes[i];
                    boolean on = md.equals(payMode);
                    TextView c = tx(modeLabel[i], 13, on ? Px.INK : 0xFFBDB8AE, Px.SEMI);
                    c.setGravity(Gravity.CENTER);
                    c.setPadding(dp(16), 0, dp(16), 0);
                    c.setBackground(on ? Px.round(Color.WHITE, dp(18)) : Px.stroke(0xFF24211B, dp(18), dp(1), Px.DARK3));
                    c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { payMode = md; redraw(); } });
                    LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, dp(36));
                    lp.setMargins(dp(4), 0, dp(4), 0);
                    quick.addView(c, lp);
                }
                col.addView(quick);

                LinearLayout box = U.col(StaffPages.this);
                box.setBackground(Px.stroke(Px.DARK2, dp(18), dp(1), Px.DARK3));
                box.addView(darkRow("wallet", "Wallet", payWallet, new View.OnClickListener() {
                    public void onClick(View v) { choose("Which wallet?", tourWallets().toArray(new String[0]), new Pick() { public void pick(String v) { payWallet = v; redraw(); } }); }
                }));
                box.addView(darkRow("user", "Received by", who(), null));
                box.addView(darkRow("pencil", "Note", payNote.length() > 0 ? payNote : "UTR / note (optional)", new View.OnClickListener() {
                    public void onClick(View v) { ask("Note", "e.g. UTR no.", payNote, InputType.TYPE_CLASS_TEXT, new Pick() { public void pick(String v) { payNote = v; redraw(); } }); }
                }));
                col.addView(box, m(0, 16, 0, 8));

                String[] keys = {"1", "2", "3", "4", "5", "6", "7", "8", "9", "F", "0", "<"};
                LinearLayout pad = U.col(StaffPages.this);
                for (int r = 0; r < 4; r++) {
                    LinearLayout row = U.row(StaffPages.this);
                    for (int c = 0; c < 3; c++) {
                        final String k = keys[r * 3 + c];
                        View kv;
                        if (k.equals("<")) {
                            FrameLayout fk = new FrameLayout(StaffPages.this);
                            fk.addView(Px.icon(StaffPages.this, "left", Color.WHITE, 24), new FrameLayout.LayoutParams(dp(24), dp(24), Gravity.CENTER));
                            kv = fk;
                        } else {
                            TextView t = tx(k.equals("F") ? "Full" : k, k.equals("F") ? 15 : 24, k.equals("F") ? Px.OR_L : Color.WHITE, Px.MED);
                            t.setGravity(Gravity.CENTER);
                            kv = t;
                        }
                        kv.setBackground(U.ripple(new GradientDrawable(), 0x22FFFFFF));
                        kv.setOnClickListener(new View.OnClickListener() {
                            public void onClick(View v) {
                                if (k.equals("<")) { if (payAmount.length() > 0) payAmount = payAmount.substring(0, payAmount.length() - 1); }
                                else if (k.equals("F")) payAmount = String.valueOf(Math.round(due));
                                else if (payAmount.length() < 8) payAmount = (payAmount.equals("0") ? "" : payAmount) + k;
                                redraw();
                            }
                        });
                        row.addView(kv, new LinearLayout.LayoutParams(0, -1, 1));
                    }
                    pad.addView(row, new LinearLayout.LayoutParams(-1, 0, 1));
                }
                col.addView(pad, new LinearLayout.LayoutParams(-1, 0, 1));
                TextView save = button("Save " + (a > 0 ? StaffData.money(a) : ""), "check", 0);
                col.addView(save, m(0, 8, 0, 0));
                save.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        final double amt = parse(payAmount);
                        if (amt <= 0) { toast("Enter amount"); return; }
                        if (amt > due + 0.5) { toast("Amount is more than due " + StaffData.money(due)); return; }
                        new android.app.AlertDialog.Builder(getActivity())
                                .setTitle(StaffData.money(amt) + " receive?")
                                .setMessage(StaffData.str(b, "customerName") + "\n" + payMode + " · " + payWallet + "\n\nBooking, wallet and ledger will all be updated.")
                                .setPositiveButton("Yes, save", new android.content.DialogInterface.OnClickListener() {
                                    public void onClick(android.content.DialogInterface d, int w) {
                                        final String wal = payWallet, md = payMode, nt = payNote;
                                        save("Saving payment...", new String[]{"tourBookings", "wallets"}, new Work() {
                                            public void run() throws Exception { StaffWrite.receivePayment(StaffData.str(b, "_id"), amt, wal, md, nt, who()); }
                                        }, new Runnable() { public void run() { backFresh(); } });
                                    }
                                }).setNegativeButton("No", null).show();
                    }
                });
            }
        };
    }

    static double parse(String s) { try { return Double.parseDouble(s.trim()); } catch (Exception e) { return 0; } }

    View darkRow(String icon, String label, String value, View.OnClickListener l) {
        LinearLayout r = U.row(this);
        r.setPadding(dp(16), dp(12), dp(16), dp(12));
        r.addView(Px.icon(this, icon, 0xFF8D8A83, 16));
        TextView t = tx(label, 15, 0xFFBDB8AE, Px.REG);
        t.setPadding(dp(12), 0, 0, 0);
        r.addView(t, w(1));
        TextView v = one(tx(value, 15, Color.WHITE, Px.MED));
        v.setMaxWidth(dp(190));
        r.addView(v);
        if (l != null) {
            r.addView(Px.icon(this, "right", 0xFF8D8A83, 16));
            r.setBackground(U.ripple(new GradientDrawable(), 0x22FFFFFF));
            r.setOnClickListener(l);
        }
        return r;
    }
}
