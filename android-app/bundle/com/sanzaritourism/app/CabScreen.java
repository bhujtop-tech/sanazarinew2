package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/**
 * One way cab, Ola/Uber style: map on top, white bottom sheet. Riders search a route and pick a cab
 * already going that way; drivers register once and post their one way trips.
 */
public class CabScreen extends Screen {
    static final int SAFFRON = MainScreen.SAFFRON, BRAND_GREEN = MainScreen.BRAND_GREEN;
    static final int BLACK = 0xFF0B0F0D, FIELD = 0xFFF2F3F1, LINE = 0xFFECEEEA, SUB = 0xFF6B7280;
    /** time, arrive, car, type, seats left, price/seat, full cab, driver, rating, trips */
    static final String[][] SAMPLE = {
            {"6:00 AM", "12:30 PM", "Ertiga", "SUV", "4", "₹900", "₹3,800", "Imran K.", "4.9", "212"},
            {"9:30 AM", "4:00 PM", "Innova Crysta", "Premium", "2", "₹1,200", "₹5,500", "Rameshbhai A.", "4.8", "148"},
            {"2:00 PM", "8:15 PM", "Dzire", "Sedan", "3", "₹800", "₹3,000", "Hitesh P.", "4.7", "96"},
            {"10:30 PM", "5:00 AM", "Ertiga", "SUV", "6", "₹750", "₹3,600", "Salim S.", "4.9", "301"},
    };

