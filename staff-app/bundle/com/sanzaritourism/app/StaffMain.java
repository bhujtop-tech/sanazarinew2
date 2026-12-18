package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;

import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.InputType;
import android.text.TextUtils;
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
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Sanzari Staff & Office app. Separate from the customer app; only for the team.
 * Tabs: Home, Tours, Money, Leads, Admin. Sanzari Accounts data is shown READ ONLY, nothing is ever
 * deleted. Admin opens the customer app + website admin (AdminScreen, which also never deletes).
 *
 * Design rules (mobile-app-ui-design skill): 8 point grid, neutral base + dark text + green/orange
 * accents, few font sizes, values bigger than labels, actions in the thumb zone.
 */
public class StaffMain extends Screen {
    // colours: 60% neutral, 30% ink, 10% brand
    static final int G = 0xFF0B7A3E, G_DARK = 0xFF085C2F, G_SOFT = 0x0F0B7A3E;
    static final int O = 0xFFEF7B10, O_SOFT = 0x14EF7B10;
    static final int RED = 0xFFC8372D, RED_SOFT = 0x14C8372D;
    static final int INK = 0xFF14201A, INK2 = 0x9E14201A, INK3 = 0x6614201A, LINE = 0x1414201A;
    static final int BG = 0xFFF4F6F4;
    static final Typeface BOLD = Typeface.create("sans-serif", Typeface.BOLD);
    static final Typeface MED = Typeface.create("sans-serif-medium", Typeface.NORMAL);
    static final Typeface REG = Typeface.create("sans-serif", Typeface.NORMAL);

    static final String[] TABS = {"Home", "Tours", "Money", "Leads", "Admin"};

    SharedPreferences prefs;
    final Handler ui = new Handler(Looper.getMainLooper());
    LinearLayout frame, nav;
    FrameLayout content;
    int tab = 0;
    final List<Runnable> stack = new ArrayList<Runnable>();
    Runnable page;
    boolean loading;

