package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;

import android.animation.ObjectAnimator;
import android.animation.ValueAnimator;
import android.app.Dialog;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.DashPathEffect;
import android.graphics.Paint;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.ShapeDrawable;
import android.graphics.drawable.shapes.RectShape;
import android.os.Bundle;
import android.os.Handler;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Kutch ST bus timetable: pick From and To, see every bus with time, type, route and fare. */
public class BusScreen extends Screen {
    static final String[][] POPULAR = {
            {"Bhuj", "Mandvi"}, {"Bhuj", "Mundra"}, {"Bhuj", "Gandhidham"}, {"Bhuj", "Naliya"},
            {"Bhuj", "Nakhatrana"}, {"Bhuj", "Anjar"}, {"Bhuj", "Narayan Sarovar"}, {"Bhuj", "Mata no Madh"},
            {"Bhuj", "Ahmedabad"}, {"Gandhidham", "Bhuj"}, {"Mandvi", "Bhuj"},
    };
    static final String[] SLOT_NAMES = {"Sab", "Subah", "Dopahar", "Shaam", "Raat"};
    static final String[] SLOT_EMOJI = {"🚌", "🌅", "☀️", "🌇", "🌙"};
    static final String[] SLOT_HINT = {"", "4 se 12 baje", "12 se 5 baje", "5 se 9 baje", "9 baje ke baad"};
    static final Map<String, String> EMOJI = new HashMap<>();
    static {
        String[][] e = {{"Bhuj", "🏰"}, {"Mandvi", "🏖️"}, {"Mundra", "⚓"}, {"Gandhidham", "🏙️"}, {"Adipur", "🏘️"},
                {"Anjar", "🏘️"}, {"Bhachau", "🛤️"}, {"Rapar", "🌾"}, {"Nakhatrana", "🌄"}, {"Naliya", "🌾"},
                {"Mata no Madh", "🛕"}, {"Narayan Sarovar", "🛕"}, {"Koteshwar", "🛕"}, {"Dayapar", "🌵"},
                {"Khavda", "🏺"}, {"Dhordo", "🏜️"}, {"Gadhsisa", "🌳"}, {"Dudhai", "🌳"}, {"Ahmedabad", "🕌"},
                {"Rajkot", "🏙️"}, {"Jamnagar", "🦩"}, {"Morbi", "🕰️"}};
        for (String[] x : e) EMOJI.put(x[0], x[1]);
    }

    public String from = "Bhuj", to = "Mandvi";
    int slot = 0;
    LinearLayout content, results;
    ScrollView sv;
    TextView nextWhen;
    Bus.Trip nextTrip;
    final Handler ui = new Handler();
    final Runnable tick = new Runnable() {
        public void run() {
            updateNext();
            ui.postDelayed(this, 20000);
        }
    };

    int dp(float v) { return U.dp(this, v); }
    static String emoji(String place) { String e = EMOJI.get(place); return e == null ? "📍" : e; }
    static String gu(String place) { Bus.Place p = Bus.place(place); return p == null ? "" : p.gu; }