    String mode;
    FrameLayout root;
    LinearLayout sheet;
    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        mode = getIntent().getStringExtra("mode");
        if (mode == null) mode = "search";
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.WHITE));
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);
        setContentView(root);
        if ("results".equals(mode)) results();
        else if ("register".equals(mode)) register();
        else if ("driver".equals(mode)) driver();
        else search();
    }

    // ---------------- building blocks ----------------

    /** Scrolling page: map on top, white sheet with rounded top overlapping it. */
    LinearLayout mapPage(int mapDp) {
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        sv.setBackgroundColor(0xFFE9EDE7);
        LinearLayout col = U.col(this);
        col.addView(new MapView(this), new LinearLayout.LayoutParams(-1, dp(mapDp)));
        sheet = U.col(this);
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.WHITE);
        g.setCornerRadii(new float[]{dp(26), dp(26), dp(26), dp(26), 0, 0, 0, 0});
        sheet.setBackground(g);
        sheet.setElevation(dp(10));
        sheet.setPadding(dp(18), dp(10), dp(18), dp(130));
        View grab = new View(this);
        grab.setBackground(U.round(0xFFD9DCD6, dp(3)));
        LinearLayout.LayoutParams gp = new LinearLayout.LayoutParams(dp(40), dp(5));
        gp.gravity = Gravity.CENTER_HORIZONTAL;
        gp.bottomMargin = dp(12);
        sheet.addView(grab, gp);
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(-1, -2);
        sp.topMargin = -dp(26);
        col.addView(sheet, sp);
        sv.addView(col);
        root.addView(sv, new FrameLayout.LayoutParams(-1, -1));
        root.addView(backButton(Color.WHITE, true), backLp());
        return sheet;
    }

    View backButton(int bg, boolean raised) {
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(bg, dp(21)), 0x22000000));
        if (raised) back.setElevation(dp(6));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(20), dp(20));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, BLACK, 20), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        return back;
    }

    FrameLayout.LayoutParams backLp() {
        FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(dp(42), dp(42));
        bp.setMargins(dp(16), dp(16), 0, 0);
        return bp;
    }

    /** Plain white page with a compact top bar (forms). */
    LinearLayout plainPage(String title, String sub) {
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        LinearLayout col = U.col(this);
        col.setPadding(dp(18), dp(14), dp(18), dp(130));
        col.addView(backButton(FIELD, false), new LinearLayout.LayoutParams(dp(42), dp(42)));
        TextView t = U.text(this, title, 28, BLACK, U.BOLD);
        t.setPadding(0, dp(18), 0, 0);
        t.setLetterSpacing(-0.02f);
        col.addView(t);
        TextView s = U.text(this, sub, 14, SUB, U.REGULAR);
        s.setPadding(0, dp(4), 0, dp(8));
        col.addView(s);
        sv.addView(col);
        root.addView(sv, new FrameLayout.LayoutParams(-1, -1));
        sheet = col;
        return col;
    }

    /** Black full-width primary button pinned to the bottom. */
    void bottomButton(String label, String right) {
        LinearLayout bar = U.col(this);
        bar.setBackgroundColor(Color.WHITE);
        bar.setElevation(dp(12));
        bar.setPadding(dp(18), dp(12), dp(18), dp(18));
        LinearLayout b = U.row(this);
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setBackground(U.ripple(U.round(BLACK, dp(14)), 0x33FFFFFF));
        b.setPadding(dp(20), dp(16), dp(20), dp(16));
        TextView t = U.text(this, label, 16.5f, Color.WHITE, U.BOLD);
        if (right == null) { t.setGravity(Gravity.CENTER); b.addView(t, new LinearLayout.LayoutParams(-1, -2)); }
        else {
            b.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
            b.addView(U.text(this, right, 16.5f, Color.WHITE, U.BOLD));
        }
        bar.addView(b);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-1, -2);
        lp.gravity = Gravity.BOTTOM;
        root.addView(bar, lp);
    }

    TextView h(String s, float size) {
        TextView t = U.text(this, s, size, BLACK, U.BOLD);
        t.setLetterSpacing(-0.01f);
        return t;
    }

    /** Where-from / where-to block, Uber style. */
    View whereBox(String from, String to) {
        LinearLayout box = U.row(this);
        box.setBackground(U.round(FIELD, dp(16)));
        box.setPadding(dp(14), dp(12), dp(10), dp(12));
        LinearLayout rail = U.col(this);
        rail.setGravity(Gravity.CENTER_HORIZONTAL);
        rail.setPadding(0, dp(8), 0, 0);
        View d1 = new View(this);
        d1.setBackground(U.round(BLACK, dp(4)));
        rail.addView(d1, new LinearLayout.LayoutParams(dp(8), dp(8)));
        View ln = new View(this);
        ln.setBackgroundColor(0xFFB8BDB5);
        rail.addView(ln, U.lpm(this, dp(2), dp(30), 0, 4, 0, 4));
        View d2 = new View(this);
        d2.setBackgroundColor(BLACK);
        rail.addView(d2, new LinearLayout.LayoutParams(dp(8), dp(8)));
        box.addView(rail, new LinearLayout.LayoutParams(dp(14), -2));
        LinearLayout f = U.col(this);
        f.setPadding(dp(12), 0, 0, 0);
        f.addView(U.text(this, from, 16, BLACK, U.BOLD));
        View sep = new View(this);
        sep.setBackgroundColor(0xFFE0E3DE);
        f.addView(sep, U.lpm(this, -1, 1, 0, 11, 0, 11));
        f.addView(U.text(this, to, 16, BLACK, U.BOLD));
        box.addView(f, new LinearLayout.LayoutParams(0, -2, 1));
        TextView swap = U.text(this, "⇅", 18, BLACK, U.BOLD);
        swap.setGravity(Gravity.CENTER);
        swap.setBackground(U.round(Color.WHITE, dp(18)));
        LinearLayout.LayoutParams wp = new LinearLayout.LayoutParams(dp(36), dp(36));
        wp.gravity = Gravity.CENTER_VERTICAL;
        wp.leftMargin = dp(8);
        box.addView(swap, wp);
        return box;
    }

    TextView chip(String s, boolean on) {
        TextView t = U.text(this, s, 13, on ? Color.WHITE : BLACK, U.BOLD);
        t.setSingleLine(true);
        t.setBackground(on ? U.round(BLACK, dp(18)) : U.ripple(U.round(FIELD, dp(18)), 0x22000000));
        t.setPadding(dp(14), dp(8), dp(14), dp(8));
        return t;
    }

    HorizontalScrollView hs(LinearLayout row) {
        HorizontalScrollView h = new HorizontalScrollView(this);
        h.setHorizontalScrollBarEnabled(false);
        h.addView(row);
        return h;
    }

    View carThumb(int size, int tint) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.round(0xFFF4F5F2, dp(14)));
        int ic = (int) (size * 0.55f);
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(ic), dp(ic));
        p.gravity = Gravity.CENTER;
        f.addView(U.icon(this, R.drawable.ic_car, tint, ic), p);
        f.setLayoutParams(new LinearLayout.LayoutParams(dp(size), dp(size)));
        return f;
    }

    View listRow(int icon, String title, String sub) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(0, dp(10), 0, dp(10));
        FrameLayout ic = new FrameLayout(this);
        ic.setBackground(U.round(FIELD, dp(20)));
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(18), dp(18));
        p.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, icon, BLACK, 18), p);
        r.addView(ic, new LinearLayout.LayoutParams(dp(40), dp(40)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(14), 0, 0, 0);
        t.addView(U.text(this, title, 15, BLACK, U.BOLD));
        if (sub != null) t.addView(U.text(this, sub, 12.5f, SUB, U.REGULAR));
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(U.text(this, "›", 20, 0xFFB8BDB5, U.BOLD));
        return r;
    }

    View divider() {
        View v = new View(this);
        v.setBackgroundColor(LINE);
        v.setLayoutParams(new LinearLayout.LayoutParams(-1, 1));
        return v;
    }

    // ---------------- 1. search ----------------

    void search() {
        LinearLayout s = mapPage(300);
        LinearLayout hr = U.row(this);
        hr.setGravity(Gravity.CENTER_VERTICAL);
        hr.addView(h("One way cab", 22), new LinearLayout.LayoutParams(0, -2, 1));
        TextView save = U.text(this, "Upto 50% sasta", 11.5f, BRAND_GREEN, U.BOLD);
        save.setBackground(U.round(0xFFE6F4EC, dp(10)));
        save.setPadding(dp(8), dp(3), dp(8), dp(3));
        hr.addView(save);
        s.addView(hr);
        TextView sub = U.text(this, "Khali wapas aa rahi taxi, seat ya poori cab", 13, SUB, U.REGULAR);
        sub.setPadding(0, dp(2), 0, dp(14));
        s.addView(sub);
        s.addView(whereBox("Ahmedabad", "Bhuj"));
        LinearLayout opts = U.row(this);
        opts.setPadding(0, dp(12), 0, 0);
        String[] o = {"📅  Aaj", "Kal", "Sun 7", "👤  1 seat"};
        for (int i = 0; i < o.length; i++) opts.addView(chip(o[i], i == 0), U.lpm(this, -2, -2, 0, 0, 8, 0));
        s.addView(hs(opts));
        TextView rec = U.text(this, "Recent aur popular", 13, SUB, U.BOLD);
        rec.setPadding(0, dp(20), 0, dp(2));
        s.addView(rec);
        String[][] routes = {{"Ahmedabad → Bhuj", "4 cabs aaj · ₹750 se"}, {"Bhuj → Ahmedabad", "6 cabs aaj · ₹700 se"}, {"Rajkot → Bhuj", "2 cabs aaj · ₹650 se"}};
        for (int i = 0; i < routes.length; i++) {
            if (i > 0) s.addView(divider());
            s.addView(listRow(i == 0 ? R.drawable.ic_calendar : R.drawable.ic_place, routes[i][0], routes[i][1]));
        }
        LinearLayout d = U.row(this);
        d.setGravity(Gravity.CENTER_VERTICAL);
        d.setBackground(U.round(BLACK, dp(18)));
        d.setPadding(dp(16), dp(14), dp(14), dp(14));
        LinearLayout dt = U.col(this);
        dt.addView(U.text(this, "Driver ho? Khali wapsi me kamao", 14.5f, Color.WHITE, U.BOLD));
        dt.addView(U.text(this, "Register free · Koi commission nahi", 12, 0xB3FFFFFF, U.REGULAR));
        d.addView(dt, new LinearLayout.LayoutParams(0, -2, 1));
        TextView go = U.text(this, "Join", 13, BLACK, U.BOLD);
        go.setBackground(U.round(Color.WHITE, dp(16)));
        go.setPadding(dp(14), dp(7), dp(14), dp(7));
        d.addView(go);
        s.addView(d, U.lpm(this, -1, -2, 0, 18, 0, 0));
        bottomButton("Cab dhundo", null);
    }

    // ---------------- 2. results ----------------

    void results() {
        LinearLayout s = mapPage(230);
        LinearLayout hr = U.row(this);
        hr.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout ht = U.col(this);
        ht.addView(h("Cab chuno", 21));
        ht.addView(U.text(this, "Ahmedabad → Bhuj · Sat 6 Dec · 4 cabs", 12.5f, SUB, U.MEDIUM));
        hr.addView(ht, new LinearLayout.LayoutParams(0, -2, 1));
        TextView f = U.text(this, "Filter", 12.5f, BLACK, U.BOLD);
        f.setBackground(U.round(FIELD, dp(14)));
        f.setPadding(dp(12), dp(6), dp(12), dp(6));
        hr.addView(f);
        s.addView(hr);
        LinearLayout seg = U.row(this);
        seg.setBackground(U.round(FIELD, dp(14)));
        seg.setPadding(dp(4), dp(4), dp(4), dp(4));
        String[] sg = {"Seat", "Poori cab"};
        for (int i = 0; i < 2; i++) {
            TextView t = U.text(this, sg[i], 13.5f, i == 0 ? BLACK : SUB, U.BOLD);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, dp(8), 0, dp(8));
            if (i == 0) { t.setBackground(U.round(Color.WHITE, dp(11))); t.setElevation(dp(1)); }
            seg.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        }
        s.addView(seg, U.lpm(this, -1, -2, 0, 12, 0, 6));
        for (int i = 0; i < SAMPLE.length; i++) s.addView(rideRow(SAMPLE[i], i == 0, i == 1 ? "Jaldi pahunche" : i == 3 ? "Sabse sasta" : null));
        TextView note = U.text(this, "Daam driver tay karta hai. Call pe seat pakki karo.", 11.5f, SUB, U.REGULAR);
        note.setGravity(Gravity.CENTER);
        note.setPadding(0, dp(12), 0, dp(60));
        s.addView(note);
        selectedBar(SAMPLE[0]);
    }

    View rideRow(String[] r, boolean on, String tag) {
        LinearLayout row = U.row(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setBackground(on ? U.roundStroke(Color.WHITE, dp(16), dp(2), BLACK) : U.ripple(U.round(Color.WHITE, dp(16)), 0x14000000));
        row.setPadding(dp(10), dp(12), dp(12), dp(12));
        row.addView(carThumb(56, on ? BLACK : 0xFF4B5563));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        LinearLayout nm = U.row(this);
        nm.setGravity(Gravity.CENTER_VERTICAL);
        nm.addView(U.text(this, r[2], 15.5f, BLACK, U.BOLD));
        TextView sc = U.text(this, "👤" + r[4], 12, SUB, U.BOLD);
        sc.setPadding(dp(6), 0, 0, 0);
        nm.addView(sc);
        t.addView(nm);
        t.addView(U.text(this, r[0] + "  →  " + r[1], 12.5f, 0xFF374151, U.MEDIUM));
        LinearLayout meta = U.row(this);
        meta.setGravity(Gravity.CENTER_VERTICAL);
        meta.setPadding(0, dp(3), 0, 0);
        meta.addView(U.text(this, r[3] + " · ★ " + r[8], 11.5f, SUB, U.REGULAR));
        if (tag != null) {
            TextView tg = U.text(this, tag, 10.5f, Color.WHITE, U.BOLD);
            tg.setBackground(U.round(tag.contains("sasta") ? BRAND_GREEN : 0xFF2563EB, dp(6)));
            tg.setPadding(dp(6), dp(1), dp(6), dp(1));
            meta.addView(tg, U.lpm(this, -2, -2, 6, 0, 0, 0));
        }
        t.addView(meta);
        row.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout p = U.col(this);
        p.setGravity(Gravity.END);
        p.addView(U.text(this, r[5], 17, BLACK, U.BOLD));
        p.addView(U.text(this, "per seat", 10.5f, SUB, U.MEDIUM));
        row.addView(p);
        row.setLayoutParams(U.lpm(this, -1, -2, 0, 6, 0, 0));
        return row;
    }

    void selectedBar(String[] r) {
        LinearLayout bar = U.col(this);
        bar.setBackgroundColor(Color.WHITE);
        bar.setElevation(dp(14));
        bar.setPadding(dp(18), dp(12), dp(18), dp(18));
        LinearLayout dr = U.row(this);
        dr.setGravity(Gravity.CENTER_VERTICAL);
        TextView av = U.text(this, r[7].substring(0, 1), 15, Color.WHITE, U.BOLD);
        av.setGravity(Gravity.CENTER);
        av.setBackground(U.round(BRAND_GREEN, dp(18)));
        dr.addView(av, new LinearLayout.LayoutParams(dp(36), dp(36)));
        LinearLayout dn = U.col(this);
        dn.setPadding(dp(10), 0, 0, 0);
        LinearLayout nm = U.row(this);
        nm.setGravity(Gravity.CENTER_VERTICAL);
        nm.addView(U.text(this, r[7], 14, BLACK, U.BOLD));
        TextView ver = U.text(this, "✓", 9, Color.WHITE, U.BOLD);
        ver.setGravity(Gravity.CENTER);
        ver.setBackground(U.round(0xFF2563EB, dp(7)));
        nm.addView(ver, U.lpm(this, dp(14), dp(14), 5, 0, 0, 0));
        dn.addView(nm);
        dn.addView(U.text(this, "GJ 12 •• 4521 · " + r[9] + " trips", 11.5f, SUB, U.MEDIUM));
        dr.addView(dn, new LinearLayout.LayoutParams(0, -2, 1));
        FrameLayout wa = new FrameLayout(this);
        wa.setBackground(U.round(U.WA, dp(20)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(20), dp(20));
        ip.gravity = Gravity.CENTER;
        wa.addView(U.icon(this, R.drawable.ic_chat, Color.WHITE, 20), ip);
        dr.addView(wa, new LinearLayout.LayoutParams(dp(40), dp(40)));
        bar.addView(dr, U.lpm(this, -1, -2, 0, 0, 0, 10));
        LinearLayout b = U.row(this);
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setBackground(U.ripple(U.round(BLACK, dp(14)), 0x33FFFFFF));
        b.setPadding(dp(20), dp(16), dp(20), dp(16));
        b.addView(U.icon(this, R.drawable.ic_call, Color.WHITE, 18));
        TextView t = U.text(this, "Call karke seat book karo", 16, Color.WHITE, U.BOLD);
        t.setPadding(dp(10), 0, 0, 0);
        b.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        b.addView(U.text(this, r[5], 16, Color.WHITE, U.BOLD));
        bar.addView(b);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-1, -2);
        lp.gravity = Gravity.BOTTOM;
        root.addView(bar, lp);
    }

    // ---------------- 3. driver registration ----------------

    void register() {
        LinearLayout s = plainPage("Driver bano", "Ek baar register karo. Phir har khali trip 1 minute me daalo.");
        s.addView(steps(0), U.lpm(this, -1, -2, 0, 8, 0, 6));
        s.addView(input("Poora naam", "Imran Khan", 0));
        s.addView(input("Mobile (WhatsApp)", "98250 12345", R.drawable.ic_call));
        LinearLayout r = U.row(this);
        r.addView(input("Gaadi", "Maruti Ertiga", 0), new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(new View(this), new LinearLayout.LayoutParams(dp(10), 1));
        r.addView(input("Number", "GJ 12 AB 4521", 0), new LinearLayout.LayoutParams(0, -2, 1));
        s.addView(r);
        s.addView(label("Gaadi type"));
        LinearLayout ty = U.row(this);
        String[][] types = {{"Sedan", "4 seats"}, {"SUV", "6 seats"}, {"Premium", "Innova"}};
        for (int i = 0; i < types.length; i++) {
            LinearLayout c = U.col(this);
            c.setGravity(Gravity.CENTER_HORIZONTAL);
            c.setBackground(i == 1 ? U.roundStroke(Color.WHITE, dp(14), dp(2), BLACK) : U.round(FIELD, dp(14)));
            c.setPadding(0, dp(10), 0, dp(10));
            c.addView(U.icon(this, R.drawable.ic_car, i == 1 ? BLACK : 0xFF6B7280, 24));
            TextView n = U.text(this, types[i][0], 13.5f, BLACK, U.BOLD);
            n.setGravity(Gravity.CENTER);
            n.setPadding(0, dp(4), 0, 0);
            c.addView(n);
            TextView n2 = U.text(this, types[i][1], 11, SUB, U.MEDIUM);
            n2.setGravity(Gravity.CENTER);
            c.addView(n2);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.leftMargin = dp(8);
            ty.addView(c, lp);
        }
        s.addView(ty);
        s.addView(label("Documents"));
        String[][] docs = {{"Driving license", "Photo upload karo", ""}, {"RC book", "Photo upload karo", ""}, {"Gaadi ki photo", "Added", "1"}};
        LinearLayout dl = U.col(this);
        dl.setBackground(U.round(FIELD, dp(16)));
        dl.setPadding(dp(14), dp(2), dp(14), dp(2));
        for (int i = 0; i < docs.length; i++) {
            if (i > 0) { View v = new View(this); v.setBackgroundColor(0xFFE3E6E1); dl.addView(v, new LinearLayout.LayoutParams(-1, 1)); }
            LinearLayout row = U.row(this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, dp(12), 0, dp(12));
            boolean done = docs[i][2].length() > 0;
            LinearLayout tx = U.col(this);
            tx.addView(U.text(this, docs[i][0], 14.5f, BLACK, U.BOLD));
            tx.addView(U.text(this, docs[i][1], 12, done ? BRAND_GREEN : SUB, U.MEDIUM));
            row.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
            TextView a = U.text(this, done ? "✓" : "+", 16, done ? Color.WHITE : BLACK, U.BOLD);
            a.setGravity(Gravity.CENTER);
            a.setBackground(done ? U.round(BRAND_GREEN, dp(16)) : U.round(Color.WHITE, dp(16)));
            row.addView(a, new LinearLayout.LayoutParams(dp(32), dp(32)));
            dl.addView(row);
        }
        s.addView(dl);
        LinearLayout perks = U.row(this);
        perks.setPadding(0, dp(18), 0, 0);
        String[][] pk = {{"0%", "Commission"}, {"Direct", "Savari ki call"}, {"✓", "Verified badge"}};
        for (String[] p : pk) {
            LinearLayout c = U.col(this);
            c.setGravity(Gravity.CENTER_HORIZONTAL);
            TextView a = U.text(this, p[0], 17, BRAND_GREEN, U.BOLD);
            a.setGravity(Gravity.CENTER);
            c.addView(a);
            TextView b = U.text(this, p[1], 11.5f, SUB, U.MEDIUM);
            b.setGravity(Gravity.CENTER);
            c.addView(b);
            perks.addView(c, new LinearLayout.LayoutParams(0, -2, 1));
        }
        s.addView(perks);
        TextView note = U.text(this, "Office 24 ghante me verify karega. Aapka number sirf savari ko dikhega.", 11.5f, SUB, U.REGULAR);
        note.setGravity(Gravity.CENTER);
        note.setPadding(dp(10), dp(14), dp(10), 0);
        s.addView(note);
        bottomButton("Register karo", "→");
    }

    View steps(int at) {
        LinearLayout st = U.row(this);
        String[] names = {"Driver", "Gaadi", "Trip"};
        for (int i = 0; i < 3; i++) {
            View bar = new View(this);
            bar.setBackground(U.round(i <= at ? BLACK : 0xFFE3E6E1, dp(2)));
            LinearLayout c = U.col(this);
            c.addView(bar, new LinearLayout.LayoutParams(-1, dp(4)));
            TextView n = U.text(this, names[i], 11.5f, i <= at ? BLACK : SUB, U.BOLD);
            n.setPadding(0, dp(5), 0, 0);
            c.addView(n);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.leftMargin = dp(6);
            st.addView(c, lp);
        }
        return st;
    }

    TextView label(String t) {
        TextView l = U.text(this, t, 13, BLACK, U.BOLD);
        l.setPadding(0, dp(16), 0, dp(8));
        return l;
    }

    View input(String label, String value, int icon) {
        LinearLayout c = U.col(this);
        c.setPadding(0, dp(10), 0, 0);
        LinearLayout b = U.row(this);
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setBackground(U.round(FIELD, dp(14)));
        b.setPadding(dp(14), dp(8), dp(12), dp(9));
        LinearLayout tx = U.col(this);
        tx.addView(U.text(this, label, 11, SUB, U.MEDIUM));
        tx.addView(U.text(this, value, 15.5f, BLACK, U.BOLD));
        b.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        if (icon != 0) b.addView(U.icon(this, icon, BLACK, 18));
        c.addView(b);
        return c;
    }

    // ---------------- 4. driver posts a trip ----------------

    void driver() {
        LinearLayout s = mapPage(210);
        LinearLayout hr = U.row(this);
        hr.setGravity(Gravity.CENTER_VERTICAL);
        hr.addView(h("Trip daalo", 22), new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout me = U.row(this);
        me.setGravity(Gravity.CENTER_VERTICAL);
        me.setBackground(U.round(FIELD, dp(16)));
        me.setPadding(dp(4), dp(4), dp(10), dp(4));
        TextView av = U.text(this, "I", 12, Color.WHITE, U.BOLD);
        av.setGravity(Gravity.CENTER);
        av.setBackground(U.round(BRAND_GREEN, dp(12)));
        me.addView(av, new LinearLayout.LayoutParams(dp(24), dp(24)));
        TextView mn = U.text(this, "Ertiga ✓", 12, BLACK, U.BOLD);
        mn.setPadding(dp(6), 0, 0, 0);
        me.addView(mn);
        hr.addView(me);
        s.addView(hr);
        TextView sub = U.text(this, "Khali wapsi ki trip, savari seedha call karegi", 13, SUB, U.REGULAR);
        sub.setPadding(0, dp(2), 0, dp(12));
        s.addView(sub);
        s.addView(whereBox("Ahmedabad", "Bhuj"));
        LinearLayout r = U.row(this);
        r.addView(input("Date", "Sat, 6 Dec", R.drawable.ic_calendar), new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(new View(this), new LinearLayout.LayoutParams(dp(10), 1));
        r.addView(input("Nikalne ka time", "6:00 AM", 0), new LinearLayout.LayoutParams(0, -2, 1));
        s.addView(r);
        s.addView(label("Khali seats"));
        LinearLayout seats = U.row(this);
        for (int i = 1; i <= 6; i++) {
            TextView t = U.text(this, String.valueOf(i), 15, i == 4 ? Color.WHITE : BLACK, U.BOLD);
            t.setGravity(Gravity.CENTER);
            t.setBackground(i == 4 ? U.round(BLACK, dp(22)) : U.round(FIELD, dp(22)));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(44), dp(44));
            if (i > 1) lp.leftMargin = dp(8);
            seats.addView(t, lp);
        }
        s.addView(seats);
        LinearLayout pr = U.row(this);
        pr.addView(input("Ek seat", "₹ 900", 0), new LinearLayout.LayoutParams(0, -2, 1));
        pr.addView(new View(this), new LinearLayout.LayoutParams(dp(10), 1));
        pr.addView(input("Poori cab", "₹ 3,800", 0), new LinearLayout.LayoutParams(0, -2, 1));
        s.addView(pr);
        s.addView(input("Raste me (optional)", "Bavla, Malia, Bhachau", R.drawable.ic_place));
        TextView mt = U.text(this, "Meri trips", 13, SUB, U.BOLD);
        mt.setPadding(0, dp(20), 0, dp(4));
        s.addView(mt);
        LinearLayout t = U.row(this);
        t.setGravity(Gravity.CENTER_VERTICAL);
        t.setPadding(0, dp(8), 0, dp(8));
        LinearLayout tx = U.col(this);
        tx.addView(U.text(this, "Bhuj → Ahmedabad", 15, BLACK, U.BOLD));
        tx.addView(U.text(this, "Aaj 3:00 PM · 2 seats baaki · 3 calls", 12, SUB, U.MEDIUM));
        t.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        TextView live = U.text(this, "● Live", 11.5f, BRAND_GREEN, U.BOLD);
        live.setBackground(U.round(0xFFE6F4EC, dp(10)));
        live.setPadding(dp(8), dp(3), dp(8), dp(3));
        t.addView(live);
        s.addView(t);
        bottomButton("Trip post karo", "₹900/seat");
    }

    // ---------------- stylised map ----------------

    /** Light map with roads, sea and the Ahmedabad → Bhuj route (illustration, not real map tiles). */
    static class MapView extends View {
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        MapView(Context c) { super(c); }

        float d(float v) { return v * getResources().getDisplayMetrics().density; }

        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), h = getHeight();
            c.drawColor(0xFFEDEFEA);
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xFFCFE3EE);
            Path sea = new Path();
            sea.moveTo(0, h * 0.62f);
            sea.cubicTo(w * 0.18f, h * 0.55f, w * 0.26f, h * 0.78f, w * 0.42f, h * 0.74f);
            sea.cubicTo(w * 0.52f, h * 0.72f, w * 0.5f, h, w * 0.5f, h);
            sea.lineTo(0, h);
            sea.close();
            c.drawPath(sea, p);
            p.setColor(0xFFDDEBD9);
            c.drawRoundRect(new RectF(w * 0.62f, h * 0.12f, w * 0.8f, h * 0.3f), d(10), d(10), p);
            c.drawRoundRect(new RectF(w * 0.08f, h * 0.14f, w * 0.22f, h * 0.26f), d(10), d(10), p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setColor(0xFFF8F9F6);
            p.setStrokeWidth(d(2.5f));
            for (int i = 1; i < 9; i++) c.drawLine(w * i / 9f, 0, w * i / 9f + d(30), h, p);
            p.setColor(Color.WHITE);
            p.setStrokeWidth(d(6));
            float[][] roads = {{0, .3f, 1, .22f}, {.1f, 0, .3f, 1}, {.55f, 0, .7f, 1}, {0, .5f, 1, .58f}, {.85f, 0, .9f, 1}, {.35f, 0, .45f, .6f}};
            for (float[] r : roads) c.drawLine(w * r[0], h * r[1], w * r[2], h * r[3], p);
            float ax = w * 0.8f, ay = h * 0.7f, bx = w * 0.2f, by = h * 0.4f;
            Path r = new Path();
            r.moveTo(ax, ay);
            r.cubicTo(w * 0.62f, h * 0.86f, w * 0.48f, h * 0.38f, w * 0.36f, h * 0.46f);
            r.cubicTo(w * 0.3f, h * 0.5f, w * 0.26f, h * 0.4f, bx, by);
            p.setColor(0x33000000);
            p.setStrokeWidth(d(8));
            c.drawPath(r, p);
            p.setColor(0xFF0B0F0D);
            p.setStrokeWidth(d(4.5f));
            c.drawPath(r, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xFF0B0F0D);
            c.drawCircle(ax, ay, d(9), p);
            p.setColor(Color.WHITE);
            c.drawCircle(ax, ay, d(3.5f), p);
            p.setColor(0xFF0B0F0D);
            c.drawRect(bx - d(8), by - d(8), bx + d(8), by + d(8), p);
            p.setColor(Color.WHITE);
            c.drawRect(bx - d(3), by - d(3), bx + d(3), by + d(3), p);
            label(c, "Ahmedabad", ax, ay - d(42));
            label(c, "Bhuj · 6h 30m", bx, by - d(40) < d(60) ? by + d(14) : by - d(40));
            car(c, w * 0.52f, h * 0.64f);
            car(c, w * 0.33f, h * 0.47f);
        }

        void label(Canvas c, String s, float x, float y) {
            Paint t = new Paint(Paint.ANTI_ALIAS_FLAG);
            t.setTextSize(d(12.5f));
            t.setTypeface(U.BOLD);
            float tw = t.measureText(s);
            float l = Math.max(d(8), Math.min(x - tw / 2 - d(10), getWidth() - tw - d(28)));
            RectF box = new RectF(l, y, l + tw + d(20), y + d(26));
            Paint b = new Paint(Paint.ANTI_ALIAS_FLAG);
            b.setColor(0x26000000);
            c.drawRoundRect(new RectF(box.left, box.top + d(2), box.right, box.bottom + d(2)), d(8), d(8), b);
            b.setColor(Color.WHITE);
            c.drawRoundRect(box, d(8), d(8), b);
            t.setColor(0xFF0B0F0D);
            c.drawText(s, box.left + d(10), box.top + d(17.5f), t);
        }

        void car(Canvas c, float x, float y) {
            Paint b = new Paint(Paint.ANTI_ALIAS_FLAG);
            b.setColor(0x33000000);
            c.drawRoundRect(new RectF(x - d(7), y - d(9), x + d(7), y + d(13)), d(4), d(4), b);
            b.setColor(Color.WHITE);
            c.drawRoundRect(new RectF(x - d(7), y - d(11), x + d(7), y + d(11)), d(4), d(4), b);
            b.setColor(0xFF0B0F0D);
            c.drawRoundRect(new RectF(x - d(5), y - d(6), x + d(5), y + d(1)), d(2), d(2), b);
        }
    }
}
