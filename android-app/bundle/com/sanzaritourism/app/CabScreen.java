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
        else if ("book".equals(mode)) book();
        else if ("status".equals(mode)) status();
        else if ("requests".equals(mode)) requests();
        else if ("onTrip".equals(mode)) onTrip();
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
        TextView note = U.text(this, "Book dabao, driver app me confirm karega. Paisa driver ko gaadi me do (cash/UPI).", 11.5f, U.MUTED, U.REGULAR);
        note.setGravity(Gravity.CENTER);
        note.setPadding(dp(28), dp(4), dp(28), 0);
        page.addView(note);
    }

    static final int[] CAR_COLORS = {0xFFFFFFFF, 0xFF9CA3AF, 0xFFC0392B, 0xFF334155};
    static final int[][] FACE = {{0xFFC68B59, 0xFF1F7A4D, 0xFF1A1A1A}, {0xFFB97A4B, 0xFF1D4ED8, 0xFF2B2B2B}, {0xFFD29A6A, 0xFF7C3AED, 0xFF111111}, {0xFFA8693E, 0xFFEA580C, 0xFF3A3A3A}};

    /** Drawn car photo tile: side view, colour per cab, shape per type. */
    class CarArt extends View {
        int body; String type;
        CarArt(int body, String type) { super(CabScreen.this); this.body = body; this.type = type; }
        @Override protected void onDraw(android.graphics.Canvas c) {
            float w = getWidth(), h = getHeight();
            android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
            p.setColor(0xFFEAF2EC); c.drawRect(0, 0, w, h, p);
            p.setColor(0xFFDCE6DE); c.drawRect(0, h * 0.8f, w, h, p);
            p.setColor(0x22000000); c.drawOval(new android.graphics.RectF(w * 0.1f, h * 0.78f, w * 0.9f, h * 0.88f), p);
            boolean suv = !"Sedan".equals(type);
            float l = w * 0.08f, r = w * 0.92f, base = h * 0.76f, belt = h * (suv ? 0.5f : 0.55f), roof = h * (suv ? 0.2f : 0.28f);
            android.graphics.Path bodyP = new android.graphics.Path();
            bodyP.moveTo(l, base - h * 0.06f);
            bodyP.quadTo(l, belt, l + w * 0.1f, belt - h * 0.02f);
            if (suv) { bodyP.lineTo(l + w * 0.22f, belt - h * 0.04f); bodyP.lineTo(l + w * 0.3f, roof); bodyP.lineTo(r - w * 0.12f, roof); bodyP.quadTo(r - w * 0.04f, roof + h * 0.04f, r - w * 0.03f, belt); }
            else { bodyP.lineTo(l + w * 0.24f, belt - h * 0.05f); bodyP.lineTo(l + w * 0.36f, roof); bodyP.lineTo(r - w * 0.3f, roof); bodyP.lineTo(r - w * 0.16f, belt - h * 0.04f); bodyP.lineTo(r - w * 0.04f, belt); }
            bodyP.quadTo(r, belt + h * 0.02f, r, base - h * 0.08f);
            bodyP.lineTo(r, base); bodyP.lineTo(l, base); bodyP.close();
            p.setColor(body); c.drawPath(bodyP, p);
            p.setColor(0x1AFFFFFF); c.drawRect(l, belt, r, belt + h * 0.05f, p);
            p.setStyle(android.graphics.Paint.Style.STROKE); p.setStrokeWidth(dp(0.8f)); p.setColor(0x33000000); c.drawPath(bodyP, p); p.setStyle(android.graphics.Paint.Style.FILL);
            // windows
            p.setColor(0xFF2F3B4A);
            android.graphics.Path win = new android.graphics.Path();
            float wt = roof + h * 0.04f, wb = belt - h * 0.03f;
            if (suv) { win.moveTo(l + w * 0.25f, wb); win.lineTo(l + w * 0.32f, wt); win.lineTo(r - w * 0.14f, wt); win.lineTo(r - w * 0.1f, wb); }
            else { win.moveTo(l + w * 0.28f, wb); win.lineTo(l + w * 0.38f, wt); win.lineTo(r - w * 0.32f, wt); win.lineTo(r - w * 0.2f, wb); }
            win.close(); c.drawPath(win, p);
            p.setColor(lighten(body)); 
            float px = suv ? w * 0.52f : w * 0.5f;
            c.drawRect(px, wt, px + dp(2.5f), wb, p);
            if (suv) c.drawRect(w * 0.72f, wt, w * 0.72f + dp(2.5f), wb, p);
            p.setColor(0x55FFFFFF); c.drawRect(l + w * 0.36f, wt + dp(2), l + w * 0.42f, wt + dp(4), p);
            // lights + handle
            p.setColor(0xFFFFD86B); c.drawRoundRect(new android.graphics.RectF(l + dp(1), belt + h * 0.04f, l + w * 0.06f, belt + h * 0.1f), dp(2), dp(2), p);
            p.setColor(0xFFE11D48); c.drawRoundRect(new android.graphics.RectF(r - w * 0.04f, belt + h * 0.03f, r - dp(1), belt + h * 0.09f), dp(2), dp(2), p);
            p.setColor(0x44000000); c.drawLine(w * 0.3f, base - h * 0.02f, w * 0.7f, base - h * 0.02f, p);
            // wheels
            float wr = h * 0.13f;
            for (float x : new float[]{l + w * 0.2f, r - w * 0.2f}) {
                p.setColor(0xFF111111); c.drawCircle(x, base, wr, p);
                p.setColor(0xFFB8BCC2); c.drawCircle(x, base, wr * 0.55f, p);
                p.setColor(0xFF6B7280); c.drawCircle(x, base, wr * 0.2f, p);
            }
        }
        int lighten(int col) {
            int r = Math.min(255, Color.red(col) + 40), g = Math.min(255, Color.green(col) + 40), b = Math.min(255, Color.blue(col) + 40);
            return Color.rgb(r, g, b);
        }
    }

    /** Drawn driver portrait (real app: driver uploads selfie). */
    class FaceArt extends View {
        int[] f;
        FaceArt(int[] f) { super(CabScreen.this); this.f = f; }
        @Override protected void onDraw(android.graphics.Canvas c) {
            float w = getWidth(), h = getHeight(), cx = w / 2;
            android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
            android.graphics.Path clip = new android.graphics.Path();
            clip.addCircle(cx, h / 2, w / 2, android.graphics.Path.Direction.CW);
            c.save(); c.clipPath(clip);
            p.setColor(0xFFDDE9E0); c.drawRect(0, 0, w, h, p);
            p.setColor(f[1]); c.drawOval(new android.graphics.RectF(w * 0.08f, h * 0.68f, w * 0.92f, h * 1.35f), p);
            p.setColor(Color.WHITE); 
            android.graphics.Path col = new android.graphics.Path();
            col.moveTo(cx - w * 0.12f, h * 0.7f); col.lineTo(cx, h * 0.84f); col.lineTo(cx + w * 0.12f, h * 0.7f); col.close(); c.drawPath(col, p);
            p.setColor(f[0]); c.drawRect(cx - w * 0.08f, h * 0.55f, cx + w * 0.08f, h * 0.72f, p);
            c.drawOval(new android.graphics.RectF(cx - w * 0.21f, h * 0.2f, cx + w * 0.21f, h * 0.66f), p);
            p.setColor(f[2]);
            c.drawArc(new android.graphics.RectF(cx - w * 0.23f, h * 0.14f, cx + w * 0.23f, h * 0.5f), 180, 180, true, p);
            c.drawRoundRect(new android.graphics.RectF(cx - w * 0.1f, h * 0.5f, cx + w * 0.1f, h * 0.535f), dp(2), dp(2), p);
            p.setColor(0xFF1A1A1A); c.drawCircle(cx - w * 0.08f, h * 0.42f, w * 0.022f, p); c.drawCircle(cx + w * 0.08f, h * 0.42f, w * 0.022f, p);
            c.restore();
        }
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
        c.addView(seatStrip(s[3], Integer.parseInt(s[4]), idx), U.lpm(this, -1, -2, 0, 8, 0, 0));
        // row 4: driver strip
        View sep = new View(this);
        sep.setBackgroundColor(0xFFF0F2EE);
        c.addView(sep, U.lpm(this, -1, 1, 0, 9, 0, 8));
        LinearLayout dr = U.row(this);
        dr.setGravity(Gravity.CENTER_VERTICAL);
        dr.addView(new FaceArt(FACE[idx % FACE.length]), new LinearLayout.LayoutParams(dp(32), dp(32)));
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
        TextView bk = U.text(this, "Book", 13, Color.WHITE, U.BOLD);
        bk.setGravity(Gravity.CENTER);
        bk.setBackground(U.ripple(U.round(SAFFRON, dp(12)), 0x33FFFFFF));
        bk.setPadding(dp(18), dp(7), dp(18), dp(7));
        dr.addView(bk);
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

    // ================= in-app booking + live location (design) =================

    /** Drawn mini map: soft roads, route Ahmedabad -> Bhuj, driver car marker at progress. */
    class RouteMap extends View {
        float progress; String carLabel; boolean pickupPin;
        RouteMap(float progress, String carLabel, boolean pickupPin) { super(CabScreen.this); this.progress = progress; this.carLabel = carLabel; this.pickupPin = pickupPin; }
        @Override protected void onDraw(android.graphics.Canvas c) {
            int w = getWidth(), h = getHeight();
            android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
            p.setColor(0xFFEFF3EC); c.drawRect(0, 0, w, h, p);
            // water + parks
            p.setColor(0xFFDCEBF5); c.drawCircle(w * 0.08f, h * 0.15f, dp(46), p);
            p.setColor(0xFFDDEEDC); c.drawCircle(w * 0.9f, h * 0.85f, dp(40), p); c.drawCircle(w * 0.55f, h * 0.1f, dp(26), p);
            // minor roads
            p.setColor(Color.WHITE); p.setStrokeWidth(dp(5)); p.setStyle(android.graphics.Paint.Style.STROKE);
            for (int i = 1; i < 5; i++) { c.drawLine(0, h * i / 5f + dp(8) * (i % 2), w, h * i / 5f - dp(10), p); }
            for (int i = 1; i < 4; i++) { c.drawLine(w * i / 4f, 0, w * i / 4f + dp(16), h, p); }
            // route path
            android.graphics.Path path = new android.graphics.Path();
            float sx = w * 0.88f, sy = h * 0.8f, ex = w * 0.12f, ey = h * 0.24f;
            path.moveTo(sx, sy);
            path.cubicTo(w * 0.62f, h * 0.95f, w * 0.48f, h * 0.2f, ex, ey);
            p.setColor(0x33035E43); p.setStrokeWidth(dp(9)); p.setStrokeCap(android.graphics.Paint.Cap.ROUND); c.drawPath(path, p);
            android.graphics.PathMeasure pm = new android.graphics.PathMeasure(path, false);
            float len = pm.getLength();
            android.graphics.Path done = new android.graphics.Path();
            pm.getSegment(0, len * progress, done, true);
            p.setColor(BRAND_GREEN); p.setStrokeWidth(dp(5)); c.drawPath(done, p);
            p.setPathEffect(new android.graphics.DashPathEffect(new float[]{dp(6), dp(6)}, 0));
            android.graphics.Path rest = new android.graphics.Path();
            pm.getSegment(len * progress, len, rest, true);
            p.setColor(0xFF7FA98F); p.setStrokeWidth(dp(3)); c.drawPath(rest, p);
            p.setPathEffect(null);
            // endpoints
            p.setStyle(android.graphics.Paint.Style.FILL);
            p.setColor(Color.WHITE); c.drawCircle(sx, sy, dp(8), p);
            p.setColor(BRAND_GREEN); c.drawCircle(sx, sy, dp(5), p);
            p.setColor(SAFFRON); c.drawCircle(ex, ey, dp(9), p);
            p.setColor(Color.WHITE); c.drawCircle(ex, ey, dp(3.5f), p);
            p.setTextSize(dp(11)); p.setTypeface(U.BOLD); p.setColor(0xFF1F2937);
            c.drawText("Ahmedabad", sx - dp(62), sy + dp(22), p);
            c.drawText("Bhuj", ex - dp(10), ey - dp(14), p);
            float[] pos = new float[2];
            if (pickupPin) {
                pm.getPosTan(len * Math.min(1f, progress + 0.18f), pos, null);
                p.setColor(0xFF2563EB); c.drawCircle(pos[0], pos[1], dp(7), p);
                p.setColor(Color.WHITE); c.drawCircle(pos[0], pos[1], dp(2.5f), p);
                p.setColor(0xFF1E3A8A); c.drawText("Aapka pickup", pos[0] + dp(10), pos[1] + dp(4), p);
            }
            pm.getPosTan(len * progress, pos, null);
            p.setColor(0x33035E43); c.drawCircle(pos[0], pos[1], dp(20), p);
            p.setColor(Color.WHITE); c.drawCircle(pos[0], pos[1], dp(13), p);
            p.setColor(BRAND_GREEN); c.drawCircle(pos[0], pos[1], dp(10.5f), p);
            p.setColor(Color.WHITE); p.setTextSize(dp(11)); p.setTextAlign(android.graphics.Paint.Align.CENTER);
            c.drawText("🚕", pos[0], pos[1] + dp(4), p);
            if (carLabel != null) {
                p.setTextSize(dp(10.5f));
                float tw = p.measureText(carLabel) + dp(14);
                android.graphics.RectF r = new android.graphics.RectF(pos[0] - tw / 2, pos[1] - dp(42), pos[0] + tw / 2, pos[1] - dp(22));
                p.setColor(0xFF111827); c.drawRoundRect(r, dp(10), dp(10), p);
                p.setColor(Color.WHITE); c.drawText(carLabel, pos[0], pos[1] - dp(28), p);
            }
            p.setTextAlign(android.graphics.Paint.Align.LEFT);
        }
    }

    View mapCard(float progress, String label, boolean pickup, int hDp) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.round(Color.WHITE, dp(18)));
        f.setClipToOutline(true);
        f.addView(new RouteMap(progress, label, pickup), new FrameLayout.LayoutParams(-1, dp(hDp)));
        TextView live = U.text(this, "● LIVE · 1 min pehle", 10.5f, Color.WHITE, U.BOLD);
        live.setBackground(U.round(0xE6DC2626, dp(10)));
        live.setPadding(dp(8), dp(3), dp(8), dp(3));
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-2, -2);
        lp.gravity = Gravity.TOP | Gravity.END;
        lp.setMargins(0, dp(10), dp(10), 0);
        f.addView(live, lp);
        return f;
    }

    View tripMini(String[] s) {
        LinearLayout c = U.row(this);
        c.setGravity(Gravity.CENTER_VERTICAL);
        c.setBackground(U.round(FIELD, dp(14)));
        c.setPadding(dp(12), dp(10), dp(12), dp(10));
        LinearLayout a = U.col(this);
        a.addView(U.text(this, "Ahmedabad → Bhuj", 14, U.INK, U.BOLD));
        a.addView(U.text(this, "Sat 6 Dec · " + s[0] + " · " + s[2] + " · " + s[12], 11, U.MUTED, U.MEDIUM));
        c.addView(a, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(tag(L.f("%s seats khali", s[4]), GREEN_SOFT, BRAND_GREEN));
        return c;
    }

    View kv(String k, String v, boolean bold) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(3), 0, dp(3));
        r.addView(U.text(this, k, 12.5f, bold ? U.INK : U.MUTED, bold ? U.BOLD : U.MEDIUM), new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(U.text(this, v, bold ? 15 : 12.5f, bold ? BRAND_GREEN : U.INK, U.BOLD));
        return r;
    }

    LinearLayout card() {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(18)));
        U.soft(c);
        c.setPadding(dp(14), dp(12), dp(14), dp(12));
        page.addView(c, U.lpm(this, -1, -2, 14, 0, 14, 10));
        return c;
    }

    // ---------- 5. customer: book seat in app ----------

    void book() {
        String[] s = SAMPLE[0];
        header("Step 1/2", "Seat book karo", "Driver app me confirm karega", 52);
        LinearLayout c = overlapCard(38);
        form = c;
        c.addView(tripMini(s));
        LinearLayout dr = U.row(this);
        dr.setGravity(Gravity.CENTER_VERTICAL);
        dr.setPadding(0, dp(10), 0, 0);
        TextView av = U.text(this, "I", 12, Color.WHITE, U.BOLD);
        av.setGravity(Gravity.CENTER);
        av.setBackground(U.round(BRAND_GREEN, dp(13)));
        dr.addView(av, new LinearLayout.LayoutParams(dp(26), dp(26)));
        dr.addView(U.text(this, "  Imran Khan ✓  ·  ★ 4.9  ·  212 trips", 12, INK2, U.BOLD));
        c.addView(dr);
        group("Seat chuno");
        c.addView(seatPicker("SUV", 4), U.lpm(this, -1, -2, 0, 4, 0, 0));
        group("Pickup kahan se?");
        c.addView(choiceRow(new String[][]{{"Paldi", "Driver ka point"}, {"Iskcon", "+10 min"}, {"📍 Meri jagah", "Live location"}}, 2));
        group("Savari");
        two(fieldBox("Naam", "Rahul Shah", 0), fieldBox("Mobile", "98765 43210", 0));
        LinearLayout fare = U.col(this);
        fare.setBackground(U.round(0xFFFFF8F0, dp(14)));
        fare.setPadding(dp(12), dp(8), dp(12), dp(8));
        fare.addView(kv("Seat 3, 4 × ₹900", "₹1,800", false));
        fare.addView(kv("Booking fee", "₹0", false));
        View sep = new View(this); sep.setBackgroundColor(0xFFF3DFC8);
        fare.addView(sep, U.lpm(this, -1, 1, 0, 4, 0, 4));
        fare.addView(kv("Driver ko dena (cash/UPI)", "₹1,800", true));
        c.addView(fare, U.lpm(this, -1, -2, 0, 12, 0, 0));
        TextView go = U.button(this, "Booking request bhejo", SAFFRON, Color.WHITE, R.drawable.ic_send);
        c.addView(go, U.lpm(this, -1, -2, 0, 12, 0, 0));
        c.addView(note("Driver 15 minute me app me confirm karega. Confirm hote hi aapko 🔔 aayega."));

        sectionTitle("Kaise hota hai", null);
        LinearLayout row = U.row(this);
        row.setPadding(dp(10), 0, dp(10), 0);
        String[][] how = {{"1", "Request bhejo", "App me seat chuno"}, {"2", "Driver confirm", "App me ✓ karega"}, {"3", "Live dekho", "Gaadi kahan hai"}};
        for (String[] b : how) {
            LinearLayout box = U.col(this);
            box.setBackground(U.round(Color.WHITE, dp(16)));
            U.soft(box);
            box.setPadding(dp(10), dp(10), dp(10), dp(10));
            TextView e = U.text(this, b[0], 12, Color.WHITE, U.BOLD);
            e.setGravity(Gravity.CENTER);
            e.setBackground(U.round(SAFFRON, dp(11)));
            box.addView(e, new LinearLayout.LayoutParams(dp(22), dp(22)));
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

    // ---------- 6. customer: booking confirmed + live driver ----------

    View stepper(String[] names, int at) {
        LinearLayout st = U.row(this);
        st.setGravity(Gravity.TOP);
        for (int i = 0; i < names.length; i++) {
            LinearLayout col = U.col(this);
            col.setGravity(Gravity.CENTER_HORIZONTAL);
            boolean done = i <= at;
            TextView n = U.text(this, done ? "✓" : String.valueOf(i + 1), 11, done ? Color.WHITE : U.MUTED, U.BOLD);
            n.setGravity(Gravity.CENTER);
            n.setBackground(i == at ? U.round(SAFFRON, dp(11)) : done ? U.round(BRAND_GREEN, dp(11)) : U.roundStroke(Color.WHITE, dp(11), dp(2), LINE));
            col.addView(n, new LinearLayout.LayoutParams(dp(22), dp(22)));
            TextView l = U.text(this, names[i], 10, i == at ? U.INK : U.MUTED, U.BOLD);
            l.setGravity(Gravity.CENTER);
            l.setPadding(0, dp(4), 0, 0);
            col.addView(l, new LinearLayout.LayoutParams(-1, -2));
            st.addView(col, new LinearLayout.LayoutParams(0, -2, 1));
        }
        return st;
    }

    void status() {
        String[] s = SAMPLE[0];
        header("SZ-CAB-2417", "Booking confirmed", "Driver ne aapki 2 seats pakki kar di", 52);
        LinearLayout c = overlapCard(38);
        c.addView(stepper(new String[]{"Request", "Confirmed", "Raste me", "Pahunche"}, 2));
        c.addView(mapCard(0.32f, "Bavla ke paas · 60 km/h", true, 190), U.lpm(this, -1, -2, 0, 12, 0, 0));
        LinearLayout eta = U.row(this);
        eta.setGravity(Gravity.CENTER_VERTICAL);
        eta.setPadding(0, dp(10), 0, 0);
        LinearLayout ea = U.col(this);
        ea.addView(U.text(this, "Gaadi 25 min me pickup pe", 15, U.INK, U.BOLD));
        ea.addView(U.text(this, "18 km door · 6:42 AM tak pahunchegi", 11.5f, U.MUTED, U.MEDIUM));
        eta.addView(ea, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout otp = U.col(this);
        otp.setGravity(Gravity.CENTER);
        otp.setBackground(U.roundStroke(GREEN_SOFT, dp(12), dp(1), 0xFFBFDCC9));
        otp.setPadding(dp(12), dp(5), dp(12), dp(5));
        otp.addView(U.text(this, "Boarding OTP", 9.5f, BRAND_GREEN, U.BOLD));
        otp.addView(U.text(this, "4 7 1 9", 17, BRAND_GREEN, U.BOLD));
        eta.addView(otp);
        c.addView(eta);

        LinearLayout d = card();
        LinearLayout dr = U.row(this);
        dr.setGravity(Gravity.CENTER_VERTICAL);
        TextView av = U.text(this, "I", 15, Color.WHITE, U.BOLD);
        av.setGravity(Gravity.CENTER);
        av.setBackground(U.round(BRAND_GREEN, dp(19)));
        dr.addView(av, new LinearLayout.LayoutParams(dp(38), dp(38)));
        LinearLayout dn = U.col(this);
        dn.setPadding(dp(10), 0, 0, 0);
        dn.addView(U.text(this, "Imran Khan ✓", 14, U.INK, U.BOLD));
        dn.addView(U.text(this, "★ 4.9 · Maruti Ertiga · White", 11.5f, U.MUTED, U.MEDIUM));
        dr.addView(dn, new LinearLayout.LayoutParams(0, -2, 1));
        TextView plate = U.text(this, "GJ 12 AB 4521", 12, U.INK, U.BOLD);
        plate.setBackground(U.roundStroke(0xFFFFF7D6, dp(6), dp(1), 0xFFE5C64A));
        plate.setPadding(dp(8), dp(4), dp(8), dp(4));
        dr.addView(plate);
        d.addView(dr);
        View sep = new View(this); sep.setBackgroundColor(0xFFF0F2EE);
        d.addView(sep, U.lpm(this, -1, 1, 0, 10, 0, 6));
        d.addView(kv("Pickup", "Meri jagah · Vastrapur", false));
        d.addView(kv("Nikalna", "Sat 6 Dec · 6:00 AM", false));
        d.addView(kv("Seats", "2 (Seat 3, 4)", false));
        d.addView(kv("Driver ko dena", "₹1,800", true));
        LinearLayout acts = U.row(this);
        acts.setPadding(0, dp(10), 0, 0);
        String[] an = {"💬 Message", "📤 Share trip", "✕ Cancel"};
        for (int i = 0; i < an.length; i++) {
            TextView t = U.text(this, an[i], 12, i == 2 ? 0xFFDC2626 : BRAND_GREEN, U.BOLD);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, dp(9), 0, dp(9));
            t.setBackground(U.round(i == 2 ? 0xFFFDECEC : GREEN_SOFT, dp(12)));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.leftMargin = dp(6);
            acts.addView(t, lp);
        }
        d.addView(acts);

        sectionTitle("Updates", null);
        LinearLayout u = card();
        String[][] ups = {{"6:16 AM", "Imran ne trip shuru ki, live location on"}, {"Kal 9:12 PM", "Driver ne booking confirm ki ✓"}, {"Kal 9:05 PM", "Aapne 2 seats ki request bheji"}};
        for (String[] x : ups) {
            LinearLayout r = U.row(this);
            r.setPadding(0, dp(4), 0, dp(4));
            TextView dot = U.text(this, "●", 10, BRAND_GREEN, U.BOLD);
            r.addView(dot);
            r.addView(U.text(this, "  " + x[1], 12.5f, U.INK, U.MEDIUM), new LinearLayout.LayoutParams(0, -2, 1));
            r.addView(U.text(this, x[0], 11, U.MUTED, U.MEDIUM));
            u.addView(r);
        }
    }

    // ---------- 7. driver: booking requests ----------

    void requests() {
        header("2 naye", "Booking requests", "Ahmedabad → Bhuj · Sat 6 Dec · 6:00 AM", 16);
        LinearLayout sum = U.row(this);
        sum.setPadding(dp(14), dp(12), dp(14), dp(2));
        String[][] ss = {{"6", "Kul seats"}, {"2", "Confirmed"}, {"3", "Request"}, {"1", "Khali"}};
        for (int i = 0; i < ss.length; i++) {
            LinearLayout b = U.col(this);
            b.setGravity(Gravity.CENTER);
            b.setBackground(U.round(i == 2 ? 0xFFFFF1E2 : Color.WHITE, dp(14)));
            U.soft(b);
            b.setPadding(0, dp(8), 0, dp(8));
            TextView a = U.text(this, ss[i][0], 18, i == 2 ? SAFFRON : i == 1 ? BRAND_GREEN : U.INK, U.BOLD); a.setGravity(Gravity.CENTER);
            b.addView(a, new LinearLayout.LayoutParams(-1, -2));
            TextView l = U.text(this, ss[i][1], 10.5f, U.MUTED, U.BOLD); l.setGravity(Gravity.CENTER);
            b.addView(l, new LinearLayout.LayoutParams(-1, -2));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.leftMargin = dp(6);
            sum.addView(b, lp);
        }
        page.addView(sum);
        sectionTitle("Naye requests", "Jaldi jawab do");
        String[][] req = {{"Rahul Shah", "2 seats", "Pickup: Vastrapur (live location)", "₹1,800", "3 min pehle"}, {"Priya Joshi", "1 seat", "Pickup: Paldi (aapka point)", "₹900", "12 min pehle"}};
        for (String[] r : req) {
            LinearLayout c = card();
            LinearLayout top = U.row(this);
            top.setGravity(Gravity.CENTER_VERTICAL);
            TextView av = U.text(this, r[0].substring(0, 1), 13, Color.WHITE, U.BOLD);
            av.setGravity(Gravity.CENTER);
            av.setBackground(U.round(0xFF2563EB, dp(16)));
            top.addView(av, new LinearLayout.LayoutParams(dp(32), dp(32)));
            LinearLayout nm = U.col(this);
            nm.setPadding(dp(10), 0, 0, 0);
            nm.addView(U.text(this, r[0] + " · " + r[1], 14, U.INK, U.BOLD));
            nm.addView(U.text(this, r[2], 11.5f, U.MUTED, U.MEDIUM));
            top.addView(nm, new LinearLayout.LayoutParams(0, -2, 1));
            LinearLayout pr = U.col(this);
            pr.setGravity(Gravity.END);
            pr.addView(U.text(this, r[3], 16, BRAND_GREEN, U.BOLD));
            pr.addView(U.text(this, r[4], 10.5f, U.MUTED, U.MEDIUM));
            top.addView(pr);
            c.addView(top);
            LinearLayout acts = U.row(this);
            acts.setPadding(0, dp(10), 0, 0);
            TextView no = U.text(this, "✕  Mana karo", 13, 0xFFDC2626, U.BOLD);
            no.setGravity(Gravity.CENTER);
            no.setPadding(0, dp(10), 0, dp(10));
            no.setBackground(U.round(0xFFFDECEC, dp(12)));
            acts.addView(no, new LinearLayout.LayoutParams(0, -2, 1));
            TextView yes = U.text(this, "✓  Confirm karo", 13, Color.WHITE, U.BOLD);
            yes.setGravity(Gravity.CENTER);
            yes.setPadding(0, dp(10), 0, dp(10));
            yes.setBackground(U.round(BRAND_GREEN, dp(12)));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1.4f);
            lp.leftMargin = dp(8);
            acts.addView(yes, lp);
            c.addView(acts);
        }
        sectionTitle("Confirmed savari", "2 seats");
        LinearLayout c = card();
        String[][] ok = {{"Amit Patel", "2 seats · Paldi · OTP se board", "₹1,800"}};
        for (String[] o : ok) {
            LinearLayout r = U.row(this);
            r.setGravity(Gravity.CENTER_VERTICAL);
            TextView av = U.text(this, "A", 13, Color.WHITE, U.BOLD);
            av.setGravity(Gravity.CENTER);
            av.setBackground(U.round(BRAND_GREEN, dp(16)));
            r.addView(av, new LinearLayout.LayoutParams(dp(32), dp(32)));
            LinearLayout nm = U.col(this);
            nm.setPadding(dp(10), 0, 0, 0);
            nm.addView(U.text(this, o[0] + " ✓", 14, U.INK, U.BOLD));
            nm.addView(U.text(this, o[1], 11.5f, U.MUTED, U.MEDIUM));
            r.addView(nm, new LinearLayout.LayoutParams(0, -2, 1));
            r.addView(U.text(this, o[2], 14, U.INK, U.BOLD));
            c.addView(r);
        }
        TextView start = U.button(this, "Trip shuru karo · live location on", SAFFRON, Color.WHITE, R.drawable.ic_car);
        page.addView(start, U.lpm(this, -1, -2, 14, 8, 14, 0));
        TextView n = note("Trip shuru karte hi confirmed savari ko aapki gaadi map pe live dikhegi.");
        n.setPadding(dp(28), dp(8), dp(28), 0);
        page.addView(n);
    }

    // ---------- 8. driver: on trip, sharing live location ----------

    void onTrip() {
        header("● Live", "Trip chal rahi hai", "Location share ho rahi hai · 3 savari", 16);
        LinearLayout m = U.col(this);
        m.addView(mapCard(0.32f, "Aap yahan ho", false, 210));
        page.addView(m, U.lpm(this, -1, -2, 14, 12, 14, 0));
        LinearLayout sh = U.row(this);
        sh.setGravity(Gravity.CENTER_VERTICAL);
        sh.setBackground(U.round(GREEN_SOFT, dp(14)));
        sh.setPadding(dp(12), dp(10), dp(12), dp(10));
        LinearLayout tx = U.col(this);
        tx.addView(U.text(this, "📡 Live location ON", 13.5f, BRAND_GREEN, U.BOLD));
        tx.addView(U.text(this, "Har 30 second update · app band ho to bhi", 11, INK2, U.MEDIUM));
        sh.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        TextView sw = U.text(this, "ON", 11, Color.WHITE, U.BOLD);
        sw.setBackground(U.round(BRAND_GREEN, dp(10)));
        sw.setPadding(dp(10), dp(4), dp(10), dp(4));
        sh.addView(sw);
        page.addView(sh, U.lpm(this, -1, -2, 14, 10, 14, 0));
        sectionTitle("Pickup list", "Raste ke kram se");
        String[][] pk = {{"Rahul Shah", "2 seats · Vastrapur · 18 km", "OTP daalo", "0"}, {"Amit Patel", "2 seats · Paldi · Boarded 6:05 AM", "✓ Baith gaye", "1"}, {"Priya Joshi", "1 seat · Paldi · Boarded 6:05 AM", "✓ Baith gaye", "1"}};
        for (String[] p : pk) {
            LinearLayout c = card();
            LinearLayout r = U.row(this);
            r.setGravity(Gravity.CENTER_VERTICAL);
            boolean done = "1".equals(p[3]);
            TextView av = U.text(this, p[0].substring(0, 1), 13, Color.WHITE, U.BOLD);
            av.setGravity(Gravity.CENTER);
            av.setBackground(U.round(done ? BRAND_GREEN : 0xFF2563EB, dp(16)));
            r.addView(av, new LinearLayout.LayoutParams(dp(32), dp(32)));
            LinearLayout nm = U.col(this);
            nm.setPadding(dp(10), 0, 0, 0);
            nm.addView(U.text(this, p[0], 14, U.INK, U.BOLD));
            nm.addView(U.text(this, p[1], 11.5f, U.MUTED, U.MEDIUM));
            r.addView(nm, new LinearLayout.LayoutParams(0, -2, 1));
            TextView b = U.text(this, p[2], 12, done ? BRAND_GREEN : Color.WHITE, U.BOLD);
            b.setBackground(U.round(done ? GREEN_SOFT : SAFFRON, dp(12)));
            b.setPadding(dp(10), dp(6), dp(10), dp(6));
            r.addView(b);
            c.addView(r);
        }
        TextView end = U.button(this, "Bhuj pahunch gaye · Trip khatam", BRAND_GREEN, Color.WHITE, R.drawable.ic_check);
        page.addView(end, U.lpm(this, -1, -2, 14, 6, 14, 0));
    }

    // ---------- seat visuals ----------

    static int totalSeats(String type) { return "Sedan".equals(type) ? 4 : "Premium".equals(type) ? 7 : 6; }
    static int[][] rows(String type) { return "Sedan".equals(type) ? new int[][]{{1}, {2, 3, 4}} : "Premium".equals(type) ? new int[][]{{1}, {2, 3, 4}, {5, 6, 7}} : new int[][]{{1}, {2, 3, 4}, {5, 6}}; }
    static final int[] BOOK_ORDER = {2, 1, 5, 3, 6, 4, 7};
    static boolean booked(int seat, int total, int left) {
        int k = total - left;
        for (int i = 0, n = 0; i < BOOK_ORDER.length && n < k; i++) { if (BOOK_ORDER[i] > total) continue; if (BOOK_ORDER[i] == seat) return true; n++; }
        return false;
    }
    static final int SEAT_FREE = 0xFF16A34A, SEAT_TAKEN = 0xFFC9CDD2, SEAT_MINE = SAFFRON;

    /** small seat icon: backrest + cushion */
    class SeatIcon extends View {
        int color; String label;
        SeatIcon(int color, String label) { super(CabScreen.this); this.color = color; this.label = label; }
        @Override protected void onDraw(android.graphics.Canvas c) {
            float w = getWidth(), h = getHeight();
            android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
            p.setColor(color);
            c.drawRoundRect(new android.graphics.RectF(w * 0.12f, 0, w * 0.88f, h * 0.3f), w * 0.15f, w * 0.15f, p);
            c.drawRoundRect(new android.graphics.RectF(0, h * 0.36f, w, h), w * 0.2f, w * 0.2f, p);
            if (label != null) {
                p.setColor(Color.WHITE); p.setTypeface(U.BOLD); p.setTextSize(h * 0.42f); p.setTextAlign(android.graphics.Paint.Align.CENTER);
                c.drawText(label, w / 2, h * 0.82f, p);
            }
        }
    }

    View seatStrip(String type, int left, int idx) {
        int total = totalSeats(type);
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setBackground(U.round(FIELD, dp(12)));
        r.setPadding(dp(10), dp(7), dp(10), dp(7));
        r.addView(U.text(this, "Seats", 11, U.MUTED, U.BOLD), U.lpm(this, -2, -2, 0, 0, 8, 0));
        int[][] rw = rows(type);
        for (int ri = 0; ri < rw.length; ri++) {
            LinearLayout g = U.row(this);
            if (ri == 0) g.addView(new SeatIcon(0xFF4B5563, null), U.lpm(this, dp(15), dp(16), 0, 0, 3, 0)); // driver
            for (int sN : rw[ri]) g.addView(new SeatIcon(booked(sN, total, left) ? SEAT_TAKEN : SEAT_FREE, null), U.lpm(this, dp(15), dp(16), 0, 0, 3, 0));
            r.addView(g, U.lpm(this, -2, -2, 0, 0, 8, 0));
        }
        r.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        TextView t = U.text(this, left + "/" + total + " khali", 12, left <= 2 ? SAFFRON : SEAT_FREE, U.BOLD);
        r.addView(t);
        return r;
    }

    View legend(int color, String label) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.addView(new SeatIcon(color, null), new LinearLayout.LayoutParams(dp(13), dp(14)));
        r.addView(U.text(this, " " + label, 11, INK2, U.BOLD));
        return r;
    }

    /** top-down car with tappable seats (design: seats 2,3 picked) */
    View seatPicker(String type, int left) {
        int total = totalSeats(type);
        LinearLayout wrap = U.col(this);
        wrap.setGravity(Gravity.CENTER_HORIZONTAL);
        wrap.setBackground(U.roundStroke(FIELD, dp(14), dp(1), LINE));
        wrap.setPadding(dp(12), dp(12), dp(12), dp(10));
        LinearLayout car = U.col(this);
        car.setGravity(Gravity.CENTER_HORIZONTAL);
        GradientDrawable body = new GradientDrawable();
        body.setColor(Color.WHITE);
        body.setStroke(dp(2), 0xFFCBD5CE);
        body.setCornerRadii(new float[]{dp(46), dp(46), dp(46), dp(46), dp(22), dp(22), dp(22), dp(22)});
        car.setBackground(body);
        car.setPadding(dp(16), dp(14), dp(16), dp(14));
        View glass = new View(this);
        glass.setBackground(U.round(0xFFDCE7F2, dp(10)));
        car.addView(glass, U.lpm(this, dp(120), dp(14), 0, 0, 0, 10));
        int[][] rw = rows(type);
        for (int ri = 0; ri < rw.length; ri++) {
            LinearLayout row = U.row(this);
            row.setGravity(Gravity.CENTER);
            if (ri == 0) {
                LinearLayout dcol = U.col(this);
                dcol.setGravity(Gravity.CENTER_HORIZONTAL);
                dcol.addView(new SeatIcon(0xFF4B5563, "D"), new LinearLayout.LayoutParams(dp(36), dp(38)));
                row.addView(dcol, U.lpm(this, -2, -2, 0, 0, 30, 0));
            }
            for (int sN : rw[ri]) {
                boolean b = booked(sN, total, left), mine = !b && (sN == 3 || sN == 4) ;
                int col = b ? SEAT_TAKEN : mine ? SEAT_MINE : SEAT_FREE;
                row.addView(new SeatIcon(col, String.valueOf(sN)), U.lpm(this, dp(36), dp(38), 4, 0, 4, 0));
            }
            car.addView(row, U.lpm(this, -2, -2, 0, ri == 0 ? 0 : 10, 0, 0));
        }
        wrap.addView(car, new LinearLayout.LayoutParams(-2, -2));
        LinearLayout lg = U.row(this);
        lg.setGravity(Gravity.CENTER);
        lg.setPadding(0, dp(10), 0, 0);
        lg.addView(legend(SEAT_FREE, "Khali"), U.lpm(this, -2, -2, 0, 0, 14, 0));
        lg.addView(legend(SEAT_TAKEN, "Bhari"), U.lpm(this, -2, -2, 0, 0, 14, 0));
        lg.addView(legend(SEAT_MINE, "Aapki"), U.lpm(this, -2, -2, 0, 0, 0, 0));
        wrap.addView(lg, new LinearLayout.LayoutParams(-1, -2));
        TextView sel = U.text(this, "2 seats chuni: Seat 3, 4  ·  ya poori cab ₹3,800", 11.5f, SAFFRON, U.BOLD);
        sel.setGravity(Gravity.CENTER);
        sel.setPadding(0, dp(6), 0, 0);
        wrap.addView(sel, new LinearLayout.LayoutParams(-1, -2));
        return wrap;
    }
}
