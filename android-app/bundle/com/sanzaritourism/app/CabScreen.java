package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/**
 * One way cab (design, compact green): riders search a route and see taxis already going that way;
 * drivers register and post their one way trip.
 */
public class CabScreen extends Screen {
    static final int SAFFRON = MainScreen.SAFFRON, BRAND_GREEN = MainScreen.BRAND_GREEN;
    static final int LINE = 0xFFE6E9E4, FIELD = 0xFFF6F7F5, GREEN_SOFT = 0xFFE8F3EC, INK2 = 0xFF374151;
    static final String[][] POPULAR = {{"Ahmedabad", "Bhuj", "4", "₹750"}, {"Bhuj", "Ahmedabad", "6", "₹700"}, {"Rajkot", "Bhuj", "3", "₹650"}, {"Gandhidham", "Ahmedabad", "5", "₹700"}, {"Bhuj", "Vadodara", "2", "₹1,100"}};
    /** time, arrive, car, type, seats left, price/seat, full cab, driver, rating, via, trips, bags, car no, pickup */
    static final String[][] SAMPLE = {
            {"6:00 AM", "12:30 PM", "Maruti Ertiga", "SUV", "4", "₹900", "₹3,800", "Imran Khan", "4.9", "Bavla · Malia · Bhachau", "212", "4", "GJ 12 •• 4521", "Paldi"},
            {"9:30 AM", "4:00 PM", "Innova Crysta", "Premium", "2", "₹1,200", "₹5,500", "Rameshbhai Ahir", "4.8", "Bavla · Malia", "148", "5", "GJ 12 •• 7710", "Iskcon"},
            {"2:00 PM", "8:15 PM", "Swift Dzire", "Sedan", "3", "₹800", "₹3,000", "Hitesh Patel", "4.7", "Surendranagar · Malia", "96", "2", "GJ 01 •• 3388", "Naroda"},
            {"10:30 PM", "5:00 AM", "Maruti Ertiga", "SUV", "6", "₹750", "₹3,600", "Salim Sumra", "4.9", "Bavla · Bhachau", "301", "4", "GJ 12 •• 9054", "Geeta Mandir"},
    };
    static final String[] BADGES = {"Sabse pehle", "Top rated", "", "Sabse sasta"};

