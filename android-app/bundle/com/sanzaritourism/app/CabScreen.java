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
 * One way cab (design): riders search a route and see taxis already going that way;
 * drivers register and post their one way trip.
 */
public class CabScreen extends Screen {
    static final int SAFFRON = MainScreen.SAFFRON, BRAND_GREEN = MainScreen.BRAND_GREEN;
    static final String[][] POPULAR = {{"Ahmedabad", "Bhuj"}, {"Bhuj", "Ahmedabad"}, {"Rajkot", "Bhuj"}, {"Bhuj", "Rajkot"}, {"Gandhidham", "Ahmedabad"}, {"Bhuj", "Vadodara"}};
    /** sample trips for the design: time, arrive, car, type, seats left, price/seat, full cab, driver, rating, via, trips done */
    static final String[][] SAMPLE = {
            {"6:00 AM", "12:30 PM", "Maruti Ertiga", "SUV", "4", "₹900", "₹3,800", "Imran Khan", "4.9", "Bavla · Malia · Bhachau", "212"},
            {"9:30 AM", "4:00 PM", "Toyota Innova Crysta", "SUV", "2", "₹1,200", "₹5,500", "Rameshbhai Ahir", "4.8", "Bavla · Malia · Bhachau", "148"},
            {"2:00 PM", "8:15 PM", "Swift Dzire", "Sedan", "3", "₹800", "₹3,000", "Hitesh Patel", "4.7", "Surendranagar · Malia", "96"},
            {"10:30 PM", "5:00 AM", "Maruti Ertiga", "SUV", "6", "₹750", "₹3,600", "Salim Sumra", "4.9", "Bavla · Bhachau", "301"},
    };