    // tab state
    String toursFilter = "Upcoming", toursQuery = "", leadsFilter = "Inquiries", moneyScope = "tourism", batchFilter = "All";

    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        getActivity().setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(BG));
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(Color.WHITE);
        prefs = getSharedPreferences("sanzari_staff", MODE_PRIVATE);
        try { Fonts.init(this); } catch (Throwable ignored) {}

        frame = U.col(this);
        frame.setBackgroundColor(BG);
        content = new FrameLayout(this);
        frame.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));
        nav = U.row(this);
        nav.setBackgroundColor(Color.WHITE);
        nav.setElevation(dp(8));
        frame.addView(nav, new LinearLayout.LayoutParams(-1, dp(64)));
        setContentView(frame);

        if (!loggedIn()) { show(login()); return; }
        StaffData.loadCache(this);
        openTab(0);
        refresh(false);
        checkBundle(null, null);
    }

    boolean loggedIn() { return prefs.getString("name", "").length() > 0; }

    String who() { return prefs.getString("name", ""); }

    // ---------------- navigation ----------------

    void show(Runnable p) {
        page = p;
        content.removeAllViews();
        hideKeyboard();
        p.run();
        boolean top = stack.isEmpty() && loggedIn();
        nav.setVisibility(top ? View.VISIBLE : View.GONE);
        if (top) buildNav();
    }

    void go(Runnable p) { if (page != null) stack.add(page); show(p); }

    void openTab(int i) {
        tab = i;
        stack.clear();
        show(tabPage(i));
    }

    Runnable tabPage(int i) {
        switch (i) {
            case 1: return tours();
            case 2: return money();
            case 3: return leads();
            case 4: return admin();
            default: return home();
        }
    }

    @Override
    public void onBackPressed() {
        if (!stack.isEmpty()) { show(stack.remove(stack.size() - 1)); return; }
        if (loggedIn() && tab != 0) { openTab(0); return; }
        super.onBackPressed();
    }

    @Override
    public void onResume() {
        // coming back from the admin panel or after a while: freshen the data quietly
        if (loggedIn() && System.currentTimeMillis() - StaffData.loadedAt > 5 * 60000L) refresh(false);
    }

    void buildNav() {
        nav.removeAllViews();
        int[] icons = {R.drawable.st_home, R.drawable.st_tours, R.drawable.st_wallet, R.drawable.st_leads, R.drawable.st_admin};
        for (int i = 0; i < TABS.length; i++) {
            final int idx = i;
            LinearLayout b = U.col(this);
            b.setGravity(Gravity.CENTER);
            boolean on = i == tab;
            int c = on ? G : INK3;
            ImageView ic = U.icon(this, icons[i], c, 22);
            b.addView(ic);
            TextView t = t(TABS[i], 11, c, on ? BOLD : MED);
            t.setPadding(0, dp(2), 0, 0);
            t.setGravity(Gravity.CENTER);
            b.addView(t, new LinearLayout.LayoutParams(-1, -2));
            ((LinearLayout.LayoutParams) ic.getLayoutParams()).gravity = Gravity.CENTER_HORIZONTAL;
            b.setBackground(U.ripple(new GradientDrawable(), 0x140B7A3E));
            b.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { if (idx == tab && stack.isEmpty()) return; openTab(idx); }
            });
            nav.addView(b, new LinearLayout.LayoutParams(0, -1, 1));
        }
    }

    /** Re-draw the current page (after new data arrives). */
    void redraw() { if (page != null) show(page); }

    void refresh(final boolean showToast) {
        if (loading) return;
        loading = true;
        new Thread(new Runnable() {
            public void run() {
                String err = null;
                try { StaffData.refresh(StaffMain.this); } catch (Throwable t) { err = String.valueOf(t.getMessage()); }
                final String e = err;
                ui.post(new Runnable() {
                    public void run() {
                        loading = false;
                        if (isFinishing()) return;
                        if (e != null) { if (showToast) toast("Network nahi mila. Purana data dikh raha hai."); }
                        else if (showToast) toast("Updated");
                        redraw();
                    }
                });
            }
        }).start();
    }

    // ---------------- small views ----------------

    TextView t(String s, float sp, int color, Typeface tf) {
        TextView v = new TextView(this);
        v.setText(s);
        v.setTextSize(sp);
        v.setTextColor(color);
        v.setTypeface(tf);
        v.setLineSpacing(0, 1.1f);
        return v;
    }

    TextView t1(String s) { return t(s, 14, INK, BOLD); }
    TextView t2(String s) { return t(s, 12, INK2, REG); }

    LinearLayout card() {
        LinearLayout l = U.col(this);
        l.setBackground(U.round(Color.WHITE, dp(20)));
        l.setElevation(dp(1.5f));
        l.setPadding(dp(16), dp(16), dp(16), dp(16));
        return l;
    }

    LinearLayout.LayoutParams m(int l, int t, int r, int b) { return U.lpm(this, -1, -2, l, t, r, b); }

    /** Scrollable page; returns the column to fill. Pull down to refresh on tab pages. */
    LinearLayout scrollPage(boolean pull) {
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        sv.setClipToPadding(false);
        LinearLayout col = U.col(this);
        col.setPadding(dp(16), 0, dp(16), dp(32));
        sv.addView(col);
        if (pull) {
            PullRefresh pr = new PullRefresh(this, sv, new PullRefresh.Listener() {
                public void onRefresh(final Runnable done) {
                    new Thread(new Runnable() {
                        public void run() {
                            try { StaffData.refresh(StaffMain.this); } catch (Throwable ignored) {}
                            ui.post(new Runnable() { public void run() { done.run(); if (!isFinishing()) redraw(); } });
                        }
                    }).start();
                }
            });
            content.addView(pr, new FrameLayout.LayoutParams(-1, -1));
        } else {
            content.addView(sv, new FrameLayout.LayoutParams(-1, -1));
        }
        return col;
    }

    /** Page title row for tab pages. */
    LinearLayout topBar(LinearLayout col, String kicker, String title) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(16), 0, dp(16));
        LinearLayout tx = U.col(this);
        if (kicker != null) tx.addView(t2(kicker));
        tx.addView(t(title, 20, INK, BOLD));
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        col.addView(r);
        return r;
    }

    /** Back + title for detail pages. */
    void backBar(LinearLayout col, String title, String sub) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(16));
        View b = iconButton(R.drawable.ic_back, new View.OnClickListener() { public void onClick(View v) { onBackPressed(); } });
        r.addView(b);
        LinearLayout tx = U.col(this);
        tx.setPadding(dp(12), 0, 0, 0);
        TextView h = t(title, 18, INK, BOLD);
        h.setSingleLine(true);
        h.setEllipsize(TextUtils.TruncateAt.END);
        tx.addView(h);
        if (sub != null && sub.length() > 0) tx.addView(t2(sub));
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        col.addView(r);
    }

    View iconButton(int icon, View.OnClickListener l) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.ripple(U.roundStroke(Color.WHITE, dp(12), dp(1), LINE), 0x140B7A3E));
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(20), dp(20));
        p.gravity = Gravity.CENTER;
        f.addView(U.icon(this, icon, INK, 20), p);
        f.setOnClickListener(l);
        f.setLayoutParams(new LinearLayout.LayoutParams(dp(40), dp(40)));
        return f;
    }

    TextView pill(String s, int fg, int bg) {
        TextView p = t(s, 11, fg, BOLD);
        p.setBackground(U.round(bg, dp(8)));
        p.setPadding(dp(8), dp(4), dp(8), dp(4));
        return p;
    }

    /** Horizontal choice chips. */
    View chips(String[] labels, String current, final Pick pick) {
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        LinearLayout r = U.row(this);
        for (final String l : labels) {
            String name = l.contains("|") ? l.substring(0, l.indexOf('|')) : l;
            String shown = l.contains("|") ? l.substring(l.indexOf('|') + 1) : l;
            boolean on = name.equals(current);
            TextView c = t(shown, 12, on ? Color.WHITE : INK, BOLD);
            c.setPadding(dp(12), dp(8), dp(12), dp(8));
            c.setBackground(U.ripple(on ? U.round(INK, dp(12)) : U.roundStroke(Color.WHITE, dp(12), dp(1), LINE), 0x220B7A3E));
            final String nm = name;
            c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pick.pick(nm); } });
            r.addView(c, U.lpm(this, -2, -2, 0, 0, 8, 0));
        }
        hs.addView(r);
        hs.setLayoutParams(m(0, 0, 0, 12));
        return hs;
    }
    interface Pick { void pick(String v); }

    /** Two equal stat tiles. */
    LinearLayout statRow(String v1, String l1, int c1, String v2, String l2, int c2) {
        LinearLayout r = U.row(this);
        r.addView(stat(v1, l1, c1), new LinearLayout.LayoutParams(0, -2, 1));
        View gap = new View(this);
        r.addView(gap, new LinearLayout.LayoutParams(dp(12), 1));
        r.addView(stat(v2, l2, c2), new LinearLayout.LayoutParams(0, -2, 1));
        r.setLayoutParams(m(0, 0, 0, 12));
        r.setGravity(Gravity.TOP);
        return r;
    }

    LinearLayout stat(String v, String l, int color) {
        LinearLayout s = U.col(this);
        s.setBackground(U.round(Color.WHITE, dp(16)));
        s.setElevation(dp(1));
        s.setPadding(dp(16), dp(12), dp(16), dp(12));
        s.addView(t(v, 20, color, BOLD));
        TextView lt = t2(l);
        lt.setPadding(0, dp(2), 0, 0);
        s.addView(lt);
        return s;
    }

    View bar(double frac, int color) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.round(0xFFEEF1EF, dp(3)));
        View in = new View(this);
        in.setBackground(U.round(color, dp(3)));
        f.addView(in, new FrameLayout.LayoutParams(-1, -1));
        final double fr = Math.max(0, Math.min(1, frac));
        in.setPivotX(0);
        in.setScaleX((float) fr);
        f.setLayoutParams(m(0, 8, 0, 0));
        f.getLayoutParams().height = dp(6);
        return f;
    }

    TextView avatar(String name, int fg, int bg) {
        String[] p = name.trim().split("\\s+");
        String in = "";
        for (int i = 0; i < p.length && in.length() < 2; i++) if (p[i].length() > 0) in += Character.toUpperCase(p[i].charAt(0));
        if (in.length() == 0) in = "?";
        TextView a = t(in, 14, fg, BOLD);
        a.setGravity(Gravity.CENTER);
        a.setBackground(U.round(bg, dp(20)));
        a.setLayoutParams(new LinearLayout.LayoutParams(dp(40), dp(40)));
        return a;
    }

    View sectionHead(LinearLayout col, String title, String link, View.OnClickListener l) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(16), 0, dp(8));
        r.addView(t(title, 16, INK, BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        if (link != null) {
            TextView a = t(link, 12, G, BOLD);
            a.setPadding(dp(8), dp(4), 0, dp(4));
            a.setOnClickListener(l);
            r.addView(a);
        }
        col.addView(r);
        return r;
    }

    void empty(LinearLayout col, String s) {
        TextView e = t2(s);
        e.setGravity(Gravity.CENTER);
        e.setPadding(dp(16), dp(32), dp(16), dp(32));
        col.addView(e);
    }

    void hideKeyboard() {
        View f = getCurrentFocus();
        if (f != null) ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(f.getWindowToken(), 0);
    }

    void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }

    boolean showMoney() { return prefs.getBoolean("show_money", false); }

    String amt(double v) { return showMoney() ? StaffData.money(v) : "₹ ••••"; }

    EditText field(LinearLayout parent, String hint, int type) {
        EditText e = new EditText(this);
        e.setHint(hint);
        e.setInputType(type);
        e.setTypeface(REG);
        e.setTextSize(14);
        e.setTextColor(INK);
        e.setHintTextColor(INK3);
        e.setSingleLine(true);
        e.setBackground(U.roundStroke(Color.WHITE, dp(14), dp(1), LINE));
        e.setPadding(dp(16), dp(16), dp(16), dp(16));
        parent.addView(e, m(0, 0, 0, 12));
        return e;
    }

    TextView primary(String s) {
        TextView b = t(s, 14, Color.WHITE, BOLD);
        b.setGravity(Gravity.CENTER);
        b.setBackground(U.ripple(U.round(G, dp(16)), 0x33FFFFFF));
        b.setElevation(dp(4));
        b.setPadding(dp(16), dp(16), dp(16), dp(16));
        return b;
    }

    TextView soft(String s, int fg, int bg) {
        TextView b = t(s, 13, fg, BOLD);
        b.setGravity(Gravity.CENTER);
        b.setBackground(U.ripple(U.round(bg, dp(14)), 0x22000000));
        b.setPadding(dp(12), dp(12), dp(12), dp(12));
        return b;
    }

    LinearLayout twoButtons(TextView a, TextView b) {
        LinearLayout r = U.row(this);
        r.addView(a, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(new View(this), new LinearLayout.LayoutParams(dp(12), 1));
        r.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
        r.setLayoutParams(m(0, 4, 0, 12));
        return r;
    }

    // ---------------- 1. login ----------------

    Runnable login() {
        return new Runnable() {
            public void run() {
                LinearLayout col = scrollPage(false);
                col.setPadding(dp(24), 0, dp(24), dp(32));
                col.setGravity(Gravity.CENTER_HORIZONTAL);
                ImageView logo = new ImageView(StaffMain.this);
                try { logo.setImageResource(R.drawable.splash_logo); } catch (Throwable ignored) {}
                logo.setAdjustViewBounds(true);
                col.addView(logo, U.lpm(StaffMain.this, dp(180), dp(80), 0, 72, 0, 16));
                TextView h = t("Staff & Office", 24, INK, BOLD);
                h.setGravity(Gravity.CENTER);
                col.addView(h, m(0, 0, 0, 4));
                TextView s = t2("Sanzari Tourism team app");
                s.setGravity(Gravity.CENTER);
                col.addView(s, m(0, 0, 0, 48));
                final EditText name = field(col, "Aapka naam (jaise Rizwan)", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
                final EditText pass = field(col, "Office password", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
                TextView go = primary("Login");
                col.addView(go, m(0, 8, 0, 24));
                go.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        String n = name.getText().toString().trim();
                        if (n.length() < 2) { name.setError("Naam likho"); return; }
                        if (!AdminScreen.PASS_SHA256.equals(AdminScreen.sha256(pass.getText().toString()))) { pass.setError("Galat password"); return; }
                        prefs.edit().putString("name", n).apply();
                        // the customer app + website admin opens without asking again
                        Live.prefs(StaffMain.this).edit().putLong("admin_until", System.currentTimeMillis() + 3650L * 86400000L).apply();
                        hideKeyboard();
                        StaffData.loadCache(StaffMain.this);
                        openTab(0);
                        refresh(false);
                    }
                });
                LinearLayout note = U.row(StaffMain.this);
                note.setGravity(Gravity.CENTER);
                note.addView(U.icon(StaffMain.this, R.drawable.st_lock, INK2, 14));
                TextView nt = t2("  Website admin wala hi password. Kuch bhi delete nahi hota.");
                note.addView(nt);
                col.addView(note);
            }
        };
    }

    // ---------------- 2. home ----------------

    Runnable home() {
        return new Runnable() {
            public void run() {
                LinearLayout col = scrollPage(true);
                String today = StaffData.today(), mon = StaffData.month();
                String kicker = new java.text.SimpleDateFormat("EEEE, d MMM", Locale.US).format(new java.util.Date());
                LinearLayout top = topBar(col, kicker, who());
                top.addView(iconButton(R.drawable.st_search, new View.OnClickListener() {
                    public void onClick(View v) { tab = 1; stack.clear(); show(tours()); focusSearch = true; redraw(); }
                }));
                TextView av = avatar(who(), Color.WHITE, G);
                ((LinearLayout.LayoutParams) av.getLayoutParams()).leftMargin = dp(8);
                top.addView(av);

                if (StaffData.loadedAt == 0) {
                    empty(col, loading ? "Sanzari Accounts se data aa raha hai..." : "Data nahi aaya. Neeche kheench ke refresh karo.");
                    return;
                }

                // month numbers
                double collected = 0, dues = 0;
                int bookings = 0, leadsNew = 0, follow = 0, missed = 0;
                for (JSONObject b : StaffData.get("tourBookings")) {
                    if (StaffData.day(StaffData.str(b, "createdAt")).startsWith(mon) && !StaffData.cancelled(b)) bookings++;
                    if (StaffData.str(b, "tourDate").compareTo(today) >= 0 || StaffData.due(b) > 0) dues += StaffData.due(b);
                    JSONArray h = b.optJSONArray("paymentHistory");
                    for (int i = 0; h != null && i < h.length(); i++) {
                        JSONObject p = h.optJSONObject(i);
                        if (StaffData.day(StaffData.str(p, "date")).startsWith(mon)) collected += StaffData.num(p, "amount");
                    }
                }
                for (JSONObject q : StaffData.get("tourInquiries")) {
                    if (StaffData.day(StaffData.str(q, "createdAt")).startsWith(mon)) leadsNew++;
                    if (openLead(q) && StaffData.str(q, "followUpDate").length() >= 10 && StaffData.str(q, "followUpDate").compareTo(today) <= 0) follow++;
                }
                for (JSONObject c : StaffData.get("missed_calls")) if ("PENDING".equalsIgnoreCase(StaffData.str(c, "status"))) missed++;

                // hero
                LinearLayout hero = U.col(StaffMain.this);
                GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{G, G_DARK});
                g.setCornerRadius(dp(24));
                hero.setBackground(g);
                hero.setElevation(dp(6));
                hero.setPadding(dp(20), dp(20), dp(20), dp(20));
                LinearLayout hr = U.row(StaffMain.this);
                hr.addView(t("Collected in " + StaffData.monthName(mon), 12, 0xCCFFFFFF, MED), new LinearLayout.LayoutParams(0, -2, 1));
                ImageView eye = U.icon(StaffMain.this, showMoney() ? R.drawable.st_eye : R.drawable.st_eye_off, 0xCCFFFFFF, 20);
                eye.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) { prefs.edit().putBoolean("show_money", !showMoney()).apply(); redraw(); }
                });
                hr.addView(eye);
                hero.addView(hr);
                hero.addView(t(amt(collected), 28, Color.WHITE, BOLD), m(0, 4, 0, 12));
                LinearLayout hs = U.row(StaffMain.this);
                hs.setGravity(Gravity.TOP);
                hs.addView(heroStat(amt(dues), "Pending dues"), new LinearLayout.LayoutParams(0, -2, 1.3f));
                hs.addView(heroStat(String.valueOf(bookings), "Bookings"), new LinearLayout.LayoutParams(0, -2, 1));
                hs.addView(heroStat(String.valueOf(leadsNew), "New leads"), new LinearLayout.LayoutParams(0, -2, 1));
                hero.addView(hs);
                col.addView(hero, m(0, 0, 0, 12));

                LinearLayout sr = statRow(String.valueOf(follow), "Follow-ups today", O, String.valueOf(missed), "Missed calls pending", RED);
                col.addView(sr);
                sr.getChildAt(0).setOnClickListener(new View.OnClickListener() { public void onClick(View v) { leadsFilter = "Follow-ups"; tab = 3; stack.clear(); show(leads()); } });
                sr.getChildAt(2).setOnClickListener(new View.OnClickListener() { public void onClick(View v) { leadsFilter = "Missed calls"; tab = 3; stack.clear(); show(leads()); } });

                sectionHead(col, "Next departures", "All tours", new View.OnClickListener() { public void onClick(View v) { openTab(1); } });
                List<JSONObject> up = upcomingBatches();
                if (up.isEmpty()) empty(col, "Koi upcoming group nahi");
                for (int i = 0; i < up.size() && i < 4; i++) col.addView(batchCard(up.get(i)), m(0, 0, 0, 12));

                // latest payments
                List<StaffData.Entry> es = StaffData.entries();
                sectionHead(col, "Latest payments", "Money", new View.OnClickListener() { public void onClick(View v) { openTab(2); } });
                LinearLayout c = card();
                c.setPadding(dp(16), dp(4), dp(16), dp(4));
                int n = 0;
                for (StaffData.Entry e : es) {
                    if (e.amount <= 0) continue;
                    if (n > 0) c.addView(line());
                    c.addView(entryRow(e));
                    if (++n >= 4) break;
                }
                if (n == 0) empty(c, "Abhi koi payment nahi");
                col.addView(c, m(0, 0, 0, 12));

                TextView upd = t2(updatedText());
                upd.setGravity(Gravity.CENTER);
                col.addView(upd, m(0, 8, 0, 0));
            }
        };
    }

    boolean focusSearch;

    String updatedText() {
        if (loading) return "Updating...";
        if (StaffData.loadedAt == 0) return "";
        long min = (System.currentTimeMillis() - StaffData.loadedAt) / 60000;
        return "Sanzari Accounts se · " + (min < 1 ? "abhi update hua" : min + " min pehle") + " · neeche kheench ke refresh";
    }

    LinearLayout heroStat(String v, String l) {
        LinearLayout s = U.col(this);
        s.addView(t(v, 16, Color.WHITE, BOLD));
        s.addView(t(l, 12, 0xCCFFFFFF, REG));
        return s;
    }

    View line() {
        View v = new View(this);
        v.setBackgroundColor(LINE);
        v.setLayoutParams(new LinearLayout.LayoutParams(-1, 1));
        return v;
    }

    static boolean openLead(JSONObject q) {
        String s = StaffData.str(q, "status").toLowerCase(Locale.US);
        return !(s.contains("lost") || s.contains("convert") || s.contains("book") || s.contains("closed"));
    }

    List<JSONObject> upcomingBatches() {
        List<JSONObject> out = new ArrayList<JSONObject>();
        String today = StaffData.today();
        for (JSONObject b : StaffData.get("tourBatches"))
            if (StaffData.str(b, "returnDate").compareTo(today) >= 0 || StaffData.str(b, "departureDate").compareTo(today) >= 0) out.add(b);
        StaffData.sortBy(out, "departureDate", false);
        return out;
    }

    // ---------------- tours ----------------

    View batchCard(final JSONObject b) {
        LinearLayout c = card();
        LinearLayout r = U.row(this);
        String dep = StaffData.str(b, "departureDate");
        String[] dm = StaffData.dayMonth(dep);
        boolean past = StaffData.str(b, "returnDate").compareTo(StaffData.today()) < 0 && dep.compareTo(StaffData.today()) < 0;
        LinearLayout date = U.col(this);
        date.setGravity(Gravity.CENTER);
        date.setBackground(U.round(past ? 0x0F14201A : O_SOFT, dp(12)));
        date.addView(t(dm[0], 18, past ? INK2 : O, BOLD));
        date.addView(t(dm[1], 11, past ? INK2 : O, BOLD));
        r.addView(date, new LinearLayout.LayoutParams(dp(48), dp(56)));
        LinearLayout tx = U.col(this);
        tx.setPadding(dp(12), 0, 0, 0);
        String dest = StaffData.str(b, "destination");
        tx.addView(t1(dest.length() > 0 ? shortDest(dest) + " Group Tour" : StaffData.str(b, "title")));
        long seats = Math.round(StaffData.num(b, "bookedSeats")), total = Math.round(StaffData.num(b, "totalSeats"));
        List<JSONObject> bk = StaffData.bookingsOf(StaffData.str(b, "_id"));
        double due = 0;
        for (JSONObject x : bk) due += StaffData.due(x);
        tx.addView(t2(seats + " of " + total + " seats · " + bk.size() + " bookings" + (due > 0 ? " · " + amt(due) + " due" : "")));
        tx.addView(bar(total > 0 ? seats / (double) total : 0, seats >= total ? O : G));
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(U.icon(this, R.drawable.st_chevron, INK3, 20));
        c.addView(r);
        c.setBackground(U.ripple(U.round(Color.WHITE, dp(20)), 0x140B7A3E));
        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { batchFilter = "All"; go(batch(StaffData.str(b, "_id"))); } });
        return c;
    }

    static String shortDest(String d) {
        int i = d.indexOf('(');
        return (i > 0 ? d.substring(0, i) : d).trim();
    }

    Runnable tours() {
        return new Runnable() {
            public void run() {
                LinearLayout col = scrollPage(true);
                topBar(col, null, "Tours");
                // search box
                LinearLayout sb = U.row(StaffMain.this);
                sb.setBackground(U.roundStroke(Color.WHITE, dp(14), dp(1), LINE));
                sb.setPadding(dp(16), 0, dp(8), 0);
                sb.addView(U.icon(StaffMain.this, R.drawable.st_search, INK2, 18));
                final EditText q = new EditText(StaffMain.this);
                q.setHint("Naam, mobile ya booking no.");
                q.setText(toursQuery);
                q.setSingleLine(true);
                q.setTextSize(14);
                q.setTextColor(INK);
                q.setHintTextColor(INK3);
                q.setBackground(null);
                q.setPadding(dp(8), dp(12), dp(8), dp(12));
                sb.addView(q, new LinearLayout.LayoutParams(0, -2, 1));
                col.addView(sb, m(0, 0, 0, 12));
                final LinearLayout list = U.col(StaffMain.this);
                col.addView(list);
                final Runnable fill = new Runnable() { public void run() { fillTours(list); } };
                q.addTextChangedListener(new TextWatcher() {
                    public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
                    public void onTextChanged(CharSequence s, int a, int b, int c) {}
                    public void afterTextChanged(Editable s) { toursQuery = s.toString().trim(); fill.run(); }
                });
                fill.run();
                if (focusSearch) {
                    focusSearch = false;
                    q.requestFocus();
                    ui.postDelayed(new Runnable() { public void run() {
                        ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).showSoftInput(q, 0);
                    } }, 200);
                }
            }
        };
    }

    void fillTours(final LinearLayout list) {
        list.removeAllViews();
        if (toursQuery.length() > 0) {
            String ql = toursQuery.toLowerCase(Locale.US), qd = toursQuery.replaceAll("[^0-9]", "");
            List<JSONObject> hits = new ArrayList<JSONObject>();
            for (JSONObject b : StaffData.get("tourBookings")) {
                String hay = (StaffData.str(b, "customerName") + " " + StaffData.str(b, "bookingNumber") + " " + StaffData.str(b, "city")).toLowerCase(Locale.US);
                boolean phone = qd.length() >= 4 && StaffData.phone10(StaffData.str(b, "customerPhone")).contains(qd);
                if (hay.contains(ql) || phone) hits.add(b);
            }
            StaffData.sortBy(hits, "tourDate", true);
            list.addView(t2(hits.size() + " bookings mile"), m(4, 0, 0, 8));
            if (hits.isEmpty()) { empty(list, "Kuch nahi mila"); return; }
            LinearLayout c = card();
            c.setPadding(dp(16), dp(4), dp(16), dp(4));
            for (int i = 0; i < hits.size() && i < 60; i++) {
                if (i > 0) c.addView(line());
                c.addView(bookingRow(hits.get(i), true));
            }
            list.addView(c);
            return;
        }
        list.addView(chips(new String[]{"Upcoming", "Past", "All"}, toursFilter, new Pick() {
            public void pick(String v) { toursFilter = v; fillTours(list); }
        }));
        List<JSONObject> all = new ArrayList<JSONObject>(StaffData.get("tourBatches"));
        String today = StaffData.today();
        List<JSONObject> shown = new ArrayList<JSONObject>();
        for (JSONObject b : all) {
            boolean up = StaffData.str(b, "returnDate").compareTo(today) >= 0 || StaffData.str(b, "departureDate").compareTo(today) >= 0;
            if ("All".equals(toursFilter) || ("Upcoming".equals(toursFilter) == up)) shown.add(b);
        }
        StaffData.sortBy(shown, "departureDate", !"Upcoming".equals(toursFilter));
        if (shown.isEmpty()) empty(list, StaffData.loadedAt == 0 ? "Data aa raha hai..." : "Koi group nahi");
        for (JSONObject b : shown) list.addView(batchCard(b), m(0, 0, 0, 12));
        // bookings without a group
        int loose = 0;
        for (JSONObject b : StaffData.get("tourBookings")) if (StaffData.batch(StaffData.str(b, "tourBatchId")) == null) loose++;
        if (loose > 0 && "All".equals(toursFilter)) {
            TextView o = soft("Bina group wali bookings (" + loose + ")", INK, Color.WHITE);
            o.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { batchFilter = "All"; go(batch("")); } });
            list.addView(o, m(0, 0, 0, 12));
        }
    }

    View bookingRow(final JSONObject b, boolean showTour) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(12));
        double due = StaffData.due(b);
        boolean cancel = StaffData.cancelled(b);
        int fg = cancel ? INK2 : due > 0 ? O : G, bg = cancel ? 0x0F14201A : due > 0 ? O_SOFT : G_SOFT;
        r.addView(avatar(StaffData.str(b, "customerName"), fg, bg));
        LinearLayout tx = U.col(this);
        tx.setPadding(dp(12), 0, dp(8), 0);
        TextView n = t1(StaffData.str(b, "customerName"));
        n.setSingleLine(true);
        n.setEllipsize(TextUtils.TruncateAt.END);
        tx.addView(n);
        String sub = Math.round(StaffData.num(b, "membersCount")) + " pax · " + classShort(StaffData.str(b, "travelClass"));
        if (showTour) sub += " · " + StaffData.nice(StaffData.str(b, "tourDate"));
        else sub += " · " + StaffData.str(b, "bookingNumber");
        TextView s = t2(sub);
        s.setSingleLine(true);
        s.setEllipsize(TextUtils.TruncateAt.END);
        tx.addView(s);
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout a = U.col(this);
        a.setGravity(Gravity.END);
        if (cancel) {
            a.addView(t("Cancelled", 14, INK2, BOLD));
        } else if (due > 0) {
            a.addView(t(amt(due), 14, O, BOLD));
            a.addView(t2("due"));
        } else {
            a.addView(t("Paid", 14, G, BOLD));
            a.addView(t2(amt(StaffData.num(b, "totalAmount"))));
        }
        r.addView(a);
        r.setBackground(U.ripple(new GradientDrawable(), 0x140B7A3E));
        r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(booking(b)); } });
        return r;
    }

    static String classShort(String c) {
        if (c == null || c.length() == 0) return "";
        if (c.contains("Sleeper")) return "Sleeper";
        if (c.contains("3AC") || c.equals("AC Train")) return "AC";
        return c.replace(" Train", "");
    }

    Runnable batch(final String id) {
        return new Runnable() {
            public void run() {
                final LinearLayout col = scrollPage(false);
                JSONObject b = StaffData.batch(id);
                List<JSONObject> bk;
                if (b == null) {
                    backBar(col, "Bina group", "Bookings jinka group set nahi");
                    bk = new ArrayList<JSONObject>();
                    for (JSONObject x : StaffData.get("tourBookings")) if (StaffData.batch(StaffData.str(x, "tourBatchId")) == null) bk.add(x);
                } else {
                    String dep = StaffData.str(b, "departureDate");
                    backBar(col, shortDest(StaffData.str(b, "destination")) + " · " + StaffData.nice(dep),
                            Math.round(StaffData.num(b, "durationDays")) + " days · back " + StaffData.nice(StaffData.str(b, "returnDate")) + " · " + StaffData.str(b, "travelMode"));
                    bk = StaffData.bookingsOf(id);
                }
                double due = 0, total = 0;
                int pax = 0, dueN = 0, paidN = 0, ticketN = 0;
                for (JSONObject x : bk) {
                    if (StaffData.cancelled(x)) continue;
                    due += StaffData.due(x);
                    total += StaffData.num(x, "totalAmount");
                    pax += StaffData.num(x, "membersCount");
                    if (StaffData.due(x) > 0) dueN++; else paidN++;
                    if (!"2_WAY".equals(StaffData.str(x, "ticketStatus"))) ticketN++;
                }
                if (b != null) {
                    long seats = Math.round(StaffData.num(b, "bookedSeats")), all = Math.round(StaffData.num(b, "totalSeats"));
                    LinearLayout sr = statRow(seats + " / " + all, "Seats booked · " + pax + " in list", INK, amt(due), "Still to collect", due > 0 ? O : G);
                    ((LinearLayout) sr.getChildAt(0)).addView(bar(all > 0 ? seats / (double) all : 0, seats >= all ? O : G));
                    col.addView(sr);
                }
                final List<JSONObject> list = bk;
                final int fDue = dueN, fPaid = paidN, fTick = ticketN;
                final LinearLayout holder = U.col(StaffMain.this);
                final Runnable[] fill = new Runnable[1];
                fill[0] = new Runnable() {
                    public void run() {
                        holder.removeAllViews();
                        holder.addView(chips(new String[]{"All|All " + list.size(), "Due|Due " + fDue, "Paid|Paid " + fPaid, "Tickets|Ticket pending " + fTick}, batchFilter, new Pick() {
                            public void pick(String v) { batchFilter = v; fill[0].run(); }
                        }));
                        LinearLayout c = card();
                        c.setPadding(dp(16), dp(4), dp(16), dp(4));
                        int n = 0;
                        for (JSONObject x : list) {
                            boolean ok = "All".equals(batchFilter)
                                    || ("Due".equals(batchFilter) && StaffData.due(x) > 0)
                                    || ("Paid".equals(batchFilter) && StaffData.due(x) == 0 && !StaffData.cancelled(x))
                                    || ("Tickets".equals(batchFilter) && !StaffData.cancelled(x) && !"2_WAY".equals(StaffData.str(x, "ticketStatus")));
                            if (!ok) continue;
                            if (n++ > 0) c.addView(line());
                            c.addView(bookingRow(x, false));
                        }
                        if (n == 0) empty(c, "Is list me koi nahi");
                        holder.addView(c, m(0, 0, 0, 12));
                    }
                };
                fill[0].run();
                col.addView(holder);
                if (b != null && total > 0) {
                    TextView tt = t2("Group total " + amt(total) + " · " + bk.size() + " bookings");
                    tt.setGravity(Gravity.CENTER);
                    col.addView(tt, m(0, 4, 0, 0));
                }
            }
        };
    }

    // ---------------- booking ----------------

    /** Newest copy of a document after a refresh (pages keep the id, not a stale copy). */
    static JSONObject fresh(String coll, JSONObject old) {
        String id = StaffData.str(old, "_id");
        for (JSONObject o : StaffData.get(coll)) if (id.equals(StaffData.str(o, "_id"))) return o;
        return old;
    }

    Runnable booking(final JSONObject b0) {
        return new Runnable() {
            public void run() {
                final JSONObject b = fresh("tourBookings", b0);
                LinearLayout col = scrollPage(false);
                final String phone = StaffData.str(b, "customerPhone");
                backBar(col, StaffData.str(b, "customerName"), StaffData.str(b, "bookingNumber") + (phone.length() > 0 ? " · " + phone : ""));
                double total = StaffData.num(b, "totalAmount"), due = StaffData.due(b), paid = Math.max(0, total - due);
                boolean cancel = StaffData.cancelled(b);

                LinearLayout c = card();
                LinearLayout r = U.row(StaffMain.this);
                r.setGravity(Gravity.TOP);
                LinearLayout l1 = U.col(StaffMain.this);
                l1.addView(t2("Total"));
                l1.addView(t(amt(total), 20, INK, BOLD));
                r.addView(l1, new LinearLayout.LayoutParams(0, -2, 1));
                LinearLayout l2 = U.col(StaffMain.this);
                l2.setGravity(Gravity.END);
                l2.addView(t2(cancel ? "Status" : "Due"));
                l2.addView(t(cancel ? "Cancelled" : due > 0 ? amt(due) : "Paid", 20, cancel ? RED : due > 0 ? O : G, BOLD));
                r.addView(l2);
                c.addView(r);
                c.addView(bar(total > 0 ? paid / total : 1, G));
                TextView pp = t2(amt(paid) + " paid" + (total > 0 ? " · " + Math.round(paid * 100 / total) + "%" : ""));
                pp.setPadding(0, dp(8), 0, 0);
                c.addView(pp);
                if (StaffData.num(b, "discountAmount") > 0)
                    c.addView(t2(StaffData.str(b, "discountType") + " " + amt(StaffData.num(b, "discountAmount")) + (StaffData.str(b, "discountReason").length() > 0 ? " · " + StaffData.str(b, "discountReason") : "")));
                col.addView(c, m(0, 0, 0, 12));

                // tour
                LinearLayout tc = card();
                tc.addView(t1(StaffData.str(b, "tourTitle").length() > 0 ? StaffData.str(b, "tourTitle") : StaffData.str(b, "destination")));
                tc.addView(t2(StaffData.nice(StaffData.str(b, "tourDate")) + " · " + StaffData.str(b, "travelClass") + (StaffData.str(b, "city").length() > 0 ? " · " + StaffData.str(b, "city") : "")));
                LinearLayout pills = U.row(StaffMain.this);
                pills.setPadding(0, dp(12), 0, 0);
                String ts = StaffData.str(b, "ticketStatus");
                pills.addView(pill("2_WAY".equals(ts) ? "Ticket 2-way OK" : "1_WAY".equals(ts) ? "Ticket 1-way" : "Ticket pending", "2_WAY".equals(ts) ? G : O, "2_WAY".equals(ts) ? G_SOFT : O_SOFT));
                if (StaffData.num(b, "couplesCount") > 0) addPill(pills, pill(Math.round(StaffData.num(b, "couplesCount")) + " couple", O, O_SOFT));
                if (StaffData.str(b, "packageCategory").length() > 0) addPill(pills, pill(StaffData.str(b, "packageCategory"), G, G_SOFT));
                tc.addView(pills);
                col.addView(tc, m(0, 0, 0, 12));

                // travellers
                JSONArray mem = b.optJSONArray("members");
                LinearLayout mc = card();
                mc.addView(t1("Travellers · " + Math.round(StaffData.num(b, "membersCount"))));
                if (mem != null && mem.length() > 0) {
                    LinearLayout wrap = U.col(StaffMain.this);
                    wrap.setPadding(0, dp(8), 0, 0);
                    for (int i = 0; i < mem.length(); i++) {
                        JSONObject p = mem.optJSONObject(i);
                        if (p == null) continue;
                        LinearLayout pr = U.row(StaffMain.this);
                        pr.setPadding(0, dp(8), 0, dp(8));
                        pr.addView(t(StaffData.str(p, "name"), 14, INK, MED), new LinearLayout.LayoutParams(0, -2, 1));
                        String age = StaffData.str(p, "age"), gen = StaffData.str(p, "gender");
                        pr.addView(t2((age.length() > 0 ? age + " yrs" : "") + (gen.length() > 0 ? " · " + gen : "")));
                        if (i > 0) wrap.addView(line());
                        wrap.addView(pr);
                    }
                    mc.addView(wrap);
                }
                col.addView(mc, m(0, 0, 0, 12));

                // payments timeline
                LinearLayout pc = card();
                pc.addView(t1("Payments"));
                JSONArray h = b.optJSONArray("paymentHistory");
                LinearLayout tl = U.col(StaffMain.this);
                tl.setPadding(0, dp(12), 0, 0);
                int n = 0;
                for (int i = 0; h != null && i < h.length(); i++) {
                    JSONObject p = h.optJSONObject(i);
                    if (p == null) continue;
                    String mode = StaffData.str(p, "paymentMode");
                    tl.addView(timelineItem(amt(StaffData.num(p, "amount")) + (mode.length() > 0 ? " · " + mode : ""),
                            StaffData.nice(StaffData.day(StaffData.str(p, "date"))) + " · " + StaffData.str(p, "walletName")
                                    + (StaffData.str(p, "receivedBy").length() > 0 ? " · by " + StaffData.str(p, "receivedBy") : ""), G, INK));
                    n++;
                }
                if (!cancel && due > 0) {
                    String dd = StaffData.str(b, "dueDate");
                    tl.addView(timelineItem(amt(due) + " due" + (dd.length() >= 10 ? " by " + StaffData.nice(dd) : ""), "WhatsApp reminder neeche se bhejo", O, O));
                    n++;
                }
                if (n == 0) tl.addView(t2("Koi payment entry nahi"));
                pc.addView(tl);
                col.addView(pc, m(0, 0, 0, 12));

                if (cancel && b.optJSONObject("cancellationDetails") != null) {
                    JSONObject cd = b.optJSONObject("cancellationDetails");
                    LinearLayout cc = card();
                    cc.addView(t1("Cancellation"));
                    cc.addView(t2(StaffData.nice(StaffData.str(cd, "cancelDate")) + " · " + StaffData.str(cd, "policySlab")));
                    cc.addView(t2("Refund " + amt(StaffData.num(cd, "refundAmount")) + " · Charge " + amt(StaffData.num(cd, "cancellationCharge"))));
                    if (StaffData.str(cd, "reason").length() > 0) cc.addView(t2(StaffData.str(cd, "reason")));
                    col.addView(cc, m(0, 0, 0, 12));
                }
                String notes = StaffData.str(b, "specialNotes");
                if (notes.length() > 0) {
                    LinearLayout nc = card();
                    nc.addView(t1("Note"));
                    TextView nt = t(notes, 14, INK2, REG);
                    nt.setPadding(0, dp(4), 0, 0);
                    nc.addView(nt);
                    col.addView(nc, m(0, 0, 0, 12));
                }
                TextView by = t2("Booked by " + StaffData.str(b, "bookedBy") + " · " + StaffData.nice(StaffData.day(StaffData.str(b, "createdAt"))));
                by.setGravity(Gravity.CENTER);
                col.addView(by, m(0, 0, 0, 12));

                if (!cancel && due > 0) {
                    TextView rec = primary("Payment receive karo");
                    rec.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(payForm(b)); } });
                    col.addView(rec, m(0, 0, 0, 12));
                }
                if (phone.length() > 0) {
                    TextView call = soft("Call", G, G_SOFT);
                    call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(StaffMain.this, phone); } });
                    final double fdue = due;
                    TextView wa = soft(due > 0 && !cancel ? "WhatsApp reminder" : "WhatsApp", O, O_SOFT);
                    wa.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) {
                            String msg = fdue > 0 ? reminder(b, fdue) : "";
                            U.whatsapp(StaffMain.this, "91" + StaffData.phone10(phone), msg);
                        }
                    });
                    col.addView(twoButtons(call, wa));
                }
            }
        };
    }

    void addPill(LinearLayout row, TextView p) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.leftMargin = dp(8);
        row.addView(p, lp);
    }

    static String reminder(JSONObject b, double due) {
        String tour = shortDest(StaffData.str(b, "destination"));
        return "*Sanzari Tourism*\n" + StaffData.str(b, "customerName") + " ji, aapki " + tour + " tour ("
                + StaffData.nice(StaffData.str(b, "tourDate")) + ", booking " + StaffData.str(b, "bookingNumber") + ") ka *"
                + StaffData.money(due) + "* baaki hai. Kripya tour se pehle jama kar dein.\nOffice: +91 63551 35992";
    }

    View timelineItem(String title, String sub, int dot, int titleColor) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.TOP);
        View d = new View(this);
        d.setBackground(U.roundStroke(dot, dp(6), dp(2), Color.WHITE));
        LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(dp(12), dp(12));
        dl.topMargin = dp(4);
        r.addView(d, dl);
        LinearLayout tx = U.col(this);
        tx.setPadding(dp(12), 0, 0, dp(12));
        tx.addView(t(title, 14, titleColor, BOLD));
        tx.addView(t2(sub));
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        return r;
    }

    // ---------------- money ----------------

    Runnable money() {
        return new Runnable() {
            public void run() {
                LinearLayout col = scrollPage(true);
                LinearLayout top = topBar(col, null, "Money");
                top.addView(iconButton(showMoney() ? R.drawable.st_eye : R.drawable.st_eye_off, new View.OnClickListener() {
                    public void onClick(View v) { prefs.edit().putBoolean("show_money", !showMoney()).apply(); redraw(); }
                }));
                col.addView(chips(new String[]{"tourism|Tourism", "dryfruit|Dry fruit", "all|All"}, moneyScope, new Pick() {
                    public void pick(String v) { moneyScope = v; redraw(); }
                }));
                // wallets
                List<JSONObject> ws = new ArrayList<JSONObject>();
                for (JSONObject w : StaffData.get("wallets")) {
                    String sc = StaffData.str(w, "scope");
                    if ("all".equals(moneyScope) || moneyScope.equals(sc) || "all".equals(sc)) ws.add(w);
                }
                StaffData.sortBy(ws, "name", false);
                HorizontalScrollView hs = new HorizontalScrollView(StaffMain.this);
                hs.setHorizontalScrollBarEnabled(false);
                hs.setClipToPadding(false);
                LinearLayout wr = U.row(StaffMain.this);
                wr.setPadding(0, 0, 0, dp(8));
                double sum = 0;
                final List<String> names = new ArrayList<String>();
                for (int i = 0; i < ws.size(); i++) {
                    final JSONObject w = ws.get(i);
                    sum += StaffData.num(w, "currentBalance");
                    names.add(StaffData.str(w, "name"));
                    LinearLayout wc = U.col(StaffMain.this);
                    int c1 = i % 2 == 0 ? G : O, c2 = i % 2 == 0 ? G_DARK : 0xFFC9620A;
                    GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{c1, c2});
                    g.setCornerRadius(dp(24));
                    wc.setBackground(g);
                    wc.setElevation(dp(4));
                    wc.setPadding(dp(20), dp(16), dp(20), dp(16));
                    wc.addView(t(StaffData.str(w, "name"), 12, 0xCCFFFFFF, MED));
                    wc.addView(t(amt(StaffData.num(w, "currentBalance")), 24, Color.WHITE, BOLD), m(0, 4, 0, 4));
                    wc.addView(t(scopeName(StaffData.str(w, "scope")) + " wallet", 12, 0xCCFFFFFF, REG));
                    wc.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(walletPage(StaffData.str(w, "name"))); } });
                    LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(220), -2);
                    lp.rightMargin = dp(12);
                    wr.addView(wc, lp);
                }
                hs.addView(wr);
                if (ws.isEmpty()) empty(col, "Koi wallet nahi");
                else {
                    TextView tot = t2("Total in these wallets: " + amt(sum));
                    col.addView(tot, m(4, 0, 0, 8));
                    col.addView(hs);
                }
                // this month in/out
                String mon = StaffData.month();
                double in = 0, out = 0;
                List<StaffData.Entry> es = new ArrayList<StaffData.Entry>();
                for (StaffData.Entry e : StaffData.entries()) {
                    if (!inScope(e, names)) continue;
                    es.add(e);
                    if (e.date.startsWith(mon)) { if (e.amount > 0) in += e.amount; else out -= e.amount; }
                }
                col.addView(statRow("+" + amt(in), "In · " + StaffData.monthName(mon), G, "−" + amt(out), "Out · " + StaffData.monthName(mon), RED));
                sectionHead(col, "Latest entries", null, null);
                LinearLayout c = card();
                c.setPadding(dp(16), dp(4), dp(16), dp(4));
                for (int i = 0; i < es.size() && i < 40; i++) {
                    if (i > 0) c.addView(line());
                    c.addView(entryRow(es.get(i)));
                }
                if (es.isEmpty()) empty(c, "Koi entry nahi");
                col.addView(c);
            }
        };
    }

    boolean inScope(StaffData.Entry e, List<String> walletNames) {
        if ("all".equals(moneyScope)) return true;
        if (walletNames.contains(e.wallet)) return true;
        boolean tourKind = e.kind.startsWith("tour");
        return "tourism".equals(moneyScope) ? tourKind : !tourKind;
    }

    static String scopeName(String s) {
        if ("tourism".equals(s)) return "Tourism";
        if ("dryfruit".equals(s)) return "Dry fruit";
        return "Common";
    }

    View entryRow(final StaffData.Entry e) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(12));
        boolean inc = e.amount >= 0;
        FrameLayout ic = new FrameLayout(this);
        ic.setBackground(U.round(inc ? G_SOFT : RED_SOFT, dp(12)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(18), dp(18));
        ip.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, inc ? R.drawable.st_in : R.drawable.st_out, inc ? G : RED, 18), ip);
        r.addView(ic, new LinearLayout.LayoutParams(dp(40), dp(40)));
        LinearLayout tx = U.col(this);
        tx.setPadding(dp(12), 0, dp(8), 0);
        TextView a = t1(e.title);
        a.setSingleLine(true);
        a.setEllipsize(TextUtils.TruncateAt.END);
        tx.addView(a);
        TextView s = t2(e.sub + " · " + StaffData.nice(e.date) + (e.wallet.length() > 0 ? " · " + e.wallet : ""));
        s.setMaxLines(2);
        s.setEllipsize(TextUtils.TruncateAt.END);
        tx.addView(s);
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        TextView v = t((inc ? "+" : "−") + amt(Math.abs(e.amount)), 14, inc ? G : RED, BOLD);
        v.setSingleLine(true);
        r.addView(v);
        if (e.booking != null) {
            r.setBackground(U.ripple(new GradientDrawable(), 0x140B7A3E));
            r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(booking(e.booking)); } });
        }
        return r;
    }

    Runnable walletPage(final String name) {
        return new Runnable() {
            public void run() {
                LinearLayout col = scrollPage(false);
                JSONObject w = null;
                for (JSONObject x : StaffData.get("wallets")) if (name.equals(StaffData.str(x, "name"))) w = x;
                backBar(col, name, w != null ? scopeName(StaffData.str(w, "scope")) + " wallet" : "");
                if (w != null) col.addView(statRow(amt(StaffData.num(w, "currentBalance")), "Balance now", G, amt(StaffData.num(w, "openingBalance")), "Opening balance", INK));
                List<StaffData.Entry> es = new ArrayList<StaffData.Entry>();
                for (StaffData.Entry e : StaffData.entries()) if (name.equals(e.wallet)) es.add(e);
                sectionHead(col, es.size() + " entries", null, null);
                LinearLayout c = card();
                c.setPadding(dp(16), dp(4), dp(16), dp(4));
                for (int i = 0; i < es.size() && i < 150; i++) {
                    if (i > 0) c.addView(line());
                    c.addView(entryRow(es.get(i)));
                }
                if (es.isEmpty()) empty(c, "Is wallet me koi entry nahi");
                col.addView(c);
                TextView nt = t2("Poora statement PDF/Excel: Sanzari Accounts app ya website CRM se.");
                nt.setGravity(Gravity.CENTER);
                col.addView(nt, m(0, 12, 0, 0));
            }
        };
    }

    // ---------------- leads ----------------

    Runnable leads() {
        return new Runnable() {
            public void run() {
                final LinearLayout col = scrollPage(true);
                topBar(col, null, "Leads");
                int fu = 0, mc = 0;
                String today = StaffData.today();
                for (JSONObject q : StaffData.get("tourInquiries"))
                    if (openLead(q) && StaffData.str(q, "followUpDate").length() >= 10 && StaffData.str(q, "followUpDate").compareTo(today) <= 0) fu++;
                for (JSONObject c : StaffData.get("missed_calls")) if ("PENDING".equalsIgnoreCase(StaffData.str(c, "status"))) mc++;
                col.addView(chips(new String[]{"Inquiries", "Follow-ups|Follow-ups " + fu, "Missed calls|Missed calls " + mc}, leadsFilter, new Pick() {
                    public void pick(String v) { leadsFilter = v; redraw(); }
                }));
                LinearLayout c = card();
                c.setPadding(dp(16), dp(4), dp(16), dp(4));
                int n = 0;
                if ("Missed calls".equals(leadsFilter)) {
                    List<JSONObject> calls = new ArrayList<JSONObject>(StaffData.get("missed_calls"));
                    java.util.Collections.sort(calls, new java.util.Comparator<JSONObject>() {
                        public int compare(JSONObject a, JSONObject b) {
                            boolean pa = "PENDING".equalsIgnoreCase(StaffData.str(a, "status")), pb = "PENDING".equalsIgnoreCase(StaffData.str(b, "status"));
                            if (pa != pb) return pa ? -1 : 1;
                            return Double.compare(StaffData.num(b, "callTimestamp"), StaffData.num(a, "callTimestamp"));
                        }
                    });
                    for (int i = 0; i < calls.size() && i < 120; i++) {
                        if (n++ > 0) c.addView(line());
                        c.addView(callRow(calls.get(i)));
                    }
                } else {
                    List<JSONObject> qs = new ArrayList<JSONObject>();
                    for (JSONObject q : StaffData.get("tourInquiries")) {
                        if ("Follow-ups".equals(leadsFilter) && !(openLead(q) && StaffData.str(q, "followUpDate").length() >= 10 && StaffData.str(q, "followUpDate").compareTo(today) <= 0)) continue;
                        qs.add(q);
                    }
                    StaffData.sortBy(qs, "Follow-ups".equals(leadsFilter) ? "followUpDate" : "createdAt", !"Follow-ups".equals(leadsFilter));
                    for (int i = 0; i < qs.size() && i < 150; i++) {
                        if (n++ > 0) c.addView(line());
                        c.addView(leadRow(qs.get(i)));
                    }
                }
                if (n == 0) empty(c, "Follow-ups".equals(leadsFilter) ? "Aaj koi follow-up baaki nahi" : "Kuch nahi");
                col.addView(c);
            }
        };
    }

    int[] statusColor(String s) {
        String l = s.toLowerCase(Locale.US);
        if (l.contains("lost") || l.contains("not interested")) return new int[]{INK2, 0x0F14201A};
        if (l.contains("convert") || l.contains("book") || l.contains("called")) return new int[]{G, G_SOFT};
        if (l.contains("pending") || l.contains("new")) return new int[]{RED, RED_SOFT};
        return new int[]{O, O_SOFT};
    }

    View leadRow(final JSONObject q) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(12));
        String st = StaffData.str(q, "status");
        int[] sc = statusColor(st);
        r.addView(avatar(StaffData.str(q, "customerName"), sc[0], sc[1]));
        LinearLayout tx = U.col(this);
        tx.setPadding(dp(12), 0, dp(8), 0);
        TextView n = t1(StaffData.str(q, "customerName"));
        n.setSingleLine(true);
        n.setEllipsize(TextUtils.TruncateAt.END);
        tx.addView(n);
        String fu = StaffData.str(q, "followUpDate");
        TextView s = t2(shortDest(StaffData.str(q, "destination")) + " · " + Math.round(StaffData.num(q, "totalPax")) + " pax"
                + (fu.length() >= 10 ? " · follow-up " + StaffData.nice(fu) : ""));
        s.setSingleLine(true);
        s.setEllipsize(TextUtils.TruncateAt.END);
        tx.addView(s);
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(pill(st, sc[0], sc[1]));
        r.setBackground(U.ripple(new GradientDrawable(), 0x140B7A3E));
        r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(inquiry(q)); } });
        return r;
    }

    View callRow(final JSONObject c) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(12));
        String st = StaffData.str(c, "status");
        int[] sc = statusColor(st);
        FrameLayout ic = new FrameLayout(this);
        ic.setBackground(U.round(sc[1], dp(12)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(18), dp(18));
        ip.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, R.drawable.st_missed, sc[0], 18), ip);
        r.addView(ic, new LinearLayout.LayoutParams(dp(40), dp(40)));
        LinearLayout tx = U.col(this);
        tx.setPadding(dp(12), 0, dp(8), 0);
        String name = StaffData.str(c, "callerName");
        final String phone = StaffData.str(c, "phoneNumber");
        tx.addView(t1(name.length() > 0 && !name.toLowerCase(Locale.US).contains("unknown") ? name : phone));
        long cnt = Math.round(StaffData.num(c, "callCount"));
        tx.addView(t2(StaffData.str(c, "callDate") + " " + StaffData.str(c, "callTime") + " · " + StaffData.str(c, "employeeName") + (cnt > 1 ? " · " + cnt + " calls" : "")));
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        TextView call = t("Call", 12, G, BOLD);
        call.setBackground(U.ripple(U.round(G_SOFT, dp(10)), 0x220B7A3E));
        call.setPadding(dp(12), dp(8), dp(12), dp(8));
        call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(StaffMain.this, phone); } });
        r.addView(pill(st, sc[0], sc[1]));
        LinearLayout.LayoutParams cl = new LinearLayout.LayoutParams(-2, -2);
        cl.leftMargin = dp(8);
        r.addView(call, cl);
        r.setBackground(U.ripple(new GradientDrawable(), 0x140B7A3E));
        r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { callStatus(c); } });
        return r;
    }

    void callStatus(final JSONObject c) {
        final String[] opts = StaffWrite.CALL_STATUS;
        new android.app.AlertDialog.Builder(getActivity())
                .setTitle("Status: " + StaffData.str(c, "phoneNumber"))
                .setItems(new String[]{"Pending", "Called back", "Converted", "Not interested"}, new android.content.DialogInterface.OnClickListener() {
                    public void onClick(android.content.DialogInterface d, final int which) {
                        save("Status save ho raha hai...", new Work() {
                            public void run() throws Exception { StaffWrite.missedCallStatus(StaffData.str(c, "_id"), opts[which], who()); }
                        }, null);
                    }
                }).setNegativeButton("Band karo", null).show();
    }

    interface Work { void run() throws Exception; }

    /** Run a write in the background, then refresh the data and show the page again. */
    void save(String busy, final Work w, final Runnable after) {
        final android.app.ProgressDialog pd = android.app.ProgressDialog.show(getActivity(), null, busy, true, false);
        new Thread(new Runnable() {
            public void run() {
                String err = null;
                try { w.run(); } catch (Throwable t) { err = String.valueOf(t.getMessage()); }
                if (err == null) { try { StaffData.refresh(StaffMain.this); } catch (Throwable ignored) {} }
                final String e = err;
                ui.post(new Runnable() {
                    public void run() {
                        try { pd.dismiss(); } catch (Throwable ignored) {}
                        if (isFinishing()) return;
                        if (e != null) { toast("Save nahi hua: " + e); return; }
                        toast("Save ho gaya");
                        if (after != null) after.run(); else redraw();
                    }
                });
            }
        }).start();
    }

    /** Back to the page before this form, drawn again with fresh data. */
    void backFresh() {
        if (!stack.isEmpty()) show(stack.remove(stack.size() - 1)); else redraw();
    }

    TextView label(LinearLayout col, String s) {
        TextView t = t(s, 12, INK2, BOLD);
        t.setPadding(dp(4), dp(8), 0, dp(8));
        col.addView(t);
        return t;
    }

    // ---------------- forms (add / update only) ----------------

    Runnable payForm(final JSONObject b) {
        return new Runnable() {
            public void run() {
                final LinearLayout col = scrollPage(false);
                final double due = StaffData.due(b);
                backBar(col, "Payment receive", StaffData.str(b, "customerName") + " · due " + StaffData.money(due));
                label(col, "Amount (₹)");
                final EditText amt = field(col, "Amount", InputType.TYPE_CLASS_NUMBER);
                amt.setText(String.valueOf(Math.round(due)));
                final String[] mode = {"UPI"};
                label(col, "Kaise mila");
                final LinearLayout modeBox = U.col(StaffMain.this);
                col.addView(modeBox);
                final Runnable[] drawMode = new Runnable[1];
                drawMode[0] = new Runnable() { public void run() {
                    modeBox.removeAllViews();
                    modeBox.addView(chips(new String[]{"UPI|UPI / GPay", "Cash|Cash", "Online|Bank / Online", "Offline|Cheque / Other"}, mode[0], new Pick() {
                        public void pick(String v) { mode[0] = v; drawMode[0].run(); }
                    }));
                } };
                drawMode[0].run();
                // tourism wallets
                List<String> ws = new ArrayList<String>();
                for (JSONObject w : StaffData.get("wallets")) {
                    String n = StaffData.str(w, "name");
                    if ("tourism".equals(StaffData.str(w, "scope")) || n.toLowerCase(Locale.US).contains("(tour)")) ws.add(n);
                }
                if (ws.isEmpty()) ws.add("Rizwan (Tour)");
                String def = ws.get(0);
                for (String n : ws) if (n.toLowerCase(Locale.US).contains(who().toLowerCase(Locale.US).split(" ")[0])) def = n;
                final String[] wallet = {def};
                final String[] wl = ws.toArray(new String[0]);
                label(col, "Kis wallet me");
                final LinearLayout wBox = U.col(StaffMain.this);
                col.addView(wBox);
                final Runnable[] drawW = new Runnable[1];
                drawW[0] = new Runnable() { public void run() {
                    wBox.removeAllViews();
                    wBox.addView(chips(wl, wallet[0], new Pick() { public void pick(String v) { wallet[0] = v; drawW[0].run(); } }));
                } };
                drawW[0].run();
                label(col, "Note (optional, jaise UTR no.)");
                final EditText note = field(col, "Note", InputType.TYPE_CLASS_TEXT);
                TextView go = primary("Save payment");
                col.addView(go, m(0, 8, 0, 12));
                TextView info = t2("Booking, wallet balance aur Activity log teeno Sanzari Accounts me update honge. Kuch delete nahi hota.");
                info.setGravity(Gravity.CENTER);
                col.addView(info);
                go.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        final double a;
                        try { a = Double.parseDouble(amt.getText().toString().trim()); } catch (Exception e) { amt.setError("Amount likho"); return; }
                        if (a <= 0) { amt.setError("Amount likho"); return; }
                        if (a > due + 0.5) { amt.setError("Baaki " + StaffData.money(due) + " se zyada hai"); return; }
                        hideKeyboard();
                        new android.app.AlertDialog.Builder(getActivity())
                                .setTitle(StaffData.money(a) + " receive?")
                                .setMessage(StaffData.str(b, "customerName") + "\n" + mode[0] + " · " + wallet[0])
                                .setPositiveButton("Haan, save karo", new android.content.DialogInterface.OnClickListener() {
                                    public void onClick(android.content.DialogInterface d, int w) {
                                        save("Payment save ho raha hai...", new Work() {
                                            public void run() throws Exception {
                                                StaffWrite.receivePayment(StaffData.str(b, "_id"), a, wallet[0], mode[0], note.getText().toString(), who());
                                            }
                                        }, new Runnable() { public void run() { backFresh(); } });
                                    }
                                }).setNegativeButton("Nahi", null).show();
                    }
                });
            }
        };
    }

    Runnable followForm(final JSONObject q) {
        return new Runnable() {
            public void run() {
                LinearLayout col = scrollPage(false);
                backBar(col, "Follow-up", StaffData.str(q, "customerName"));
                label(col, "Kya baat hui");
                final EditText note = field(col, "Customer ne kya kaha", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
                note.setSingleLine(false);
                note.setMinLines(3);
                label(col, "Agla follow-up");
                final String[] date = {plusDays(2)};
                final TextView d = soft(StaffData.nice(date[0]) + "  (badlo)", INK, Color.WHITE);
                d.setBackground(U.ripple(U.roundStroke(Color.WHITE, dp(14), dp(1), LINE), 0x220B7A3E));
                d.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        java.util.Calendar c = java.util.Calendar.getInstance();
                        try { c.setTime(new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(date[0])); } catch (Exception ignored) {}
                        new android.app.DatePickerDialog(getActivity(), new android.app.DatePickerDialog.OnDateSetListener() {
                            public void onDateSet(android.widget.DatePicker p, int y, int mo, int da) {
                                date[0] = String.format(Locale.US, "%04d-%02d-%02d", y, mo + 1, da);
                                d.setText(StaffData.nice(date[0]) + "  (badlo)");
                            }
                        }, c.get(java.util.Calendar.YEAR), c.get(java.util.Calendar.MONTH), c.get(java.util.Calendar.DAY_OF_MONTH)).show();
                    }
                });
                col.addView(d, m(0, 0, 0, 4));
                label(col, "Status");
                String cur = StaffData.str(q, "status");
                final String[] st = {"New".equals(cur) || cur.length() == 0 ? "Follow-up" : cur};
                final LinearLayout sBox = U.col(StaffMain.this);
                col.addView(sBox);
                final Runnable[] drawS = new Runnable[1];
                drawS[0] = new Runnable() { public void run() {
                    sBox.removeAllViews();
                    sBox.addView(chips(StaffWrite.INQUIRY_STATUS, st[0], new Pick() { public void pick(String v) { st[0] = v; drawS[0].run(); } }));
                } };
                drawS[0].run();
                TextView go = primary("Save follow-up");
                col.addView(go, m(0, 8, 0, 0));
                go.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        final String n = note.getText().toString();
                        save("Save ho raha hai...", new Work() {
                            public void run() throws Exception { StaffWrite.addFollowUp(StaffData.str(q, "_id"), n, date[0], st[0], who()); }
                        }, new Runnable() { public void run() { backFresh(); } });
                    }
                });
            }
        };
    }

    static String plusDays(int n) {
        java.util.Calendar c = java.util.Calendar.getInstance();
        c.add(java.util.Calendar.DAY_OF_MONTH, n);
        return new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.getTime());
    }

    Runnable inquiry(final JSONObject q0) {
        return new Runnable() {
            public void run() {
                final JSONObject q = fresh("tourInquiries", q0);
                LinearLayout col = scrollPage(false);
                final String phone = StaffData.str(q, "customerPhone");
                backBar(col, StaffData.str(q, "customerName"), StaffData.str(q, "inquiryNumber") + (phone.length() > 0 ? " · " + phone : ""));
                String st = StaffData.str(q, "status");
                int[] sc = statusColor(st);
                LinearLayout c = card();
                LinearLayout r = U.row(StaffMain.this);
                r.addView(t(shortDest(StaffData.str(q, "destination")), 20, INK, BOLD), new LinearLayout.LayoutParams(0, -2, 1));
                r.addView(pill(st, sc[0], sc[1]));
                c.addView(r);
                c.addView(t2(Math.round(StaffData.num(q, "paxAdults")) + " adults · " + Math.round(StaffData.num(q, "paxChildren")) + " kids"
                        + (StaffData.str(q, "fromCity").length() > 0 ? " · from " + StaffData.str(q, "fromCity") : "")));
                addKV(c, "Date", StaffData.str(q, "preferredDate"));
                addKV(c, "Travel", (StaffData.str(q, "travelMode") + " " + StaffData.str(q, "travelClass")).trim());
                addKV(c, "Budget", StaffData.str(q, "budget"));
                addKV(c, "Package", StaffData.str(q, "linkedPackageTitle"));
                addKV(c, "Source", StaffData.str(q, "source"));
                addKV(c, "Staff", StaffData.str(q, "assignedTo"));
                addKV(c, "Follow-up", StaffData.str(q, "followUpDate").length() >= 10 ? StaffData.nice(StaffData.str(q, "followUpDate")) : "");
                col.addView(c, m(0, 0, 0, 12));
                String sum = StaffData.str(q, "discussionSummary");
                JSONArray h = q.optJSONArray("followUpHistory");
                if (sum.length() > 0 || (h != null && h.length() > 0) || StaffData.str(q, "notes").length() > 0) {
                    LinearLayout tc = card();
                    tc.addView(t1("Kya baat hui"));
                    LinearLayout tl = U.col(StaffMain.this);
                    tl.setPadding(0, dp(12), 0, 0);
                    if (sum.length() > 0 && (h == null || h.length() == 0)) tl.addView(timelineItem(sum, StaffData.nice(StaffData.day(StaffData.str(q, "createdAt"))), G, INK));
                    for (int i = 0; h != null && i < h.length(); i++) {
                        JSONObject x = h.optJSONObject(i);
                        if (x == null) continue;
                        String txt = StaffData.str(x, "note").length() > 0 ? StaffData.str(x, "note") : StaffData.str(x, "text");
                        String when = StaffData.day(StaffData.str(x, "date").length() > 0 ? StaffData.str(x, "date") : StaffData.str(x, "createdAt"));
                        tl.addView(timelineItem(txt, StaffData.nice(when) + (StaffData.str(x, "loggedBy").length() > 0 ? " · " + StaffData.str(x, "loggedBy") : ""), O, INK));
                    }
                    if (StaffData.str(q, "notes").length() > 0) tl.addView(timelineItem(StaffData.str(q, "notes"), "Note", INK3, INK));
                    tc.addView(tl);
                    col.addView(tc, m(0, 0, 0, 12));
                }
                TextView fu = primary("Follow-up note add karo");
                fu.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(followForm(q)); } });
                col.addView(fu, m(0, 0, 0, 12));
                if (phone.length() > 0) {
                    TextView call = soft("Call", G, G_SOFT);
                    call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(StaffMain.this, phone); } });
                    TextView wa = soft("WhatsApp", O, O_SOFT);
                    wa.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.whatsapp(StaffMain.this, "91" + StaffData.phone10(phone), ""); } });
                    col.addView(twoButtons(call, wa));
                }
            }
        };
    }

    void addKV(LinearLayout c, String k, String v) {
        if (v == null || v.length() == 0) return;
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(8), 0, 0);
        r.addView(t(k, 12, INK2, REG), new LinearLayout.LayoutParams(dp(88), -2));
        r.addView(t(v, 14, INK, MED), new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(r);
    }

    // ---------------- admin ----------------

    Runnable admin() {
        return new Runnable() {
            public void run() {
                LinearLayout col = scrollPage(false);
                topBar(col, null, "Admin");
                sectionHead(col, "Customer app", null, null);
                col.addView(tiles(new String[][]{
                        {"Home & texts", "Banners, sections, photos"},
                        {"Notifications", "Send to all customers"},
                        {"My Trip & tickets", "Trips, ticket PDFs"},
                        {"Tour updates", "Group updates, pin"}}, new int[]{R.drawable.ic_home, R.drawable.ic_send, R.drawable.ic_ticket, R.drawable.ic_calendar}));
                sectionHead(col, "Website", null, null);
                col.addView(tiles(new String[][]{
                        {"Texts & prices", "Kashmir page, home"},
                        {"Packages", "Dates, photos, price"}}, new int[]{R.drawable.ic_explore, R.drawable.ic_bag}));
                TextView open = primary("Open full admin panel");
                open.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openAdmin(); } });
                col.addView(open, m(0, 8, 0, 16));

                sectionHead(col, "This phone", null, null);
                LinearLayout c = card();
                c.setPadding(dp(16), dp(4), dp(16), dp(4));
                c.addView(settingRow(R.drawable.st_refresh, "Refresh Accounts data", updatedText(), new View.OnClickListener() {
                    public void onClick(View v) { refresh(true); toast("Refresh ho raha hai..."); }
                }));
                c.addView(line());
                c.addView(settingRow(showMoney() ? R.drawable.st_eye : R.drawable.st_eye_off, showMoney() ? "Amounts dikh rahe hain" : "Amounts chhupe hain", "Tap to change", new View.OnClickListener() {
                    public void onClick(View v) { prefs.edit().putBoolean("show_money", !showMoney()).apply(); redraw(); }
                }));
                c.addView(line());
                c.addView(settingRow(R.drawable.st_logout, "Logout (" + who() + ")", "Phone se data hat jayega, server par sab safe", new View.OnClickListener() {
                    public void onClick(View v) {
                        prefs.edit().clear().apply();
                        Live.prefs(StaffMain.this).edit().remove("admin_until").apply();
                        StaffMain.this.deleteFile("staff-crm-cache.json"); // only the phone copy; nothing on the server
                        StaffData.DATA.clear();
                        StaffData.loadedAt = 0;
                        stack.clear();
                        show(login());
                    }
                }));
                col.addView(c);
                LinearLayout lk = U.row(StaffMain.this);
                lk.setGravity(Gravity.CENTER);
                lk.setPadding(0, dp(16), 0, 0);
                lk.addView(U.icon(StaffMain.this, R.drawable.st_lock, INK2, 14));
                lk.addView(t2("  Is app se kuch bhi delete nahi hota · v" + bundleVersion()));
                col.addView(lk);
            }
        };
    }

    void openAdmin() {
        Live.prefs(this).edit().putLong("admin_until", System.currentTimeMillis() + 3650L * 86400000L).apply();
        startActivity(screenIntent(AdminScreen.class));
    }

    View tiles(String[][] items, int[] icons) {
        LinearLayout grid = U.col(this);
        for (int i = 0; i < items.length; i += 2) {
            LinearLayout r = U.row(this);
            r.setGravity(Gravity.TOP);
            for (int j = i; j < i + 2; j++) {
                if (j > i) r.addView(new View(this), new LinearLayout.LayoutParams(dp(12), 1));
                if (j >= items.length) { r.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1)); continue; }
                LinearLayout t = U.col(this);
                t.setBackground(U.ripple(U.round(Color.WHITE, dp(16)), 0x140B7A3E));
                t.setElevation(dp(1));
                t.setPadding(dp(16), dp(16), dp(16), dp(16));
                boolean g = (j % 2 == 0) == ((j / 2) % 2 == 0);
                FrameLayout ic = new FrameLayout(this);
                ic.setBackground(U.round(g ? G_SOFT : O_SOFT, dp(12)));
                FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(20), dp(20));
                ip.gravity = Gravity.CENTER;
                ic.addView(U.icon(this, icons[j], g ? G : O, 20), ip);
                LinearLayout.LayoutParams icl = new LinearLayout.LayoutParams(dp(40), dp(40));
                icl.bottomMargin = dp(12);
                t.addView(ic, icl);
                t.addView(t1(items[j][0]));
                t.addView(t2(items[j][1]));
                t.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openAdmin(); } });
                r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
            }
            grid.addView(r, m(0, 0, 0, 12));
        }
        return grid;
    }

    View settingRow(int icon, String title, String sub, View.OnClickListener l) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(12));
        FrameLayout ic = new FrameLayout(this);
        ic.setBackground(U.round(0x0F14201A, dp(12)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(18), dp(18));
        ip.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, icon, INK, 18), ip);
        r.addView(ic, new LinearLayout.LayoutParams(dp(40), dp(40)));
        LinearLayout tx = U.col(this);
        tx.setPadding(dp(12), 0, 0, 0);
        tx.addView(t1(title));
        tx.addView(t2(sub));
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        r.setBackground(U.ripple(new GradientDrawable(), 0x140B7A3E));
        r.setOnClickListener(l);
        return r;
    }
}