    @Override
    public void onCreate(Bundle state) {
        Fonts.init(this);
        getActivity().setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));
        getWindow().setNavigationBarColor(U.BG);
        from = Live.prefs(this).getString("bus_from", from);
        to = Live.prefs(this).getString("bus_to", to);
        if (state != null) {
            from = state.getString("from", from);
            to = state.getString("to", to);
            slot = state.getInt("slot", 0);
        }
        Bus.ensure(this);
        if (Bus.place(from) == null) from = "Bhuj";
        if (Bus.place(to) == null) to = "Mandvi";

        sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        sv.setBackgroundColor(U.BG);
        content = U.col(this);
        content.setPadding(0, 0, 0, dp(32));
        sv.addView(content);
        setContentView(sv);
        build();
        Bus.refresh(this, new Runnable() { public void run() { build(); } });
    }

    @Override public void onResume() { ui.removeCallbacks(tick); ui.postDelayed(tick, 20000); }
    @Override public void onPause() { ui.removeCallbacks(tick); }

    @Override public void onSaveInstanceState(Bundle out) {
        out.putString("from", from);
        out.putString("to", to);
        out.putInt("slot", slot);
    }

    public void build() {
        content.removeAllViews();
        content.addView(header());
        content.addView(ticket());
        content.addView(popular());
        results = U.col(this);
        content.addView(results);
        renderResults();
        content.addView(footer());
    }

    // ---------------- header ----------------

    View header() {
        FrameLayout f = new FrameLayout(this);
        final BusArt art = new BusArt(this);
        f.addView(art, new FrameLayout.LayoutParams(-1, -1));
        boolean light = art.lightSky();
        int fg = light ? U.INK : Color.WHITE, sub = light ? 0xCC111827 : 0xD9FFFFFF;
        getWindow().setStatusBarColor(light ? (art.phase() == 0 ? 0xFFFFD6A5 : 0xFF8ED1F5) : (art.phase() == 2 ? 0xFF5B3A7A : 0xFF0B1B3A));
        if (light && android.os.Build.VERSION.SDK_INT >= 23)
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);

        LinearLayout top = U.col(this);
        top.setPadding(dp(18), dp(14), dp(18), 0);
        LinearLayout bar = U.row(this);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(light ? 0xB3FFFFFF : 0x33FFFFFF, dp(21)), 0x33000000));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, fg, 22), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        bar.addView(back, new LinearLayout.LayoutParams(dp(42), dp(42)));
        bar.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        String[] greet = {"સુપ્રભાત ☀️", "રામ રામ 🙏", "શુભ સાંજ 🌇", "શુભ રાત્રિ 🌙"};
        TextView hi = U.chip(this, greet[art.phase()], light ? 0xB3FFFFFF : 0x33FFFFFF, fg);
        hi.setTextSize(13);
        bar.addView(hi);
        top.addView(bar);

        TextView kicker = U.text(this, "કચ્છ બસ સમયપત્રક", 16, light ? U.GREEN : U.GOLD, U.BOLD);
        kicker.setPadding(0, dp(12), 0, 0);
        top.addView(kicker);
        TextView title = U.text(this, "Kahan jana hai?", 30, fg, U.BOLD);
        title.setIncludeFontPadding(false);
        title.setPadding(0, dp(2), 0, 0);
        top.addView(title);
        TextView s = U.text(this, "Kutch ki har ST bus ka time, raasta aur kiraya", 14, sub, U.MEDIUM);
        s.setPadding(0, dp(4), 0, 0);
        top.addView(s);
        f.addView(top, new FrameLayout.LayoutParams(-1, -2));
        f.setLayoutParams(new LinearLayout.LayoutParams(-1, dp(340)));
        return f;
    }

    // ---------------- ticket-style search ----------------

    View ticket() {
        FrameLayout wrap = new FrameLayout(this);
        LinearLayout card = U.col(this);
        card.setBackground(U.round(Color.WHITE, dp(24)));
        card.setElevation(dp(10));
        card.setPadding(dp(18), dp(16), dp(18), dp(14));

        LinearLayout row = U.row(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.addView(endpoint("KAHAN SE", from, true, Gravity.START), new LinearLayout.LayoutParams(0, -2, 1));

        LinearLayout mid = U.col(this);
        mid.setGravity(Gravity.CENTER_HORIZONTAL);
        LinearLayout line = U.row(this);
        line.setGravity(Gravity.CENTER_VERTICAL);
        line.addView(dash(), new LinearLayout.LayoutParams(dp(18), dp(2)));
        TextView busIc = U.text(this, "🚌", 20, U.INK, U.REGULAR);
        line.addView(busIc);
        line.addView(dash(), new LinearLayout.LayoutParams(dp(18), dp(2)));
        mid.addView(line);
        TextView swap = U.text(this, "⇄", 18, U.GREEN, U.BOLD);
        swap.setGravity(Gravity.CENTER);
        swap.setBackground(U.ripple(U.roundStroke(U.GREEN_LIGHT, dp(18), dp(1), 0x33035E43), 0x22035E43));
        swap.setContentDescription("From aur To badlo");
        swap.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                String t = from; from = to; to = t;
                v.animate().rotationBy(180).setDuration(250).start();
                changed();
            }
        });
        mid.addView(swap, U.lpm(this, dp(36), dp(36), 0, 6, 0, 0));
        row.addView(mid, new LinearLayout.LayoutParams(dp(70), -2));

        row.addView(endpoint("KAHAN TAK", to, false, Gravity.END), new LinearLayout.LayoutParams(0, -2, 1));
        card.addView(row);

        // perforation
        View perf = new View(this);
        ShapeDrawable sd = new ShapeDrawable(new RectShape());
        sd.getPaint().setColor(0xFFD1D5DB);
        sd.getPaint().setStyle(Paint.Style.STROKE);
        sd.getPaint().setStrokeWidth(dp(2));
        sd.getPaint().setPathEffect(new DashPathEffect(new float[]{dp(6), dp(5)}, 0));
        perf.setBackground(sd);
        perf.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
        card.addView(perf, U.lpm(this, -1, dp(1), 0, 14, 0, 10));

        List<Bus.Trip> all = Bus.trips(from, to);
        String summary;
        if (all.isEmpty()) summary = "Seedhi bus nahi mili";
        else {
            int usual = BusScreen.usualDuration(all);
            summary = all.size() + " bus roz" + (usual > 0 ? "  ·  ~" + Bus.shortDuration(usual) : "") + "  ·  " + Bus.clock(all.get(0).dep) + " se " + Bus.clock(all.get(all.size() - 1).dep);
        }
        TextView st = U.text(this, summary, 13, U.MUTED, U.MEDIUM);
        st.setGravity(Gravity.CENTER);
        card.addView(st, new LinearLayout.LayoutParams(-1, -2));

        FrameLayout.LayoutParams cp = new FrameLayout.LayoutParams(-1, -2);
        wrap.addView(card, cp);
        // notches
        for (int side = 0; side < 2; side++) {
            View n = new View(this);
            n.setBackground(U.round(U.BG, dp(11)));
            n.setElevation(dp(11));
            FrameLayout.LayoutParams np = new FrameLayout.LayoutParams(dp(22), dp(22));
            np.gravity = (side == 0 ? Gravity.START : Gravity.END) | Gravity.BOTTOM;
            np.bottomMargin = dp(26);
            if (side == 0) np.leftMargin = -dp(11); else np.rightMargin = -dp(11);
            wrap.addView(n, np);
        }
        wrap.setClipChildren(false);
        wrap.setLayoutParams(U.lpm(this, -1, -2, 16, -26, 16, 0));
        return wrap;
    }

    View dash() {
        View v = new View(this);
        v.setBackgroundColor(0xFFCBD5E1);
        return v;
    }

    View endpoint(String label, String place, final boolean isFrom, int gravity) {
        LinearLayout f = U.col(this);
        f.setBackground(U.ripple(U.round(Color.TRANSPARENT, dp(14)), 0x14035E43));
        f.setPadding(dp(4), dp(4), dp(4), dp(4));
        String g = gu(place);
        TextView[] parts = {
                U.text(this, label, 11, U.MUTED, U.BOLD),
                U.text(this, emoji(place), 24, U.INK, U.REGULAR),
                U.text(this, place, place.length() > 11 ? 17 : 21, U.INK, U.BOLD),
                g.length() > 0 ? U.text(this, g, 14, U.GREEN, U.MEDIUM) : null,
                U.text(this, "badlo ▾", 11.5f, U.GOLD, U.BOLD)};
        parts[1].setPadding(0, dp(4), 0, 0);
        parts[2].setIncludeFontPadding(false);
        parts[4].setPadding(0, dp(2), 0, 0);
        for (TextView t : parts) {
            if (t == null) continue;
            t.setGravity(gravity);
            f.addView(t, new LinearLayout.LayoutParams(-1, -2));
        }
        f.setOnClickListener(new View.OnClickListener() { public void onClick(View x) { pickPlace(isFrom); } });
        return f;
    }

    View popular() {
        LinearLayout l = U.col(this);
        TextView t = U.text(this, "Log zyada yahan jaate hai", 13.5f, U.INK, U.BOLD);
        t.setPadding(dp(20), dp(22), dp(20), dp(8));
        l.addView(t);
        LinearLayout row = U.row(this);
        row.setPadding(dp(16), 0, dp(10), dp(2));
        for (final String[] p : POPULAR) {
            if (Bus.trips(p[0], p[1]).isEmpty()) continue;
            boolean on = p[0].equals(from) && p[1].equals(to);
            LinearLayout c = U.col(this);
            c.setBackground(U.ripple(on ? U.round(U.GREEN, dp(18)) : U.roundStroke(Color.WHITE, dp(18), dp(1), U.LINE), 0x22035E43));
            c.setPadding(dp(14), dp(10), dp(16), dp(10));
            c.addView(U.text(this, emoji(p[1]) + "  " + p[1], 14.5f, on ? Color.WHITE : U.INK, U.BOLD));
            c.addView(U.text(this, p[0] + " se · " + Bus.trips(p[0], p[1]).size() + " bus", 11.5f, on ? 0xCCFFFFFF : U.MUTED, U.MEDIUM));
            c.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { from = p[0]; to = p[1]; changed(); }
            });
            row.addView(c, U.lpm(this, -2, -2, 0, 0, 8, 0));
        }
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        hs.setClipToPadding(false);
        hs.addView(row);
        l.addView(hs);
        return l;
    }

    void changed() {
        slot = 0;
        Live.prefs(this).edit().putString("bus_from", from).putString("bus_to", to).apply();
        build();
    }

    // ---------------- results ----------------

    static int slotOf(int min) {
        if (min >= 240 && min < 720) return 1;
        if (min >= 720 && min < 1020) return 2;
        if (min >= 1020 && min < 1260) return 3;
        return 4;
    }

    void renderResults() {
        results.removeAllViews();
        nextWhen = null;
        final List<Bus.Trip> all = Bus.trips(from, to);
        if (all.isEmpty()) {
            results.addView(empty());
            return;
        }

        // stat tiles
        LinearLayout tiles = U.row(this);
        tiles.setPadding(dp(14), dp(18), dp(14), 0);
        int usual = usualDuration(all);
        int minFare = 0;
        for (Bus.Trip t : all) if (t.fare > 0 && (minFare == 0 || t.fare < minFare)) minFare = t.fare;
        tiles.addView(tile("🚌", String.valueOf(all.size()), "Bus roz", 0xFFE6F2EE), new LinearLayout.LayoutParams(0, -2, 1));
        tiles.addView(tile("⏱️", usual > 0 ? Bus.shortDuration(usual) : "–", "Safar", 0xFFEFF6FF), new LinearLayout.LayoutParams(0, -2, 1));
        tiles.addView(tile("🎟️", minFare > 0 ? "₹" + minFare : "–", "Kiraya se", U.GOLD_LIGHT), new LinearLayout.LayoutParams(0, -2, 1));
        results.addView(tiles);

        int now = Bus.nowMinutes();
        nextTrip = null;
        for (Bus.Trip t : all) if (t.dep >= now) { nextTrip = t; break; }
        if (nextTrip != null) results.addView(nextCard(nextTrip));

        // time filter
        LinearLayout chips = U.row(this);
        chips.setPadding(dp(16), dp(20), dp(10), dp(4));
        int[] counts = new int[5];
        for (Bus.Trip t : all) { counts[0]++; counts[slotOf(t.dep)]++; }
        for (int i = 0; i < 5; i++) {
            final int idx = i;
            boolean on = slot == i;
            TextView c = U.text(this, SLOT_EMOJI[i] + " " + SLOT_NAMES[i] + "  " + counts[i], 13.5f, on ? Color.WHITE : (counts[i] == 0 ? 0xFF9CA3AF : U.INK), U.MEDIUM);
            c.setBackground(U.ripple(on ? U.round(U.INK, dp(20)) : U.round(Color.WHITE, dp(20)), 0x22000000));
            c.setElevation(on ? dp(3) : dp(0.5f));
            c.setPadding(dp(14), dp(8), dp(14), dp(8));
            c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { slot = idx; renderResults(); } });
            chips.addView(c, U.lpm(this, -2, -2, 0, 4, 8, 4));
        }
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        hs.addView(chips);
        results.addView(hs);

        int shown = 0, lastSlot = -1;
        for (Bus.Trip t : all) {
            int s = slotOf(t.dep);
            if (slot != 0 && s != slot) continue;
            if (s != lastSlot) {
                int cnt = counts[s];
                results.addView(slotHeader(s, cnt));
                lastSlot = s;
            }
            results.addView(tripCard(t, t.dep < now, t == nextTrip));
            shown++;
        }
        if (shown == 0) {
            TextView none = U.body(this, "Is time pe koi bus nahi. Doosra time chuno.");
            none.setPadding(dp(20), dp(12), dp(20), dp(12));
            results.addView(none);
        }
    }

    View slotHeader(int s, int cnt) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(dp(20), dp(18), dp(20), dp(8));
        r.addView(U.text(this, SLOT_EMOJI[s] + "  " + SLOT_NAMES[s], 17, U.INK, U.BOLD));
        TextView h = U.text(this, "  " + SLOT_HINT[s], 12.5f, U.MUTED, U.MEDIUM);
        r.addView(h, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(U.chip(this, cnt + " bus", 0xFFEEF2F0, U.MUTED));
        return r;
    }

    static int usualDuration(List<Bus.Trip> all) {
        List<Integer> d = new ArrayList<>();
        for (Bus.Trip t : all) if (t.dur > 0) d.add(t.dur);
        if (d.isEmpty()) return 0;
        java.util.Collections.sort(d);
        return d.get(d.size() / 2);
    }

    View tile(String emo, String big, String label, int bg) {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(bg, dp(20)));
        c.setPadding(dp(14), dp(12), dp(12), dp(12));
        c.addView(U.text(this, emo, 18, U.INK, U.REGULAR));
        TextView b = U.text(this, big, 20, U.INK, U.BOLD);
        b.setPadding(0, dp(4), 0, 0);
        c.addView(b);
        c.addView(U.text(this, label, 12, U.MUTED, U.MEDIUM));
        FrameLayout w = new FrameLayout(this);
        w.setPadding(dp(4), 0, dp(4), 0);
        w.addView(c, new FrameLayout.LayoutParams(-1, -2));
        return w;
    }

    static String inText(int inMin) {
        if (inMin < 1) return "Abhi nikal rahi";
        if (inMin < 60) return inMin + " min me";
        return (inMin / 60) + " ghante " + (inMin % 60) + " min me";
    }

    View nextCard(final Bus.Trip t) {
        LinearLayout c = U.row(this);
        c.setGravity(Gravity.CENTER_VERTICAL);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{0xFF0F766E, U.GREEN_DARK});
        g.setCornerRadius(dp(24));
        c.setBackground(U.ripple(g, 0x33FFFFFF));
        c.setElevation(dp(4));
        c.setPadding(dp(18), dp(16), dp(18), dp(16));

        LinearLayout l = U.col(this);
        LinearLayout k = U.row(this);
        k.setGravity(Gravity.CENTER_VERTICAL);
        View dot = new View(this);
        dot.setBackground(U.round(0xFF4ADE80, dp(5)));
        k.addView(dot, U.lpm(this, dp(10), dp(10), 0, 0, 8, 0));
        ObjectAnimator pulse = ObjectAnimator.ofFloat(dot, "alpha", 1f, 0.25f);
        pulse.setDuration(800);
        pulse.setRepeatMode(ValueAnimator.REVERSE);
        pulse.setRepeatCount(ValueAnimator.INFINITE);
        pulse.start();
        k.addView(U.text(this, "AGLI BUS", 12, 0xFFA7F3D0, U.BOLD));
        l.addView(k);
        TextView time = U.text(this, Bus.clock(t.dep), 30, Color.WHITE, U.BOLD);
        time.setIncludeFontPadding(false);
        time.setPadding(0, dp(6), 0, dp(2));
        l.addView(time);
        TextView n = U.text(this, t.type + " · " + t.name, 13, 0xD9FFFFFF, U.MEDIUM);
        n.setSingleLine(true);
        n.setEllipsize(android.text.TextUtils.TruncateAt.END);
        l.addView(n);
        c.addView(l, new LinearLayout.LayoutParams(0, -2, 1));

        nextWhen = U.text(this, inText(t.dep - Bus.nowMinutes()), 14, U.INK, U.BOLD);
        nextWhen.setGravity(Gravity.CENTER);
        nextWhen.setBackground(U.round(U.GOLD, dp(18)));
        nextWhen.setPadding(dp(12), dp(8), dp(12), dp(8));
        nextWhen.setMaxWidth(dp(120));
        c.addView(nextWhen);
        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { showTrip(t); } });
        c.setLayoutParams(U.lpm(this, -1, -2, 18, 14, 18, 0));
        return c;
    }

    void updateNext() {
        if (nextWhen == null || nextTrip == null) return;
        int in = nextTrip.dep - Bus.nowMinutes();
        if (in < -1) { renderResults(); return; }
        nextWhen.setText(inText(Math.max(0, in)));
    }

    static int[] typeColors(String type) {
        String t = type.toLowerCase(java.util.Locale.ENGLISH);
        if (t.contains("sleeper")) return new int[]{0xFFF3E8FF, 0xFF7C3AED};
        if (t.contains("gurjar")) return new int[]{U.GOLD_LIGHT, 0xFF92400E};
        if (t.contains("lux") || t.contains("volvo") || t.equals("ac")) return new int[]{0xFFFCE7F3, 0xFFBE185D};
        if (t.contains("express")) return new int[]{0xFFEFF6FF, 0xFF1D4ED8};
        return new int[]{U.GREEN_LIGHT, U.GREEN};
    }

    View tripCard(final Bus.Trip t, boolean gone, boolean isNext) {
        int[] tc = typeColors(t.type);
        LinearLayout c = U.row(this);
        c.setBackground(U.ripple(isNext ? U.roundStroke(Color.WHITE, dp(20), dp(2), U.GOLD) : U.round(Color.WHITE, dp(20)), 0x14035E43));
        c.setElevation(dp(1.2f));

        // stub with the time
        LinearLayout stub = U.col(this);
        stub.setGravity(Gravity.CENTER);
        GradientDrawable sb = new GradientDrawable();
        sb.setColor(tc[0]);
        float r = dp(20);
        sb.setCornerRadii(new float[]{r, r, 0, 0, 0, 0, r, r});
        stub.setBackground(sb);
        stub.setPadding(dp(6), dp(14), dp(6), dp(14));
        String clock = Bus.clock(t.dep);
        TextView tm = U.text(this, clock.substring(0, clock.length() - 3), 21, tc[1], U.BOLD);
        tm.setIncludeFontPadding(false);
        stub.addView(tm);
        stub.addView(U.text(this, clock.substring(clock.length() - 2), 11.5f, tc[1], U.BOLD));
        c.addView(stub, new LinearLayout.LayoutParams(dp(82), -1));

        // perforation
        View perf = new View(this);
        ShapeDrawable sd = new ShapeDrawable(new RectShape());
        sd.getPaint().setColor(0xFFD1D5DB);
        sd.getPaint().setStyle(Paint.Style.STROKE);
        sd.getPaint().setStrokeWidth(dp(2));
        sd.getPaint().setPathEffect(new DashPathEffect(new float[]{dp(4), dp(4)}, 0));
        perf.setBackground(sd);
        perf.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
        c.addView(perf, new LinearLayout.LayoutParams(dp(1), -1));

        LinearLayout mid = U.col(this);
        mid.setPadding(dp(14), dp(12), dp(10), dp(12));
        LinearLayout tags = U.row(this);
        tags.setGravity(Gravity.CENTER_VERTICAL);
        TextView type = U.chip(this, t.type, tc[0], tc[1]);
        type.setTextSize(11.5f);
        type.setTypeface(U.BOLD);
        tags.addView(type);
        if (isNext) {
            TextView nx = U.chip(this, "Agli", U.GOLD, Color.WHITE);
            nx.setTextSize(11.5f);
            nx.setTypeface(U.BOLD);
            tags.addView(nx, U.lpm(this, -2, -2, 6, 0, 0, 0));
        } else if (gone) {
            TextView g = U.text(this, "Aaj nikal gayi", 11.5f, 0xFF9CA3AF, U.MEDIUM);
            g.setPadding(dp(8), 0, 0, 0);
            tags.addView(g);
        }
        mid.addView(tags);
        TextView name = U.text(this, t.name, 15, U.INK, U.BOLD);
        name.setPadding(0, dp(5), 0, 0);
        name.setMaxLines(2);
        mid.addView(name);
        if (t.via.length() > 0) {
            TextView via = U.text(this, "via " + t.via, 12.5f, U.MUTED, U.REGULAR);
            via.setSingleLine(true);
            via.setEllipsize(android.text.TextUtils.TruncateAt.END);
            mid.addView(via);
        }
        c.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));

        LinearLayout right = U.col(this);
        right.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
        right.setPadding(0, dp(12), dp(14), dp(12));
        if (t.fare > 0) right.addView(U.text(this, "₹" + t.fare, 17, U.GREEN, U.BOLD));
        if (t.dur > 0) right.addView(U.text(this, Bus.shortDuration(t.dur), 12, U.MUTED, U.MEDIUM));
        c.addView(right, new LinearLayout.LayoutParams(-2, -1));

        if (gone) c.setAlpha(0.5f);
        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { showTrip(t); } });
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 0, 16, 10));
        return c;
    }

    View empty() {
        LinearLayout c = U.card(this);
        c.setGravity(Gravity.CENTER_HORIZONTAL);
        TextView e = U.text(this, "🛣️", 40, U.INK, U.REGULAR);
        e.setGravity(Gravity.CENTER);
        c.addView(e);
        TextView t = U.h3(this, "Is route pe seedhi bus nahi mili");
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, dp(6), 0, dp(4));
        c.addView(t);
        String tip = from.equals("Bhuj") || to.equals("Bhuj")
                ? "Depot pe call karke pooch lo, wo sahi raasta bata denge."
                : "Pehle Bhuj tak jao, wahan se " + to + " ki bus mil jayegi.";
        TextView b = U.body(this, tip);
        b.setGravity(Gravity.CENTER);
        c.addView(b);
        List<String> dests = Bus.destinations(from);
        if (!dests.isEmpty()) {
            TextView h = U.small(this, from + " se seedhi bus yahan jaati hai:");
            h.setPadding(0, dp(14), 0, dp(6));
            c.addView(h);
            LinearLayout wrap = U.col(this);
            LinearLayout row = null;
            for (int i = 0; i < dests.size(); i++) {
                if (i % 3 == 0) { row = U.row(this); row.setGravity(Gravity.CENTER); wrap.addView(row); }
                final String d = dests.get(i);
                TextView ch = U.chip(this, emoji(d) + " " + d, U.GREEN_LIGHT, U.GREEN);
                ch.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { to = d; changed(); } });
                row.addView(ch, U.lpm(this, -2, -2, 3, 3, 3, 3));
            }
            c.addView(wrap);
        }
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 18, 16, 0));
        return c;
    }

    View footer() {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(0xFFEEF2F0, dp(20)));
        c.setPadding(dp(16), dp(14), dp(16), dp(14));
        c.addView(U.text(this, "ℹ️  Dhyan rakhe", 14, U.INK, U.BOLD));
        String upd = Bus.updated.length() > 0 ? " (update: " + Bus.updated + ")" : "";
        TextView n = U.text(this, "Timing GSRTC ke schedule se li gayi hai" + upd + ". Bus kabhi late ya cancel ho sakti hai, nikalne se pehle depot pe confirm kar lo."
                + (Bus.note.length() > 0 ? " " + Bus.note : ""), 13, U.MUTED, U.REGULAR);
        n.setLineSpacing(0, 1.1f);
        n.setPadding(0, dp(4), 0, dp(12));
        c.addView(n);
        Bus.Place p = Bus.place(from);
        if (p == null || p.tel.length() == 0) p = Bus.place("Bhuj");
        final String tel = p != null && p.tel.length() > 0 ? p.tel : "02832220002";
        final String depot = p != null ? p.name : "Bhuj";
        LinearLayout btns = U.row(this);
        TextView call = U.outlineButton(this, depot + " depot", U.GREEN, R.drawable.ic_call);
        call.setTextSize(13.5f);
        call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(BusScreen.this, tel.replace("-", "")); } });
        btns.addView(call, new LinearLayout.LayoutParams(0, -2, 1));
        TextView help = U.outlineButton(this, "Helpline", U.INK, R.drawable.ic_call);
        help.setTextSize(13.5f);
        help.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(BusScreen.this, "18002336666"); } });
        LinearLayout.LayoutParams hp = U.lpm(this, 0, -2, 8, 0, 0, 0);
        hp.weight = 1;
        btns.addView(help, hp);
        c.addView(btns);
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 18, 16, 0));
        return c;
    }

    // ---------------- dialogs ----------------

    public void showTrip(final Bus.Trip t) {
        final Dialog d = new Dialog(getActivity());
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        int[] tc = typeColors(t.type);
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(28)));

        // coloured ticket head
        LinearLayout head = U.col(this);
        GradientDrawable hb = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{tc[1], U.GREEN_DARK});
        float r = dp(28);
        hb.setCornerRadii(new float[]{r, r, r, r, 0, 0, 0, 0});
        head.setBackground(hb);
        head.setPadding(dp(22), dp(18), dp(22), dp(18));
        LinearLayout tr = U.row(this);
        tr.setGravity(Gravity.CENTER_VERTICAL);
        TextView type = U.chip(this, t.type, 0x33FFFFFF, Color.WHITE);
        type.setTypeface(U.BOLD);
        tr.addView(type);
        tr.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        tr.addView(U.text(this, "🎫 GSRTC", 13, 0xD9FFFFFF, U.BOLD));
        head.addView(tr);
        TextView name = U.text(this, t.name, 20, Color.WHITE, U.BOLD);
        name.setPadding(0, dp(10), 0, 0);
        head.addView(name);
        c.addView(head);

        LinearLayout body = U.col(this);
        body.setPadding(dp(22), dp(18), dp(22), dp(18));
        LinearLayout times = U.row(this);
        times.setGravity(Gravity.CENTER_VERTICAL);
        times.addView(stop(from, Bus.clock(t.dep), "Nikalegi", Gravity.START), new LinearLayout.LayoutParams(0, -2, 1));
        TextView arrow = U.text(this, "🚌\n" + (t.dur > 0 ? Bus.shortDuration(t.dur) : ""), 13, U.MUTED, U.MEDIUM);
        arrow.setGravity(Gravity.CENTER);
        times.addView(arrow, new LinearLayout.LayoutParams(dp(64), -2));
        times.addView(stop(to, t.dur > 0 ? "~" + Bus.clock(t.dep + t.dur) : "–", "Pahunchegi", Gravity.END), new LinearLayout.LayoutParams(0, -2, 1));
        body.addView(times);

        View line = new View(this);
        line.setBackgroundColor(U.LINE);
        body.addView(line, U.lpm(this, -1, 1, 0, 16, 0, 10));
        if (t.via.length() > 0) body.addView(info("🛣️", "Raasta", t.via));
        if (t.dur > 0) body.addView(info("⏱️", "Safar", Bus.duration(t.dur)));
        if (t.fare > 0) body.addView(info("💰", "Kiraya", "₹" + t.fare + " (lagbhag, ek insaan)"));
        body.addView(info("🎟️", "Ticket", t.book ? "Online booking ho sakti hai, ya bus me conductor se" : "Bus me conductor se ticket lo"));

        LinearLayout btns = U.row(this);
        btns.setPadding(0, dp(16), 0, 0);
        TextView share = U.outlineButton(this, "Share", U.GREEN, R.drawable.ic_send);
        share.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, "🚌 " + from + " → " + to + "\n" + Bus.clock(t.dep) + " · " + t.type + "\n" + t.name
                        + (t.via.length() > 0 ? "\nvia " + t.via : "") + (t.fare > 0 ? "\nKiraya ~₹" + t.fare : "")
                        + "\n\nSanzari Tourism app se");
                startActivity(Intent.createChooser(i, "Share"));
            }
        });
        btns.addView(share, new LinearLayout.LayoutParams(0, -2, 1));
        if (t.book) {
            TextView book = U.button(this, "Ticket book", U.GREEN, Color.WHITE, R.drawable.ic_ticket);
            book.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.open(BusScreen.this, "https://gsrtc.in/site/"); } });
            LinearLayout.LayoutParams bp = U.lpm(this, 0, -2, 10, 0, 0, 0);
            bp.weight = 1;
            btns.addView(book, bp);
        }
        body.addView(btns);
        c.addView(body);

        d.setContentView(c);
        d.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT));
        d.getWindow().setLayout(getResources().getDisplayMetrics().widthPixels - dp(32), ViewGroup.LayoutParams.WRAP_CONTENT);
        d.show();
    }

    View stop(String place, String time, String label, int gravity) {
        LinearLayout l = U.col(this);
        l.setGravity(gravity);
        l.addView(U.text(this, label, 12, U.MUTED, U.MEDIUM));
        TextView tv = U.text(this, time, 21, U.INK, U.BOLD);
        tv.setIncludeFontPadding(false);
        l.addView(tv);
        l.addView(U.text(this, emoji(place) + " " + place, 13.5f, U.GREEN, U.BOLD));
        String g = gu(place);
        if (g.length() > 0) l.addView(U.text(this, g, 12.5f, U.MUTED, U.MEDIUM));
        return l;
    }

    View info(String emo, String k, String v) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(5), 0, dp(5));
        r.addView(U.text(this, emo, 14, U.INK, U.REGULAR), new LinearLayout.LayoutParams(dp(28), -2));
        r.addView(U.text(this, k, 13.5f, U.MUTED, U.MEDIUM), new LinearLayout.LayoutParams(dp(64), -2));
        r.addView(U.text(this, v, 14, U.INK, U.REGULAR), new LinearLayout.LayoutParams(0, -2, 1));
        return r;
    }

    public void pickPlace(final boolean isFrom) {
        final Dialog d = new Dialog(getActivity());
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(28)));
        c.setPadding(dp(18), dp(20), dp(18), dp(10));
        c.addView(U.text(this, isFrom ? "Kahan se nikloge?" : "Kahan jana hai?", 21, U.INK, U.BOLD));
        c.addView(U.text(this, isFrom ? "ક્યાંથી?" : "ક્યાં જવું છે?", 15, U.GREEN, U.MEDIUM));
        final EditText q = new EditText(this);
        q.setHint("🔍  Gaon ya shehar ka naam likho");
        q.setInputType(InputType.TYPE_CLASS_TEXT);
        q.setSingleLine(true);
        q.setTextSize(15);
        q.setTypeface(U.REGULAR);
        q.setBackground(U.round(0xFFF1F5F3, dp(16)));
        q.setPadding(dp(14), dp(12), dp(14), dp(12));
        c.addView(q, U.lpm(this, -1, -2, 0, 12, 0, 8));
        final LinearLayout list = U.col(this);
        ScrollView sc = new ScrollView(this);
        sc.addView(list);
        c.addView(sc, new LinearLayout.LayoutParams(-1, (int) (getResources().getDisplayMetrics().heightPixels * 0.55f)));

        final Runnable fill = new Runnable() {
            public void run() {
                list.removeAllViews();
                String s = q.getText().toString().trim().toLowerCase(java.util.Locale.ENGLISH);
                String other = isFrom ? to : from;
                List<Bus.Place> direct = new ArrayList<>(), rest = new ArrayList<>();
                for (Bus.Place p : Bus.PLACES) {
                    if (s.length() > 0 && !p.name.toLowerCase(java.util.Locale.ENGLISH).contains(s) && !p.gu.contains(s)) continue;
                    boolean has = isFrom ? !Bus.trips(p.name, other).isEmpty() : !Bus.trips(other, p.name).isEmpty();
                    (has ? direct : rest).add(p);
                }
                if (!direct.isEmpty()) {
                    list.addView(groupLabel(isFrom ? to + " ki seedhi bus yahan se" : from + " se seedhi bus"));
                    grid(list, direct, isFrom, d, true);
                }
                if (!rest.isEmpty()) {
                    list.addView(groupLabel(direct.isEmpty() ? "Sab jagah" : "Baaki jagah"));
                    grid(list, rest, isFrom, d, false);
                }
            }
        };
        q.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c2) {}
            public void onTextChanged(CharSequence s, int a, int b, int c2) {}
            public void afterTextChanged(Editable e) { fill.run(); }
        });
        fill.run();
        d.setContentView(c);
        d.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT));
        d.getWindow().setLayout(getResources().getDisplayMetrics().widthPixels - dp(32), ViewGroup.LayoutParams.WRAP_CONTENT);
        d.show();
    }

    TextView groupLabel(String s) {
        TextView t = U.text(this, s.toUpperCase(java.util.Locale.ENGLISH), 11.5f, U.MUTED, U.BOLD);
        t.setPadding(dp(4), dp(12), 0, dp(6));
        return t;
    }

    void grid(LinearLayout list, List<Bus.Place> places, boolean isFrom, Dialog d, boolean direct) {
        LinearLayout row = null;
        for (int i = 0; i < places.size(); i++) {
            if (i % 2 == 0) { row = U.row(this); list.addView(row); }
            LinearLayout.LayoutParams lp = U.lpm(this, 0, -2, 0, 0, i % 2 == 0 ? 8 : 0, 8);
            lp.weight = 1;
            row.addView(placeTile(places.get(i), isFrom, d, direct), lp);
        }
        if (places.size() % 2 == 1) {
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, 1, 1);
            row.addView(new View(this), lp);
        }
    }

    View placeTile(final Bus.Place p, final boolean isFrom, final Dialog d, boolean direct) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        boolean sel = p.name.equals(isFrom ? from : to);
        r.setBackground(U.ripple(sel ? U.roundStroke(U.GREEN_LIGHT, dp(16), dp(1.5f), U.GREEN)
                : U.roundStroke(direct ? Color.WHITE : 0xFFF9FAFB, dp(16), dp(1), U.LINE), 0x14035E43));
        r.setPadding(dp(10), dp(10), dp(8), dp(10));
        r.addView(U.text(this, emoji(p.name), 22, U.INK, U.REGULAR));
        LinearLayout t = U.col(this);
        t.setPadding(dp(8), 0, 0, 0);
        TextView n = U.text(this, p.name, 14.5f, direct ? U.INK : 0xFF6B7280, U.BOLD);
        n.setSingleLine(true);
        n.setEllipsize(android.text.TextUtils.TruncateAt.END);
        t.addView(n);
        if (p.gu.length() > 0) t.addView(U.text(this, p.gu, 12.5f, direct ? U.GREEN : 0xFF9CA3AF, U.MEDIUM));
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        r.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (isFrom) {
                    if (p.name.equals(to)) to = from;
                    from = p.name;
                } else {
                    if (p.name.equals(from)) from = to;
                    to = p.name;
                }
                d.dismiss();
                changed();
            }
        });
        return r;
    }
}