    String mode;
    LinearLayout page;
    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        mode = getIntent().getStringExtra("mode");
        if (mode == null) mode = "search";
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        page = U.col(this);
        page.setPadding(0, 0, 0, dp(40));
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
        g.setCornerRadii(new float[]{0, 0, 0, 0, dp(28), dp(28), dp(28), dp(28)});
        head.setBackground(g);
        head.setPadding(dp(20), dp(16), dp(20), dp(bottomPad));
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(0x26FFFFFF, dp(20)), 0x33FFFFFF));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, Color.WHITE, 22), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        top.addView(back, new LinearLayout.LayoutParams(dp(40), dp(40)));
        top.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        TextView k = U.chip(this, kicker, 0x26FFFFFF, Color.WHITE);
        k.setTypeface(U.BOLD);
        top.addView(k);
        head.addView(top);
        TextView t = U.text(this, title, 26, Color.WHITE, U.BOLD);
        t.setPadding(0, dp(16), 0, 0);
        head.addView(t);
        if (sub != null) {
            TextView s = U.text(this, sub, 13.5f, 0xD9FFFFFF, U.REGULAR);
            s.setPadding(0, dp(4), 0, 0);
            head.addView(s);
        }
        page.addView(head);
        return head;
    }

    LinearLayout overlapCard() {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(24)));
        c.setElevation(dp(6));
        c.setPadding(dp(16), dp(16), dp(16), dp(16));
        LinearLayout.LayoutParams lp = U.lpm(this, -1, -2, 16, 0, 16, 0);
        lp.topMargin = -dp(44);
        page.addView(c, lp);
        return c;
    }

    TextView pill(String s, boolean on) {
        TextView t = U.text(this, s, 13, on ? Color.WHITE : U.INK, U.BOLD);
        t.setSingleLine(true);
        t.setBackground(on ? U.round(BRAND_GREEN, dp(20)) : U.ripple(U.roundStroke(Color.WHITE, dp(20), dp(1), 0xFFE3E6E1), 0x22035E43));
        t.setPadding(dp(14), dp(8), dp(14), dp(8));
        return t;
    }

    HorizontalScrollView hs(LinearLayout row) {
        HorizontalScrollView h = new HorizontalScrollView(this);
        h.setHorizontalScrollBarEnabled(false);
        h.setClipToPadding(false);
        h.addView(row);
        return h;
    }

    View routeBlock(String from, String to) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        // rail
        LinearLayout rail = U.col(this);
        rail.setGravity(Gravity.CENTER_HORIZONTAL);
        View d1 = new View(this);
        d1.setBackground(U.roundStroke(Color.WHITE, dp(6), dp(3), BRAND_GREEN));
        rail.addView(d1, new LinearLayout.LayoutParams(dp(12), dp(12)));
        View ln = new View(this);
        ln.setBackgroundColor(0xFFDCE7DF);
        rail.addView(ln, U.lpm(this, dp(2), dp(36), 0, 3, 0, 3));
        View d2 = new View(this);
        d2.setBackground(U.round(SAFFRON, dp(6)));
        rail.addView(d2, new LinearLayout.LayoutParams(dp(12), dp(12)));
        r.addView(rail, new LinearLayout.LayoutParams(dp(20), -2));
        LinearLayout f = U.col(this);
        f.setPadding(dp(12), 0, 0, 0);
        f.addView(U.text(this, "Kahan se", 11, U.MUTED, U.BOLD));
        f.addView(U.text(this, from, 18, U.INK, U.BOLD));
        View sep = new View(this);
        sep.setBackgroundColor(0xFFEEF0EC);
        f.addView(sep, U.lpm(this, -1, 1, 0, 8, 0, 8));
        f.addView(U.text(this, "Kahan tak", 11, U.MUTED, U.BOLD));
        f.addView(U.text(this, to, 18, U.INK, U.BOLD));
        r.addView(f, new LinearLayout.LayoutParams(0, -2, 1));
        TextView swap = U.text(this, "⇅", 20, BRAND_GREEN, U.BOLD);
        swap.setGravity(Gravity.CENTER);
        swap.setBackground(U.roundStroke(0xFFE8F3EC, dp(20), dp(1), 0xFFCFE3D6));
        r.addView(swap, new LinearLayout.LayoutParams(dp(40), dp(40)));
        return r;
    }

    // ---------- 1. search ----------

    void search() {
        header("One way · Aadhe daam", "One way cab", "Khali wapas aa rahi taxi me seat ya poori cab book karo", 64);
        LinearLayout c = overlapCard();
        c.addView(routeBlock("Ahmedabad", "Bhuj"));
        TextView dl = U.text(this, "Kab jana hai?", 12, U.MUTED, U.BOLD);
        dl.setPadding(0, dp(16), 0, dp(8));
        c.addView(dl);
        LinearLayout dates = U.row(this);
        String[] ds = {"Aaj", "Kal", "Sun 7 Dec", "📅"};
        for (int i = 0; i < ds.length; i++) dates.addView(pill(ds[i], i == 0), U.lpm(this, -2, -2, 0, 0, 8, 0));
        c.addView(dates);
        LinearLayout seg = U.row(this);
        seg.setBackground(U.round(0xFFF1F3EF, dp(14)));
        seg.setPadding(dp(4), dp(4), dp(4), dp(4));
        String[] sg = {"Seat chahiye", "Poori cab"};
        for (int i = 0; i < 2; i++) {
            TextView t = U.text(this, sg[i], 13.5f, i == 0 ? BRAND_GREEN : U.MUTED, U.BOLD);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, dp(10), 0, dp(10));
            if (i == 0) { t.setBackground(U.round(Color.WHITE, dp(11))); t.setElevation(dp(1)); }
            seg.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        }
        c.addView(seg, U.lpm(this, -1, -2, 0, 14, 0, 0));
        TextView go = U.button(this, "Cab dhundo", SAFFRON, Color.WHITE, R.drawable.ic_car);
        c.addView(go, U.lpm(this, -1, -2, 0, 14, 0, 0));

        page.addView(U.section(this, "Popular routes", null));
        LinearLayout pr = U.row(this);
        pr.setPadding(dp(20), 0, dp(12), 0);
        for (String[] p : POPULAR) pr.addView(pill(p[0] + " → " + p[1], false), U.lpm(this, -2, -2, 0, 0, 8, 0));
        page.addView(hs(pr));

        // live now strip
        page.addView(U.section(this, "Aaj nikal rahi cabs", "Ahmedabad → Bhuj · 4 cabs"));
        for (int i = 0; i < 2; i++) page.addView(cabCard(SAMPLE[i]), U.lpm(this, -1, -2, 16, 0, 16, 12));

        // how it works
        page.addView(U.section(this, "Kaise kaam karta hai", null));
        LinearLayout how = U.row(this);
        how.setPadding(dp(12), 0, dp(12), 0);
        String[][] steps = {{"1", "Route chuno", "Kahan se kahan aur date"}, {"2", "Cab chuno", "Time, gaadi aur daam dekho"}, {"3", "Driver ko call", "Seat pakki, seedha baat"}};
        for (String[] s : steps) {
            LinearLayout b = U.col(this);
            b.setBackground(U.round(Color.WHITE, dp(18)));
            U.soft(b);
            b.setPadding(dp(12), dp(12), dp(12), dp(12));
            TextView n = U.text(this, s[0], 13, Color.WHITE, U.BOLD);
            n.setGravity(Gravity.CENTER);
            n.setBackground(U.round(SAFFRON, dp(12)));
            b.addView(n, new LinearLayout.LayoutParams(dp(24), dp(24)));
            TextView t = U.text(this, s[1], 13.5f, U.INK, U.BOLD);
            t.setPadding(0, dp(8), 0, 0);
            b.addView(t);
            b.addView(U.text(this, s[2], 11.5f, U.MUTED, U.REGULAR));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -1, 1);
            lp.setMargins(dp(4), 0, dp(4), 0);
            how.addView(b, lp);
        }
        page.addView(how);

        page.addView(driverCta(), U.lpm(this, -1, -2, 16, 18, 16, 0));
    }

    View driverCta() {
        LinearLayout c = U.row(this);
        c.setGravity(Gravity.CENTER_VERTICAL);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{0xFFFFF4E8, 0xFFFDE3C8});
        g.setCornerRadius(dp(22));
        c.setBackground(g);
        c.setPadding(dp(16), dp(16), dp(16), dp(16));
        FrameLayout ic = new FrameLayout(this);
        ic.setBackground(U.round(Color.WHITE, dp(16)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(26), dp(26));
        ip.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, R.drawable.ic_car, SAFFRON, 26), ip);
        c.addView(ic, new LinearLayout.LayoutParams(dp(52), dp(52)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(14), 0, dp(8), 0);
        t.addView(U.text(this, "Taxi driver ho?", 16, 0xFF7A3C03, U.BOLD));
        t.addView(U.text(this, "Register karo aur apni khali wapsi ki trip daalo. Free.", 12.5f, 0xFF9A4A04, U.MEDIUM));
        c.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(U.text(this, "›", 28, SAFFRON, U.BOLD));
        return c;
    }

    // ---------- 2. results ----------

    void results() {
        LinearLayout h = header("Sat, 6 Dec", "Ahmedabad → Bhuj", "4 cabs mili · 330 km · lagbhag 6.5 ghante", 22);
        LinearLayout f = U.row(this);
        f.setPadding(dp(16), dp(14), dp(12), dp(4));
        String[] fl = {"Sab 4", "Subah 2", "Dopahar 1", "Raat 1", "SUV", "Sedan"};
        for (int i = 0; i < fl.length; i++) f.addView(pill(fl[i], i == 0), U.lpm(this, -2, -2, 0, 0, 8, 0));
        page.addView(hs(f));
        TextView sort = U.text(this, "Sabse jaldi pehle · Seat ka daam", 12, U.MUTED, U.MEDIUM);
        sort.setPadding(dp(20), dp(8), dp(20), dp(10));
        page.addView(sort);
        for (String[] s : SAMPLE) page.addView(cabCard(s), U.lpm(this, -1, -2, 16, 0, 16, 12));
        TextView note = U.text(this, "Daam driver tay karta hai. Seat pakki karne se pehle driver se call pe baat kar lo.", 12, U.MUTED, U.REGULAR);
        note.setGravity(Gravity.CENTER);
        note.setPadding(dp(28), dp(6), dp(28), 0);
        page.addView(note);
    }

    View cabCard(String[] s) {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(22)));
        U.soft(c);
        c.setPadding(dp(16), dp(14), dp(16), dp(14));
        // times
        LinearLayout tr = U.row(this);
        tr.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout a = U.col(this);
        a.addView(U.text(this, s[0], 19, U.INK, U.BOLD));
        a.addView(U.text(this, "Ahmedabad", 11.5f, U.MUTED, U.MEDIUM));
        tr.addView(a);
        LinearLayout mid = U.col(this);
        mid.setGravity(Gravity.CENTER_HORIZONTAL);
        mid.setPadding(dp(10), 0, dp(10), 0);
        TextView dur = U.text(this, "6h 30m", 10.5f, U.MUTED, U.BOLD);
        mid.addView(dur);
        LinearLayout line = U.row(this);
        line.setGravity(Gravity.CENTER_VERTICAL);
        View l1 = new View(this); l1.setBackgroundColor(0xFFDCE7DF);
        line.addView(l1, new LinearLayout.LayoutParams(0, dp(2), 1));
        line.addView(U.icon(this, R.drawable.ic_car, BRAND_GREEN, 16), U.lpm(this, dp(16), dp(16), 4, 0, 4, 0));
        View l2 = new View(this); l2.setBackgroundColor(0xFFDCE7DF);
        line.addView(l2, new LinearLayout.LayoutParams(0, dp(2), 1));
        mid.addView(line, new LinearLayout.LayoutParams(-1, -2));
        tr.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout b = U.col(this);
        b.setGravity(Gravity.END);
        b.addView(U.text(this, s[1], 19, U.INK, U.BOLD));
        TextView bh = U.text(this, "Bhuj", 11.5f, U.MUTED, U.MEDIUM);
        b.addView(bh);
        tr.addView(b);
        c.addView(tr);
        TextView via = U.text(this, "Via " + s[9], 11.5f, U.MUTED, U.REGULAR);
        via.setPadding(0, dp(6), 0, 0);
        c.addView(via);
        // car + price
        View sep = new View(this);
        sep.setBackgroundColor(0xFFF0F2EE);
        c.addView(sep, U.lpm(this, -1, 1, 0, 12, 0, 12));
        LinearLayout cr = U.row(this);
        cr.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout car = U.col(this);
        LinearLayout cn = U.row(this);
        cn.setGravity(Gravity.CENTER_VERTICAL);
        cn.addView(U.text(this, s[2], 14.5f, U.INK, U.BOLD));
        TextView ty = U.text(this, s[3], 10.5f, BRAND_GREEN, U.BOLD);
        ty.setBackground(U.round(0xFFE8F3EC, dp(6)));
        ty.setPadding(dp(6), dp(1), dp(6), dp(1));
        cn.addView(ty, U.lpm(this, -2, -2, 6, 0, 0, 0));
        car.addView(cn);
        int left = Integer.parseInt(s[4]);
        TextView seats = U.text(this, L.f("%d seats khali", left) + " · AC", 12, left <= 2 ? SAFFRON : U.MUTED, U.BOLD);
        seats.setPadding(0, dp(2), 0, 0);
        car.addView(seats);
        cr.addView(car, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout pr = U.col(this);
        pr.setGravity(Gravity.END);
        LinearLayout pp = U.row(this);
        pp.setGravity(Gravity.BOTTOM);
        pp.addView(U.text(this, s[5], 20, BRAND_GREEN, U.BOLD));
        pp.addView(U.text(this, "/seat", 11, U.MUTED, U.MEDIUM), U.lpm(this, -2, -2, 2, 0, 0, 3));
        pr.addView(pp);
        pr.addView(U.text(this, L.f("Poori cab %s", s[6]), 11.5f, U.MUTED, U.MEDIUM));
        cr.addView(pr);
        c.addView(cr);
        // driver + actions
        LinearLayout dr = U.row(this);
        dr.setGravity(Gravity.CENTER_VERTICAL);
        dr.setBackground(U.round(0xFFF6F7F5, dp(16)));
        dr.setPadding(dp(10), dp(8), dp(8), dp(8));
        TextView av = U.text(this, s[7].substring(0, 1), 15, Color.WHITE, U.BOLD);
        av.setGravity(Gravity.CENTER);
        av.setBackground(U.round(BRAND_GREEN, dp(18)));
        dr.addView(av, new LinearLayout.LayoutParams(dp(36), dp(36)));
        LinearLayout dn = U.col(this);
        dn.setPadding(dp(10), 0, 0, 0);
        LinearLayout nm = U.row(this);
        nm.setGravity(Gravity.CENTER_VERTICAL);
        nm.addView(U.text(this, s[7], 13.5f, U.INK, U.BOLD));
        TextView ver = U.text(this, "✓", 9, Color.WHITE, U.BOLD);
        ver.setGravity(Gravity.CENTER);
        ver.setBackground(U.round(0xFF2563EB, dp(7)));
        nm.addView(ver, U.lpm(this, dp(14), dp(14), 5, 0, 0, 0));
        dn.addView(nm);
        dn.addView(U.text(this, "★ " + s[8] + " · " + s[10] + " trips", 11, U.MUTED, U.MEDIUM));
        dr.addView(dn, new LinearLayout.LayoutParams(0, -2, 1));
        dr.addView(roundBtn(R.drawable.ic_call, U.GREEN_LIGHT, U.GREEN));
        dr.addView(new View(this), new LinearLayout.LayoutParams(dp(8), 1));
        dr.addView(roundBtn(R.drawable.ic_chat, U.WA, Color.WHITE));
        c.addView(dr, U.lpm(this, -1, -2, 0, 12, 0, 0));
        return c;
    }

    View roundBtn(int icon, int bg, int fg) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.ripple(U.round(bg, dp(19)), 0x33000000));
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(18), dp(18));
        p.gravity = Gravity.CENTER;
        f.addView(U.icon(this, icon, fg, 18), p);
        f.setLayoutParams(new LinearLayout.LayoutParams(dp(38), dp(38)));
        return f;
    }

    // ---------- 3. driver register + post trip ----------

    LinearLayout form;

    void driver() {
        header("Driver · Free", "Apni trip daalo", "Khali wapsi ki trip daalo, savari seedha aapko call karegi", 64);
        LinearLayout c = overlapCard();
        form = c;
        // steps
        LinearLayout st = U.row(this);
        st.setGravity(Gravity.CENTER_VERTICAL);
        String[] steps = {"Driver", "Gaadi", "Trip"};
        for (int i = 0; i < 3; i++) {
            TextView n = U.text(this, i < 2 ? "✓" : "3", 12, Color.WHITE, U.BOLD);
            n.setGravity(Gravity.CENTER);
            n.setBackground(U.round(i < 2 ? BRAND_GREEN : SAFFRON, dp(12)));
            st.addView(n, new LinearLayout.LayoutParams(dp(24), dp(24)));
            TextView l = U.text(this, steps[i], 12, i == 2 ? U.INK : U.MUTED, U.BOLD);
            l.setPadding(dp(6), 0, dp(6), 0);
            st.addView(l);
            if (i < 2) { View ln = new View(this); ln.setBackgroundColor(i < 2 ? BRAND_GREEN : 0xFFE3E6E1); st.addView(ln, new LinearLayout.LayoutParams(0, dp(2), 1)); }
        }
        c.addView(st, U.lpm(this, -1, -2, 0, 0, 0, 10));

        // saved driver + car summary
        LinearLayout sum = U.row(this);
        sum.setGravity(Gravity.CENTER_VERTICAL);
        sum.setBackground(U.round(0xFFE8F3EC, dp(16)));
        sum.setPadding(dp(12), dp(10), dp(12), dp(10));
        TextView av = U.text(this, "I", 15, Color.WHITE, U.BOLD);
        av.setGravity(Gravity.CENTER);
        av.setBackground(U.round(BRAND_GREEN, dp(18)));
        sum.addView(av, new LinearLayout.LayoutParams(dp(36), dp(36)));
        LinearLayout st2 = U.col(this);
        st2.setPadding(dp(10), 0, 0, 0);
        st2.addView(U.text(this, "Imran Khan · 98250 XXXXX", 13.5f, U.INK, U.BOLD));
        st2.addView(U.text(this, "Maruti Ertiga · GJ 12 AB 4521 · 6 seats", 11.5f, 0xFF374151, U.MEDIUM));
        sum.addView(st2, new LinearLayout.LayoutParams(0, -2, 1));
        TextView ed = U.text(this, "Edit", 12, BRAND_GREEN, U.BOLD);
        sum.addView(ed);
        c.addView(sum);

        group("Trip");
        c.addView(routeBlock("Ahmedabad", "Bhuj"), U.lpm(this, -1, -2, 0, 4, 0, 0));
        LinearLayout r = U.row(this);
        r.addView(fieldBox("Date", "Sat, 6 Dec", R.drawable.ic_calendar), new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(new View(this), new LinearLayout.LayoutParams(dp(10), 1));
        r.addView(fieldBox("Nikalne ka time", "6:00 AM", 0), new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(r);
        label("Khali seats");
        LinearLayout seats = U.row(this);
        for (int i = 1; i <= 6; i++) {
            TextView t = U.text(this, String.valueOf(i), 15, i == 4 ? BRAND_GREEN : 0xFF374151, U.BOLD);
            t.setGravity(Gravity.CENTER);
            t.setBackground(i == 4 ? U.roundStroke(0xFFE8F3EC, dp(12), dp(2), BRAND_GREEN) : U.roundStroke(0xFFF7F8F6, dp(12), dp(1), 0xFFE3E6E1));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(44), 1);
            if (i > 1) lp.leftMargin = dp(6);
            seats.addView(t, lp);
        }
        c.addView(seats);
        LinearLayout pr = U.row(this);
        pr.addView(fieldBox("Ek seat ka daam", "₹ 900", 0), new LinearLayout.LayoutParams(0, -2, 1));
        pr.addView(new View(this), new LinearLayout.LayoutParams(dp(10), 1));
        pr.addView(fieldBox("Poori cab ka daam", "₹ 3,800", 0), new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(pr);
        group("Raste me");
        EditText via = new EditText(this);
        via.setText("Bavla, Malia, Bhachau");
        via.setTextColor(U.INK);
        via.setTextSize(15);
        via.setInputType(InputType.TYPE_CLASS_TEXT);
        via.setBackground(U.roundStroke(0xFFF7F8F6, dp(14), dp(1), 0xFFE3E6E1));
        via.setPadding(dp(14), dp(12), dp(14), dp(12));
        c.addView(via);
        TextView post = U.button(this, "Trip post karo", SAFFRON, Color.WHITE, R.drawable.ic_send);
        c.addView(post, U.lpm(this, -1, -2, 0, 16, 0, 0));
        TextView note = U.text(this, "Sanzari office driver ka license aur gaadi ke papers check karke ✓ Verified lagata hai.", 11.5f, U.MUTED, U.REGULAR);
        note.setGravity(Gravity.CENTER);
        note.setPadding(dp(8), dp(10), dp(8), 0);
        c.addView(note);

        // my posted trips
        page.addView(U.section(this, "Meri trips", "Savari ki call aate hi seat kam kar do"));
        LinearLayout t = U.row(this);
        t.setGravity(Gravity.CENTER_VERTICAL);
        t.setBackground(U.round(Color.WHITE, dp(20)));
        U.soft(t);
        t.setPadding(dp(14), dp(12), dp(14), dp(12));
        LinearLayout tx = U.col(this);
        tx.addView(U.text(this, "Ahmedabad → Bhuj", 15, U.INK, U.BOLD));
        tx.addView(U.text(this, "Sat 6 Dec · 6:00 AM · 4 seats · ₹900/seat", 12, U.MUTED, U.MEDIUM));
        t.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        TextView live = U.text(this, "● Live", 11.5f, BRAND_GREEN, U.BOLD);
        live.setBackground(U.round(0xFFE8F3EC, dp(10)));
        live.setPadding(dp(8), dp(3), dp(8), dp(3));
        t.addView(live);
        page.addView(t, U.lpm(this, -1, -2, 16, 0, 16, 0));
    }

    // ---------- 0. driver registration (one time) ----------

    void register() {
        header("Driver · Free", "Driver registration", "Ek baar register karo, phir har khali trip 1 minute me daalo", 64);
        LinearLayout c = overlapCard();
        form = c;
        LinearLayout st = U.row(this);
        st.setGravity(Gravity.CENTER_VERTICAL);
        String[] steps = {"Driver", "Gaadi", "Trip"};
        for (int i = 0; i < 3; i++) {
            TextView n = U.text(this, String.valueOf(i + 1), 12, i == 0 ? Color.WHITE : U.MUTED, U.BOLD);
            n.setGravity(Gravity.CENTER);
            n.setBackground(i == 0 ? U.round(SAFFRON, dp(12)) : U.roundStroke(Color.WHITE, dp(12), dp(2), 0xFFE3E6E1));
            st.addView(n, new LinearLayout.LayoutParams(dp(24), dp(24)));
            TextView l = U.text(this, steps[i], 12, i == 0 ? U.INK : U.MUTED, U.BOLD);
            l.setPadding(dp(6), 0, dp(6), 0);
            st.addView(l);
            if (i < 2) { View ln = new View(this); ln.setBackgroundColor(0xFFE3E6E1); st.addView(ln, new LinearLayout.LayoutParams(0, dp(2), 1)); }
        }
        c.addView(st, U.lpm(this, -1, -2, 0, 0, 0, 4));
        group("Driver");
        c.addView(fieldBox("Poora naam", "Imran Khan", 0));
        c.addView(fieldBox("Mobile (WhatsApp)", "98250 12345", R.drawable.ic_call));
        c.addView(fieldBox("Shehar", "Bhuj", R.drawable.ic_place));
        group("Gaadi");
        LinearLayout r = U.row(this);
        r.addView(fieldBox("Gaadi model", "Maruti Ertiga", 0), new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(new View(this), new LinearLayout.LayoutParams(dp(10), 1));
        r.addView(fieldBox("Gaadi number", "GJ 12 AB 4521", 0), new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(r);
        label("Gaadi type");
        LinearLayout ty = U.row(this);
        String[] types = {"Sedan", "SUV", "Innova", "Tempo"};
        for (int i = 0; i < types.length; i++) {
            TextView t = U.text(this, types[i], 13.5f, i == 1 ? BRAND_GREEN : 0xFF374151, U.BOLD);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, dp(11), 0, dp(11));
            t.setBackground(i == 1 ? U.roundStroke(0xFFE8F3EC, dp(12), dp(2), BRAND_GREEN) : U.roundStroke(0xFFF7F8F6, dp(12), dp(1), 0xFFE3E6E1));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.leftMargin = dp(8);
            ty.addView(t, lp);
        }
        c.addView(ty);
        group("Documents (office check karega)");
        LinearLayout docs = U.row(this);
        String[][] dd = {{"Driving license", "Photo lo"}, {"RC book", "Photo lo"}, {"Gaadi ki photo", "✓ Added"}};
        for (int i = 0; i < dd.length; i++) {
            LinearLayout d = U.col(this);
            d.setGravity(Gravity.CENTER);
            boolean done = i == 2;
            d.setBackground(done ? U.roundStroke(0xFFE8F3EC, dp(14), dp(2), BRAND_GREEN) : U.roundStroke(0xFFFBFBFA, dp(14), dp(1), 0xFFD5D9D2));
            d.setPadding(dp(6), dp(14), dp(6), dp(12));
            TextView ic = U.text(this, done ? "✓" : "＋", 20, done ? BRAND_GREEN : U.MUTED, U.BOLD);
            ic.setGravity(Gravity.CENTER);
            d.addView(ic, new LinearLayout.LayoutParams(-1, -2));
            TextView t = U.text(this, dd[i][0], 11.5f, U.INK, U.BOLD);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, dp(4), 0, 0);
            d.addView(t, new LinearLayout.LayoutParams(-1, -2));
            TextView sb = U.text(this, dd[i][1], 10.5f, done ? BRAND_GREEN : U.MUTED, U.MEDIUM);
            sb.setGravity(Gravity.CENTER);
            d.addView(sb, new LinearLayout.LayoutParams(-1, -2));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -1, 1);
            if (i > 0) lp.leftMargin = dp(8);
            docs.addView(d, lp);
        }
        c.addView(docs);
        TextView go = U.button(this, "Register karo", SAFFRON, Color.WHITE, R.drawable.ic_check);
        c.addView(go, U.lpm(this, -1, -2, 0, 16, 0, 0));
        TextView note = U.text(this, "Office 24 ghante me verify karke ✓ Verified badge lagayega. Number sirf savari ko dikhega.", 11.5f, U.MUTED, U.REGULAR);
        note.setGravity(Gravity.CENTER);
        note.setPadding(dp(8), dp(10), dp(8), 0);
        c.addView(note);
        // benefits
        page.addView(U.section(this, "Driver ko kya milega", null));
        String[][] ben = {{"🛣️", "Khali wapsi bhi kamai", "Wapas aate waqt seat bhar ke diesel ka kharcha nikalo"}, {"📞", "Seedha call", "Savari aapko seedha call ya WhatsApp karegi, koi commission nahi"}, {"⭐", "Verified badge", "Trust badhega, zyada bookings milegi"}};
        for (String[] b : ben) {
            LinearLayout row = U.row(this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setBackground(U.round(Color.WHITE, dp(18)));
            U.soft(row);
            row.setPadding(dp(14), dp(12), dp(14), dp(12));
            TextView e = U.text(this, b[0], 22, U.INK, U.REGULAR);
            e.setGravity(Gravity.CENTER);
            e.setBackground(U.round(0xFFFFF4E8, dp(14)));
            row.addView(e, new LinearLayout.LayoutParams(dp(44), dp(44)));
            LinearLayout tx = U.col(this);
            tx.setPadding(dp(12), 0, 0, 0);
            tx.addView(U.text(this, b[1], 14.5f, U.INK, U.BOLD));
            tx.addView(U.text(this, b[2], 12, U.MUTED, U.REGULAR));
            row.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
            page.addView(row, U.lpm(this, -1, -2, 16, 0, 16, 10));
        }
    }

    void group(String t) {
        TextView g = U.text(this, t, 11, SAFFRON, U.BOLD);
        g.setText(L.t(this, t).toUpperCase());
        g.setLetterSpacing(0.08f);
        g.setPadding(dp(2), dp(16), 0, dp(6));
        form.addView(g);
    }

    void label(String t) {
        TextView l = U.text(this, t, 12.5f, 0xFF374151, U.BOLD);
        l.setPadding(dp(2), dp(10), 0, dp(6));
        form.addView(l);
    }

    View fieldBox(String label, String value, int icon) {
        LinearLayout c = U.col(this);
        TextView l = U.text(this, label, 12.5f, 0xFF374151, U.BOLD);
        l.setPadding(dp(2), dp(10), 0, dp(6));
        c.addView(l);
        LinearLayout b = U.row(this);
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setBackground(U.roundStroke(0xFFF7F8F6, dp(14), dp(1), 0xFFE3E6E1));
        b.setPadding(dp(14), dp(12), dp(12), dp(12));
        b.addView(U.text(this, value, 15, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        if (icon != 0) b.addView(U.icon(this, icon, BRAND_GREEN, 18));
        c.addView(b);
        return c;
    }
}