    String mode;
    LinearLayout page, form;
    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        mode = getIntent().getStringExtra("mode");
        if (mode == null) mode = "search";
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        page = U.col(this);
        page.setPadding(0, 0, 0, dp(32));
        sv.addView(page);
        setContentView(sv);
        if ("results".equals(mode)) results();
        else if ("driver".equals(mode)) driver();
        else if ("register".equals(mode)) register();
        else search();
    }

    // ---------- shared ----------

    LinearLayout header(String kicker, String title, String sub, int bottomPad) {
        LinearLayout head = U.col(this);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{BRAND_GREEN, 0xFF035E43});
        g.setCornerRadii(new float[]{0, 0, 0, 0, dp(24), dp(24), dp(24), dp(24)});
        head.setBackground(g);
        head.setPadding(dp(16), dp(12), dp(16), dp(bottomPad));
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(0x26FFFFFF, dp(18)), 0x33FFFFFF));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(20), dp(20));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, Color.WHITE, 20), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        top.addView(back, new LinearLayout.LayoutParams(dp(36), dp(36)));
        LinearLayout tt = U.col(this);
        tt.setPadding(dp(12), 0, dp(8), 0);
        tt.addView(U.text(this, title, 19, Color.WHITE, U.BOLD));
        if (sub != null) tt.addView(U.text(this, sub, 12, 0xD9FFFFFF, U.MEDIUM));
        top.addView(tt, new LinearLayout.LayoutParams(0, -2, 1));
        if (kicker != null) {
            TextView k = U.text(this, kicker, 11, Color.WHITE, U.BOLD);
            k.setBackground(U.round(0x2EFFFFFF, dp(12)));
            k.setPadding(dp(9), dp(4), dp(9), dp(4));
            top.addView(k);
        }
        head.addView(top);
        page.addView(head);
        return head;
    }

    LinearLayout overlapCard(int overlap) {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(20)));
        c.setElevation(dp(5));
        c.setPadding(dp(14), dp(14), dp(14), dp(14));
        LinearLayout.LayoutParams lp = U.lpm(this, -1, -2, 14, 0, 14, 0);
        lp.topMargin = -dp(overlap);
        page.addView(c, lp);
        return c;
    }

    TextView pill(String s, boolean on) {
        TextView t = U.text(this, s, 12, on ? Color.WHITE : U.INK, U.BOLD);
        t.setSingleLine(true);
        t.setBackground(on ? U.round(BRAND_GREEN, dp(16)) : U.ripple(U.roundStroke(Color.WHITE, dp(16), dp(1), LINE), 0x22035E43));
        t.setPadding(dp(12), dp(6), dp(12), dp(6));
        return t;
    }

    TextView tag(String s, int bg, int fg) {
        TextView t = U.text(this, s, 10, fg, U.BOLD);
        t.setSingleLine(true);
        t.setBackground(U.round(bg, dp(6)));
        t.setPadding(dp(6), dp(1), dp(6), dp(2));
        return t;
    }

    HorizontalScrollView hs(LinearLayout row) {
        HorizontalScrollView h = new HorizontalScrollView(this);
        h.setHorizontalScrollBarEnabled(false);
        h.setClipToPadding(false);
        h.addView(row);
        return h;
    }

    TextView sectionTitle(String t, String right) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(dp(18), dp(18), dp(18), dp(8));
        r.addView(U.text(this, t, 15, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        if (right != null) r.addView(U.text(this, right, 12, BRAND_GREEN, U.BOLD));
        page.addView(r);
        return null;
    }

    View routeBlock(String from, String fromSub, String to, String toSub) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setBackground(U.round(FIELD, dp(14)));
        r.setPadding(dp(12), dp(10), dp(10), dp(10));
        LinearLayout rail = U.col(this);
        rail.setGravity(Gravity.CENTER_HORIZONTAL);
        View d1 = new View(this);
        d1.setBackground(U.roundStroke(Color.WHITE, dp(5), dp(3), BRAND_GREEN));
        rail.addView(d1, new LinearLayout.LayoutParams(dp(10), dp(10)));
        View ln = new View(this);
        ln.setBackgroundColor(0xFFCFDCD3);
        rail.addView(ln, U.lpm(this, dp(2), dp(30), 0, 2, 0, 2));
        View d2 = new View(this);
        d2.setBackground(U.round(SAFFRON, dp(5)));
        rail.addView(d2, new LinearLayout.LayoutParams(dp(10), dp(10)));
        r.addView(rail, new LinearLayout.LayoutParams(dp(14), -2));
        LinearLayout f = U.col(this);
        f.setPadding(dp(10), 0, 0, 0);
        f.addView(place(from, fromSub));
        View sep = new View(this);
        sep.setBackgroundColor(LINE);
        f.addView(sep, U.lpm(this, -1, 1, 0, 6, 0, 6));
        f.addView(place(to, toSub));
        r.addView(f, new LinearLayout.LayoutParams(0, -2, 1));
        TextView swap = U.text(this, "⇅", 17, BRAND_GREEN, U.BOLD);
        swap.setGravity(Gravity.CENTER);
        swap.setBackground(U.roundStroke(Color.WHITE, dp(17), dp(1), 0xFFCFE3D6));
        r.addView(swap, U.lpm(this, dp(34), dp(34), 8, 0, 0, 0));
        return r;
    }

    View place(String city, String sub) {
        LinearLayout p = U.row(this);
        p.setGravity(Gravity.CENTER_VERTICAL);
        p.addView(U.text(this, city, 15.5f, U.INK, U.BOLD));
        if (sub != null) p.addView(U.text(this, "  " + sub, 11.5f, U.MUTED, U.MEDIUM));
        return p;
    }

    // ---------- 1. search ----------

    void search() {
        header("Aadhe daam", "One way cab", "Wapas ja rahi taxi me seat ya poori cab", 52);
        LinearLayout c = overlapCard(38);
        c.addView(routeBlock("Ahmedabad", "Paldi, Iskcon...", "Bhuj", "Bus stand, Mirzapar..."));
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(0, dp(10), 0, 0);
        String[] ds = {"Aaj", "Kal", "Mon 7"};
        for (int i = 0; i < ds.length; i++) r.addView(pill(ds[i], i == 0), U.lpm(this, -2, -2, 0, 0, 6, 0));
        TextView cal = pill("📅", false);
        r.addView(cal);
        r.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        TextView ppl = U.text(this, "👤 1 ▾", 12.5f, U.INK, U.BOLD);
        ppl.setBackground(U.round(FIELD, dp(16)));
        ppl.setPadding(dp(10), dp(6), dp(10), dp(6));
        r.addView(ppl);
        c.addView(r);
        LinearLayout seg = U.row(this);
        seg.setBackground(U.round(0xFFF0F2EE, dp(12)));
        seg.setPadding(dp(3), dp(3), dp(3), dp(3));
        String[][] sg = {{"Seat chahiye", "₹700 se"}, {"Poori cab", "₹3,000 se"}};
        for (int i = 0; i < 2; i++) {
            LinearLayout t = U.col(this);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, dp(6), 0, dp(6));
            TextView a = U.text(this, sg[i][0], 13, i == 0 ? BRAND_GREEN : U.MUTED, U.BOLD);
            a.setGravity(Gravity.CENTER);
            t.addView(a, new LinearLayout.LayoutParams(-1, -2));
            TextView b = U.text(this, sg[i][1], 10.5f, U.MUTED, U.MEDIUM);
            b.setGravity(Gravity.CENTER);
            t.addView(b, new LinearLayout.LayoutParams(-1, -2));
            if (i == 0) { t.setBackground(U.round(Color.WHITE, dp(10))); t.setElevation(dp(1)); }
            seg.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        }
        c.addView(seg, U.lpm(this, -1, -2, 0, 10, 0, 0));
        TextView go = U.button(this, "Cab dhundo", SAFFRON, Color.WHITE, R.drawable.ic_car);
        c.addView(go, U.lpm(this, -1, -2, 0, 12, 0, 0));
        LinearLayout trust = U.row(this);
        trust.setGravity(Gravity.CENTER);
        trust.setPadding(0, dp(10), 0, 0);
        String[] tr = {"✓ Verified drivers", "📞 Seedha call", "₹0 commission"};
        for (int i = 0; i < tr.length; i++) trust.addView(U.text(this, tr[i] + (i < 2 ? "   " : ""), 10.5f, INK2, U.BOLD));
        c.addView(trust);

        sectionTitle("Popular routes", "Sab dekho");
        LinearLayout pr = U.row(this);
        pr.setPadding(dp(14), 0, dp(8), 0);
        for (String[] p : POPULAR) {
            LinearLayout m = U.col(this);
            m.setBackground(U.ripple(U.round(Color.WHITE, dp(16)), 0x22035E43));
            U.soft(m);
            m.setPadding(dp(12), dp(10), dp(12), dp(10));
            m.addView(U.text(this, p[0], 13, U.INK, U.BOLD));
            m.addView(U.text(this, "→ " + p[1], 13, U.INK, U.BOLD));
            LinearLayout b = U.row(this);
            b.setGravity(Gravity.CENTER_VERTICAL);
            b.setPadding(0, dp(6), 0, 0);
            b.addView(tag(p[2] + " cabs aaj", GREEN_SOFT, BRAND_GREEN));
            b.addView(U.text(this, "  " + p[3], 11.5f, SAFFRON, U.BOLD));
            m.addView(b);
            pr.addView(m, U.lpm(this, -2, -2, 0, 2, 8, 6));
        }
        page.addView(hs(pr));

        sectionTitle("Aaj nikal rahi cabs", "Ahmedabad → Bhuj");
        for (int i = 0; i < 2; i++) page.addView(cabCard(SAMPLE[i], i), U.lpm(this, -1, -2, 14, 0, 14, 10));

        page.addView(driverCta(), U.lpm(this, -1, -2, 14, 6, 14, 0));
    }

    View driverCta() {
        LinearLayout c = U.row(this);
        c.setGravity(Gravity.CENTER_VERTICAL);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{0xFFFFF4E8, 0xFFFDE3C8});
        g.setCornerRadius(dp(18));
        c.setBackground(g);
        c.setPadding(dp(12), dp(12), dp(12), dp(12));
        FrameLayout ic = new FrameLayout(this);
        ic.setBackground(U.round(Color.WHITE, dp(14)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, R.drawable.ic_car, SAFFRON, 22), ip);
        c.addView(ic, new LinearLayout.LayoutParams(dp(42), dp(42)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        t.addView(U.text(this, "Taxi driver ho?", 14.5f, 0xFF7A3C03, U.BOLD));
        t.addView(U.text(this, "Khali wapsi ki trip daalo, free", 12, 0xFF9A4A04, U.MEDIUM));
        c.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        TextView j = U.text(this, "Join", 12.5f, Color.WHITE, U.BOLD);
        j.setBackground(U.round(SAFFRON, dp(14)));
        j.setPadding(dp(14), dp(7), dp(14), dp(7));
        c.addView(j);
        return c;
    }

    // ---------- 2. results ----------

    void results() {
        header("Sat 6 Dec", "Ahmedabad → Bhuj", "4 cabs · 330 km · ~6.5 ghante", 16);
        LinearLayout f = U.row(this);
        f.setPadding(dp(14), dp(12), dp(8), dp(2));
        String[] fl = {"Sab 4", "Subah 2", "Dopahar 1", "Raat 1", "SUV", "Sedan", "Premium"};
        for (int i = 0; i < fl.length; i++) f.addView(pill(fl[i], i == 0), U.lpm(this, -2, -2, 0, 0, 6, 0));
        page.addView(hs(f));
        LinearLayout sort = U.row(this);
        sort.setGravity(Gravity.CENTER_VERTICAL);
        sort.setPadding(dp(18), dp(8), dp(18), dp(8));
        sort.addView(U.text(this, "4 cabs · 15 seats khali", 12, INK2, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        sort.addView(U.text(this, "⇅ Jaldi pehle", 12, BRAND_GREEN, U.BOLD));
        page.addView(sort);
        for (int i = 0; i < SAMPLE.length; i++) page.addView(cabCard(SAMPLE[i], i), U.lpm(this, -1, -2, 14, 0, 14, 10));
        TextView note = U.text(this, "Daam driver tay karta hai. Seat pakki karne se pehle driver se call pe baat kar lo.", 11.5f, U.MUTED, U.REGULAR);
        note.setGravity(Gravity.CENTER);
        note.setPadding(dp(28), dp(4), dp(28), 0);
        page.addView(note);
    }

    View cabCard(String[] s, int idx) {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(18)));
        U.soft(c);
        c.setPadding(dp(14), dp(12), dp(14), dp(10));
        // row 1: times + price
        LinearLayout tr = U.row(this);
        tr.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout tl = U.col(this);
        LinearLayout times = U.row(this);
        times.setGravity(Gravity.CENTER_VERTICAL);
        times.addView(U.text(this, s[0], 16, U.INK, U.BOLD));
        LinearLayout mid = U.col(this);
        mid.setGravity(Gravity.CENTER_HORIZONTAL);
        TextView dur = U.text(this, "6h 30m", 9.5f, U.MUTED, U.BOLD);
        dur.setGravity(Gravity.CENTER);
        mid.addView(dur, new LinearLayout.LayoutParams(-1, -2));
        View ln = new View(this);
        ln.setBackgroundColor(0xFFCFDCD3);
        mid.addView(ln, new LinearLayout.LayoutParams(-1, dp(2)));
        times.addView(mid, U.lpm(this, dp(52), -2, 8, 0, 8, 0));
        times.addView(U.text(this, s[1], 16, U.INK, U.BOLD));
        tl.addView(times);
        tl.addView(U.text(this, "Pickup: " + s[13] + ", Ahmedabad", 11.5f, U.MUTED, U.MEDIUM));
        tr.addView(tl, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout pr = U.col(this);
        pr.setGravity(Gravity.END);
        LinearLayout pp = U.row(this);
        pp.setGravity(Gravity.BOTTOM);
        pp.addView(U.text(this, s[5], 18, BRAND_GREEN, U.BOLD));
        pp.addView(U.text(this, "/seat", 10.5f, U.MUTED, U.MEDIUM), U.lpm(this, -2, -2, 2, 0, 0, 2));
        pr.addView(pp);
        pr.addView(U.text(this, "Cab " + s[6], 11, U.MUTED, U.MEDIUM));
        tr.addView(pr);
        c.addView(tr);
        // row 2: car + tags
        LinearLayout cr = U.row(this);
        cr.setGravity(Gravity.CENTER_VERTICAL);
        cr.setPadding(0, dp(9), 0, 0);
        cr.addView(U.icon(this, R.drawable.ic_car, INK2, 15), new LinearLayout.LayoutParams(dp(15), dp(15)));
        cr.addView(U.text(this, " " + s[2], 13, U.INK, U.BOLD));
        cr.addView(tag(s[3], GREEN_SOFT, BRAND_GREEN), U.lpm(this, -2, -2, 6, 0, 0, 0));
        String badge = idx < BADGES.length ? BADGES[idx] : "";
        if (badge.length() > 0) cr.addView(tag(badge, 0xFFFFF1E2, 0xFFB45309), U.lpm(this, -2, -2, 5, 0, 0, 0));
        cr.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        int left = Integer.parseInt(s[4]);
        cr.addView(U.text(this, L.f("%d seats khali", left), 11.5f, left <= 2 ? SAFFRON : BRAND_GREEN, U.BOLD));
        c.addView(cr);
        // row 3: meta
        TextView meta = U.text(this, "❄ AC  ·  🧳 " + s[11] + " bags  ·  Via " + s[9], 11, U.MUTED, U.MEDIUM);
        meta.setSingleLine(true);
        meta.setEllipsize(android.text.TextUtils.TruncateAt.END);
        meta.setPadding(0, dp(4), 0, 0);
        c.addView(meta);
        // row 4: driver strip
        View sep = new View(this);
        sep.setBackgroundColor(0xFFF0F2EE);
        c.addView(sep, U.lpm(this, -1, 1, 0, 9, 0, 8));
        LinearLayout dr = U.row(this);
        dr.setGravity(Gravity.CENTER_VERTICAL);
        TextView av = U.text(this, s[7].substring(0, 1), 13, Color.WHITE, U.BOLD);
        av.setGravity(Gravity.CENTER);
        av.setBackground(U.round(BRAND_GREEN, dp(15)));
        dr.addView(av, new LinearLayout.LayoutParams(dp(30), dp(30)));
        LinearLayout dn = U.col(this);
        dn.setPadding(dp(8), 0, 0, 0);
        LinearLayout nm = U.row(this);
        nm.setGravity(Gravity.CENTER_VERTICAL);
        nm.addView(U.text(this, s[7], 12.5f, U.INK, U.BOLD));
        TextView ver = U.text(this, "✓", 8, Color.WHITE, U.BOLD);
        ver.setGravity(Gravity.CENTER);
        ver.setBackground(U.round(0xFF2563EB, dp(6)));
        nm.addView(ver, U.lpm(this, dp(12), dp(12), 4, 0, 0, 0));
        dn.addView(nm);
        dn.addView(U.text(this, "★ " + s[8] + " · " + s[10] + " trips · " + s[12], 10.5f, U.MUTED, U.MEDIUM));
        dr.addView(dn, new LinearLayout.LayoutParams(0, -2, 1));
        dr.addView(roundBtn(R.drawable.ic_call, U.GREEN_LIGHT, U.GREEN));
        dr.addView(new View(this), new LinearLayout.LayoutParams(dp(6), 1));
        dr.addView(roundBtn(R.drawable.ic_chat, U.WA, Color.WHITE));
        c.addView(dr);
        return c;
    }

    View roundBtn(int icon, int bg, int fg) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.ripple(U.round(bg, dp(16)), 0x33000000));
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(16), dp(16));
        p.gravity = Gravity.CENTER;
        f.addView(U.icon(this, icon, fg, 16), p);
        f.setLayoutParams(new LinearLayout.LayoutParams(dp(32), dp(32)));
        return f;
    }

    // ---------- steps / form helpers ----------

    View steps(int at) {
        LinearLayout st = U.row(this);
        st.setGravity(Gravity.CENTER_VERTICAL);
        String[] names = {"Driver", "Gaadi", "Trip"};
        for (int i = 0; i < 3; i++) {
            boolean done = i < at, cur = i == at;
            TextView n = U.text(this, done ? "✓" : String.valueOf(i + 1), 11, done || cur ? Color.WHITE : U.MUTED, U.BOLD);
            n.setGravity(Gravity.CENTER);
            n.setBackground(done ? U.round(BRAND_GREEN, dp(11)) : cur ? U.round(SAFFRON, dp(11)) : U.roundStroke(Color.WHITE, dp(11), dp(2), LINE));
            st.addView(n, new LinearLayout.LayoutParams(dp(22), dp(22)));
            TextView l = U.text(this, names[i], 11.5f, cur ? U.INK : U.MUTED, U.BOLD);
            l.setPadding(dp(5), 0, dp(5), 0);
            st.addView(l);
            if (i < 2) { View ln = new View(this); ln.setBackgroundColor(done ? BRAND_GREEN : LINE); st.addView(ln, new LinearLayout.LayoutParams(0, dp(2), 1)); }
        }
        return st;
    }

    void group(String t) {
        TextView g = U.text(this, t, 10.5f, SAFFRON, U.BOLD);
        g.setText(L.t(this, t).toUpperCase());
        g.setLetterSpacing(0.08f);
        g.setPadding(dp(2), dp(12), 0, dp(2));
        form.addView(g);
    }

    void label(String t) {
        TextView l = U.text(this, t, 11.5f, INK2, U.BOLD);
        l.setPadding(dp(2), dp(8), 0, dp(4));
        form.addView(l);
    }

    View fieldBox(String label, String value, int icon) {
        LinearLayout c = U.col(this);
        TextView l = U.text(this, label, 11.5f, INK2, U.BOLD);
        l.setPadding(dp(2), dp(8), 0, dp(4));
        c.addView(l);
        LinearLayout b = U.row(this);
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setBackground(U.roundStroke(FIELD, dp(12), dp(1), LINE));
        b.setPadding(dp(12), dp(9), dp(10), dp(9));
        TextView v = U.text(this, value, 14, U.INK, U.BOLD);
        v.setSingleLine(true);
        b.addView(v, new LinearLayout.LayoutParams(0, -2, 1));
        if (icon != 0) b.addView(U.icon(this, icon, BRAND_GREEN, 16), new LinearLayout.LayoutParams(dp(16), dp(16)));
        c.addView(b);
        return c;
    }

    void two(View a, View b) {
        LinearLayout r = U.row(this);
        r.addView(a, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(new View(this), new LinearLayout.LayoutParams(dp(8), 1));
        r.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
        form.addView(r);
    }

    LinearLayout choiceRow(String[][] items, int on) {
        LinearLayout ty = U.row(this);
        for (int i = 0; i < items.length; i++) {
            LinearLayout t = U.col(this);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, dp(7), 0, dp(7));
            t.setBackground(i == on ? U.roundStroke(GREEN_SOFT, dp(12), dp(2), BRAND_GREEN) : U.roundStroke(FIELD, dp(12), dp(1), LINE));
            TextView a = U.text(this, items[i][0], 13, i == on ? BRAND_GREEN : INK2, U.BOLD);
            a.setGravity(Gravity.CENTER);
            t.addView(a, new LinearLayout.LayoutParams(-1, -2));
            if (items[i].length > 1) {
                TextView b = U.text(this, items[i][1], 10, U.MUTED, U.MEDIUM);
                b.setGravity(Gravity.CENTER);
                t.addView(b, new LinearLayout.LayoutParams(-1, -2));
            }
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.leftMargin = dp(6);
            ty.addView(t, lp);
        }
        return ty;
    }

    TextView note(String s) {
        TextView n = U.text(this, s, 11, U.MUTED, U.REGULAR);
        n.setGravity(Gravity.CENTER);
        n.setPadding(dp(8), dp(8), dp(8), 0);
        return n;
    }

    // ---------- 3. driver: post trip ----------

    void driver() {
        header("Driver", "Apni trip daalo", "Khali wapsi ki trip, savari seedha call karegi", 52);
        LinearLayout c = overlapCard(38);
        form = c;
        c.addView(steps(2), U.lpm(this, -1, -2, 0, 0, 0, 10));
        LinearLayout sum = U.row(this);
        sum.setGravity(Gravity.CENTER_VERTICAL);
        sum.setBackground(U.round(GREEN_SOFT, dp(14)));
        sum.setPadding(dp(10), dp(8), dp(12), dp(8));
        TextView av = U.text(this, "I", 13, Color.WHITE, U.BOLD);
        av.setGravity(Gravity.CENTER);
        av.setBackground(U.round(BRAND_GREEN, dp(15)));
        sum.addView(av, new LinearLayout.LayoutParams(dp(30), dp(30)));
        LinearLayout st2 = U.col(this);
        st2.setPadding(dp(10), 0, 0, 0);
        LinearLayout nm = U.row(this);
        nm.setGravity(Gravity.CENTER_VERTICAL);
        nm.addView(U.text(this, "Imran Khan", 13, U.INK, U.BOLD));
        nm.addView(tag("✓ Verified", BRAND_GREEN, Color.WHITE), U.lpm(this, -2, -2, 6, 0, 0, 0));
        st2.addView(nm);
        st2.addView(U.text(this, "Ertiga · GJ 12 AB 4521 · 6 seats · ★ 4.9", 11, INK2, U.MEDIUM));
        sum.addView(st2, new LinearLayout.LayoutParams(0, -2, 1));
        sum.addView(U.text(this, "Edit", 12, BRAND_GREEN, U.BOLD));
        c.addView(sum);

        group("Trip");
        c.addView(routeBlock("Ahmedabad", null, "Bhuj", null), U.lpm(this, -1, -2, 0, 4, 0, 0));
        two(fieldBox("Date", "Sat, 6 Dec", R.drawable.ic_calendar), fieldBox("Nikalne ka time", "6:00 AM", 0));
        two(fieldBox("Pickup point", "Paldi char rasta", R.drawable.ic_place), fieldBox("Raste me", "Bavla, Malia", 0));
        label("Khali seats");
        LinearLayout seats = U.row(this);
        for (int i = 1; i <= 6; i++) {
            TextView t = U.text(this, String.valueOf(i), 14, i == 4 ? BRAND_GREEN : INK2, U.BOLD);
            t.setGravity(Gravity.CENTER);
            t.setBackground(i == 4 ? U.roundStroke(GREEN_SOFT, dp(10), dp(2), BRAND_GREEN) : U.roundStroke(FIELD, dp(10), dp(1), LINE));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(36), 1);
            if (i > 1) lp.leftMargin = dp(5);
            seats.addView(t, lp);
        }
        c.addView(seats);
        LinearLayout pr = U.row(this);
        pr.addView(fieldBox("Seat ka daam", "₹ 900", 0), new LinearLayout.LayoutParams(0, -2, 1));
        pr.addView(new View(this), new LinearLayout.LayoutParams(dp(6), 1));
        pr.addView(fieldBox("Poori cab", "₹ 3,800", 0), new LinearLayout.LayoutParams(0, -2, 1));
        pr.addView(new View(this), new LinearLayout.LayoutParams(dp(6), 1));
        pr.addView(fieldBox("Bags", "4", 0), new LinearLayout.LayoutParams(dp(64), -2));
        c.addView(pr);
        TextView post = U.button(this, "Trip post karo", SAFFRON, Color.WHITE, R.drawable.ic_send);
        c.addView(post, U.lpm(this, -1, -2, 0, 14, 0, 0));
        c.addView(note("Trip turant app me dikhegi. Seat bhar jaye to yahan se kam kar do."));

        sectionTitle("Meri trips", "2 active");
        page.addView(myTrip("Ahmedabad → Bhuj", "Sat 6 Dec · 6:00 AM · 4 seats · ₹900", "● Live", "3 calls aaye", true), U.lpm(this, -1, -2, 14, 0, 14, 8));
        page.addView(myTrip("Bhuj → Rajkot", "Mon 8 Dec · 7:30 AM · 6 seats · ₹650", "Upcoming", "Edit · Band karo", false), U.lpm(this, -1, -2, 14, 0, 14, 0));
    }

    View myTrip(String route, String meta, String status, String foot, boolean live) {
        LinearLayout t = U.col(this);
        t.setBackground(U.round(Color.WHITE, dp(16)));
        U.soft(t);
        t.setPadding(dp(14), dp(10), dp(14), dp(10));
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.addView(U.text(this, route, 14, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(tag(status, live ? GREEN_SOFT : 0xFFFFF1E2, live ? BRAND_GREEN : 0xFFB45309));
        t.addView(r);
        t.addView(U.text(this, meta, 11.5f, U.MUTED, U.MEDIUM));
        TextView f = U.text(this, foot, 11.5f, live ? BRAND_GREEN : SAFFRON, U.BOLD);
        f.setPadding(0, dp(4), 0, 0);
        t.addView(f);
        return t;
    }

    // ---------- 0. driver registration (one time) ----------

    void register() {
        header("Free", "Driver registration", "Ek baar register, phir har trip 1 minute me", 52);
        LinearLayout c = overlapCard(38);
        form = c;
        c.addView(steps(0), U.lpm(this, -1, -2, 0, 0, 0, 2));
        group("Driver");
        two(fieldBox("Poora naam", "Imran Khan", 0), fieldBox("Shehar", "Bhuj", R.drawable.ic_place));
        c.addView(fieldBox("Mobile (WhatsApp)", "98250 12345", R.drawable.ic_call));
        group("Gaadi");
        two(fieldBox("Gaadi model", "Maruti Ertiga", 0), fieldBox("Gaadi number", "GJ 12 AB 4521", 0));
        label("Gaadi type");
        c.addView(choiceRow(new String[][]{{"Sedan", "4 seats"}, {"SUV", "6 seats"}, {"Premium", "7 seats"}, {"Tempo", "12 seats"}}, 1));
        label("Roz kis route pe chalte ho?");
        LinearLayout rt = U.row(this);
        String[] rs = {"Ahmedabad ⇄ Bhuj", "Rajkot ⇄ Bhuj", "＋"};
        for (int i = 0; i < rs.length; i++) rt.addView(pill(rs[i], i == 0), U.lpm(this, -2, -2, 0, 0, 6, 0));
        c.addView(rt);
        group("Documents");
        LinearLayout docs = U.row(this);
        String[][] dd = {{"License", "Photo lo"}, {"RC book", "Photo lo"}, {"Gaadi photo", "✓ Added"}};
        for (int i = 0; i < dd.length; i++) {
            LinearLayout d = U.col(this);
            d.setGravity(Gravity.CENTER);
            boolean done = i == 2;
            d.setBackground(done ? U.roundStroke(GREEN_SOFT, dp(12), dp(2), BRAND_GREEN) : U.roundStroke(0xFFFBFBFA, dp(12), dp(1), 0xFFD5D9D2));
            d.setPadding(dp(4), dp(8), dp(4), dp(8));
            TextView ic = U.text(this, done ? "✓" : "＋", 16, done ? BRAND_GREEN : U.MUTED, U.BOLD);
            ic.setGravity(Gravity.CENTER);
            d.addView(ic, new LinearLayout.LayoutParams(-1, -2));
            TextView t = U.text(this, dd[i][0], 11, U.INK, U.BOLD);
            t.setGravity(Gravity.CENTER);
            d.addView(t, new LinearLayout.LayoutParams(-1, -2));
            TextView sb = U.text(this, dd[i][1], 10, done ? BRAND_GREEN : U.MUTED, U.MEDIUM);
            sb.setGravity(Gravity.CENTER);
            d.addView(sb, new LinearLayout.LayoutParams(-1, -2));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -1, 1);
            if (i > 0) lp.leftMargin = dp(6);
            docs.addView(d, lp);
        }
        c.addView(docs, U.lpm(this, -1, -2, 0, 4, 0, 0));
        TextView go = U.button(this, "Register karo", SAFFRON, Color.WHITE, R.drawable.ic_check);
        c.addView(go, U.lpm(this, -1, -2, 0, 14, 0, 0));
        c.addView(note("Office 24 ghante me check karke ✓ Verified lagayega. Number sirf savari ko dikhega."));

        sectionTitle("Driver ko kya milega", null);
        LinearLayout row = U.row(this);
        row.setPadding(dp(10), 0, dp(10), 0);
        String[][] ben = {{"🛣️", "Wapsi me kamai", "Diesel ka kharcha nikalo"}, {"📞", "Seedha call", "Koi commission nahi"}, {"⭐", "Verified badge", "Zyada bookings"}};
        for (String[] b : ben) {
            LinearLayout box = U.col(this);
            box.setBackground(U.round(Color.WHITE, dp(16)));
            U.soft(box);
            box.setPadding(dp(10), dp(10), dp(10), dp(10));
            TextView e = U.text(this, b[0], 17, U.INK, U.REGULAR);
            e.setGravity(Gravity.CENTER);
            e.setBackground(U.round(0xFFFFF4E8, dp(12)));
            box.addView(e, new LinearLayout.LayoutParams(dp(34), dp(34)));
            TextView t = U.text(this, b[1], 12.5f, U.INK, U.BOLD);
            t.setPadding(0, dp(6), 0, 0);
            box.addView(t);
            box.addView(U.text(this, b[2], 10.5f, U.MUTED, U.REGULAR));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -1, 1);
            lp.setMargins(dp(4), 0, dp(4), 0);
            row.addView(box, lp);
        }
        page.addView(row);
    }
}
