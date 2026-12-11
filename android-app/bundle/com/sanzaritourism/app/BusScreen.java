package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;

import android.app.AlertDialog;
import android.app.Dialog;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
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
import java.util.List;

/** Kutch ST bus timetable: pick From and To, see every bus with time, type, route and fare. */
public class BusScreen extends Screen {
    static final String[][] POPULAR = {
            {"Bhuj", "Mandvi"}, {"Bhuj", "Mundra"}, {"Bhuj", "Gandhidham"}, {"Bhuj", "Naliya"},
            {"Bhuj", "Nakhatrana"}, {"Bhuj", "Anjar"}, {"Bhuj", "Narayan Sarovar"}, {"Bhuj", "Dhordo"},
            {"Bhuj", "Ahmedabad"}, {"Gandhidham", "Bhuj"}, {"Mandvi", "Bhuj"},
    };
    static final String[] SLOT_NAMES = {"Sab", "Subah", "Dopahar", "Shaam", "Raat"};

    public String from = "Bhuj", to = "Mandvi";
    int slot = 0;
    LinearLayout content, results;
    TextView fromValue, toValue;
    ScrollView sv;

    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        Ga.screen(this, "Kutch bus timetable");
        Fonts.init(this);
        getActivity().setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));
        getWindow().setStatusBarColor(U.GREEN_DARK);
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

    @Override public void onSaveInstanceState(Bundle out) {
        out.putString("from", from);
        out.putString("to", to);
        out.putInt("slot", slot);
    }

    public void build() {
        content.removeAllViews();
        content.addView(header());
        content.addView(searchCard());
        content.addView(popular());
        results = U.col(this);
        content.addView(results);
        renderResults();
        content.addView(footer());
    }

    // ---------------- header + search ----------------

    View header() {
        LinearLayout h = U.col(this);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{0xFF047857, U.GREEN, U.GREEN_DARK});
        float r = dp(30);
        g.setCornerRadii(new float[]{0, 0, 0, 0, r, r, r, r});
        h.setBackground(g);
        h.setPadding(dp(20), dp(14), dp(20), dp(64));

        LinearLayout top = U.row(this);
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(0x26FFFFFF, dp(21)), 0x33FFFFFF));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, Color.WHITE, 22), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        top.addView(back, new LinearLayout.LayoutParams(dp(42), dp(42)));
        top.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        TextView badge = U.chip(this, "GSRTC · ST bus", 0x26FFFFFF, Color.WHITE);
        top.addView(badge);
        h.addView(top);

        TextView emoji = U.text(this, "🚌", 34, Color.WHITE, U.REGULAR);
        emoji.setPadding(0, dp(14), 0, 0);
        h.addView(emoji);
        TextView title = U.text(this, "Kutch bus timetable", 26, Color.WHITE, U.BOLD);
        title.setPadding(0, dp(2), 0, 0);
        h.addView(title);
        TextView sub = U.text(this, "Kahan se kahan jana hai chuno. Har ST bus ka time, route aur kiraya dikhega.", 14, 0xD9FFFFFF, U.REGULAR);
        sub.setPadding(0, dp(6), dp(20), 0);
        sub.setLineSpacing(0, 1.15f);
        h.addView(sub);
        return h;
    }

    View searchCard() {
        LinearLayout card = U.row(this);
        card.setBackground(U.round(Color.WHITE, dp(24)));
        card.setElevation(dp(10));
        card.setPadding(dp(18), dp(14), dp(12), dp(14));
        card.setGravity(Gravity.CENTER_VERTICAL);

        // dots column
        LinearLayout dots = U.col(this);
        dots.setGravity(Gravity.CENTER_HORIZONTAL);
        View d1 = new View(this);
        d1.setBackground(U.roundStroke(Color.WHITE, dp(7), dp(3), U.GREEN));
        dots.addView(d1, new LinearLayout.LayoutParams(dp(14), dp(14)));
        for (int i = 0; i < 4; i++) {
            View dash = new View(this);
            dash.setBackgroundColor(0xFFCBD5E1);
            dots.addView(dash, U.lpm(this, dp(2), dp(5), 0, 3, 0, 0));
        }
        View d2 = new View(this);
        d2.setBackground(U.round(U.GOLD, dp(7)));
        dots.addView(d2, U.lpm(this, dp(14), dp(14), 0, 3, 0, 0));
        card.addView(dots);

        LinearLayout fields = U.col(this);
        fields.setPadding(dp(14), 0, dp(8), 0);
        fromValue = field(fields, "Kahan se", from, true);
        View line = new View(this);
        line.setBackgroundColor(U.LINE);
        fields.addView(line, U.lpm(this, -1, 1, 0, 8, 0, 8));
        toValue = field(fields, "Kahan tak", to, false);
        card.addView(fields, new LinearLayout.LayoutParams(0, -2, 1));

        TextView swap = U.text(this, "⇅", 22, U.GREEN, U.BOLD);
        swap.setGravity(Gravity.CENTER);
        swap.setBackground(U.ripple(U.round(U.GREEN_LIGHT, dp(24)), 0x22035E43));
        swap.setContentDescription("From aur To badlo");
        swap.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                String t = from; from = to; to = t;
                v.animate().rotationBy(180).setDuration(250).start();
                changed();
            }
        });
        card.addView(swap, new LinearLayout.LayoutParams(dp(48), dp(48)));

        card.setLayoutParams(U.lpm(this, -1, -2, 16, -48, 16, 0));
        return card;
    }

    TextView field(LinearLayout parent, String label, String value, final boolean isFrom) {
        LinearLayout f = U.col(this);
        f.setBackground(U.ripple(U.round(Color.TRANSPARENT, dp(12)), 0x14035E43));
        f.setPadding(dp(4), dp(4), dp(4), dp(4));
        f.addView(U.text(this, label, 12, U.MUTED, U.MEDIUM));
        TextView v = U.text(this, value, 19, U.INK, U.BOLD);
        f.addView(v);
        f.setOnClickListener(new View.OnClickListener() { public void onClick(View x) { pickPlace(isFrom); } });
        parent.addView(f, new LinearLayout.LayoutParams(-1, -2));
        return v;
    }

    View popular() {
        LinearLayout l = U.col(this);
        TextView t = U.text(this, "Popular routes", 13, U.MUTED, U.BOLD);
        t.setPadding(dp(20), dp(20), dp(20), dp(8));
        l.addView(t);
        LinearLayout row = U.row(this);
        row.setPadding(dp(16), 0, dp(10), 0);
        for (final String[] p : POPULAR) {
            if (Bus.trips(p[0], p[1]).isEmpty()) continue;
            boolean on = p[0].equals(from) && p[1].equals(to);
            TextView c = U.text(this, p[0] + " → " + p[1], 13.5f, on ? Color.WHITE : U.INK, U.MEDIUM);
            c.setBackground(U.ripple(on ? U.round(U.GREEN, dp(20)) : U.roundStroke(Color.WHITE, dp(20), dp(1), U.LINE), 0x22035E43));
            c.setPadding(dp(14), dp(9), dp(14), dp(9));
            c.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { from = p[0]; to = p[1]; changed(); }
            });
            row.addView(c, U.lpm(this, -2, -2, 0, 0, 8, 0));
        }
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        hs.addView(row);
        l.addView(hs);
        return l;
    }

    void changed() {
        slot = 0;
        Ga.event(this, "bus_search", "route", from + " - " + to);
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
        final List<Bus.Trip> all = Bus.trips(from, to);

        LinearLayout head = U.col(this);
        head.setPadding(dp(20), dp(26), dp(20), dp(10));
        head.addView(U.h2(this, from + " → " + to));
        if (all.isEmpty()) {
            results.addView(head);
            results.addView(empty());
            return;
        }
        int first = all.get(0).dep, last = all.get(all.size() - 1).dep;
        int usual = usualDuration(all);
        String s = L.f("%d bus roz · pehli %s · aakhri %s", all.size(), Bus.clock(first), Bus.clock(last));
        TextView st = U.small(this, s);
        st.setTextSize(13.5f);
        st.setPadding(0, dp(4), 0, 0);
        head.addView(st);
        results.addView(head);

        // stat tiles
        LinearLayout tiles = U.row(this);
        tiles.setPadding(dp(14), 0, dp(14), 0);
        tiles.addView(tile(String.valueOf(all.size()), "Bus roz"), new LinearLayout.LayoutParams(0, -2, 1));
        tiles.addView(tile(usual > 0 ? Bus.shortDuration(usual) : "–", "Safar"), new LinearLayout.LayoutParams(0, -2, 1));
        int minFare = 0;
        for (Bus.Trip t : all) if (t.fare > 0 && (minFare == 0 || t.fare < minFare)) minFare = t.fare;
        tiles.addView(tile(minFare > 0 ? "₹" + minFare : "–", "Kiraya se"), new LinearLayout.LayoutParams(0, -2, 1));
        results.addView(tiles);

        // next bus
        int now = Bus.nowMinutes();
        Bus.Trip next = null;
        for (Bus.Trip t : all) if (t.dep >= now) { next = t; break; }
        if (next != null) results.addView(nextCard(next, next.dep - now));

        // time filter
        LinearLayout chips = U.row(this);
        chips.setPadding(dp(16), dp(18), dp(10), dp(6));
        int[] counts = new int[5];
        for (Bus.Trip t : all) { counts[0]++; counts[slotOf(t.dep)]++; }
        for (int i = 0; i < 5; i++) {
            final int idx = i;
            boolean on = slot == i;
            TextView c = U.text(this, SLOT_NAMES[i] + "  " + counts[i], 13, on ? Color.WHITE : (counts[i] == 0 ? 0xFF9CA3AF : U.INK), U.MEDIUM);
            c.setBackground(U.ripple(on ? U.round(U.INK, dp(18)) : U.round(Color.WHITE, dp(18)), 0x22000000));
            c.setPadding(dp(14), dp(8), dp(14), dp(8));
            c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { slot = idx; renderResults(); } });
            chips.addView(c, U.lpm(this, -2, -2, 0, 0, 8, 0));
        }
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        hs.addView(chips);
        results.addView(hs);

        TextView hint = U.small(this, "Kisi bhi bus pe tap karo, poori detail dikhegi.");
        hint.setPadding(dp(20), dp(4), dp(20), dp(6));
        results.addView(hint);

        int shown = 0;
        for (Bus.Trip t : all) {
            if (slot != 0 && slotOf(t.dep) != slot) continue;
            results.addView(tripCard(t, t.dep < now));
            shown++;
        }
        if (shown == 0) {
            TextView none = U.body(this, "Is time pe koi bus nahi. Doosra time chuno.");
            none.setPadding(dp(20), dp(12), dp(20), dp(12));
            results.addView(none);
        }
    }

    static int usualDuration(List<Bus.Trip> all) {
        List<Integer> d = new ArrayList<>();
        for (Bus.Trip t : all) if (t.dur > 0) d.add(t.dur);
        if (d.isEmpty()) return 0;
        java.util.Collections.sort(d);
        return d.get(d.size() / 2);
    }

    View tile(String big, String label) {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(18)));
        U.soft(c);
        c.setPadding(dp(14), dp(12), dp(12), dp(12));
        c.addView(U.text(this, big, 19, U.GREEN, U.BOLD));
        c.addView(U.small(this, label));
        FrameLayout w = new FrameLayout(this);
        w.setPadding(dp(4), dp(2), dp(4), dp(4));
        w.addView(c, new FrameLayout.LayoutParams(-1, -2));
        return w;
    }

    View nextCard(final Bus.Trip t, int inMin) {
        LinearLayout c = U.row(this);
        c.setGravity(Gravity.CENTER_VERTICAL);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, new int[]{0xFFFFF7E0, 0xFFFFEDC2});
        g.setCornerRadius(dp(20));
        c.setBackground(U.ripple(g, 0x22E0A526));
        c.setPadding(dp(16), dp(14), dp(16), dp(14));
        LinearLayout l = U.col(this);
        l.addView(U.text(this, "AGLI BUS", 11, 0xFF92400E, U.BOLD));
        l.addView(U.text(this, Bus.clock(t.dep), 24, U.INK, U.BOLD));
        TextView n = U.small(this, t.type + " · " + t.name);
        n.setSingleLine(true);
        n.setEllipsize(android.text.TextUtils.TruncateAt.END);
        l.addView(n);
        c.addView(l, new LinearLayout.LayoutParams(0, -2, 1));
        String when = inMin < 1 ? L.t("Abhi") : inMin < 60 ? L.f("%d min me", inMin) : L.f("%d ghante %d min me", inMin / 60, inMin % 60);
        TextView w = U.chip(this, when, U.GOLD, Color.WHITE);
        w.setTypeface(U.BOLD);
        w.setTextSize(13);
        c.addView(w);
        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { showTrip(t); } });
        c.setLayoutParams(U.lpm(this, -1, -2, 18, 12, 18, 0));
        return c;
    }

    static int[] typeColors(String type) {
        String t = type.toLowerCase(java.util.Locale.ENGLISH);
        if (t.contains("sleeper")) return new int[]{0xFFF3E8FF, 0xFF7C3AED};
        if (t.contains("gurjar")) return new int[]{U.GOLD_LIGHT, 0xFF92400E};
        if (t.contains("lux") || t.contains("volvo") || t.contains("ac")) return new int[]{0xFFFCE7F3, 0xFFBE185D};
        if (t.contains("express")) return new int[]{0xFFEFF6FF, 0xFF1D4ED8};
        return new int[]{U.GREEN_LIGHT, U.GREEN};
    }

    View tripCard(final Bus.Trip t, boolean gone) {
        LinearLayout c = U.row(this);
        c.setBackground(U.ripple(U.round(Color.WHITE, dp(18)), 0x14035E43));
        U.soft(c);
        c.setPadding(dp(14), dp(14), dp(16), dp(14));
        c.setGravity(Gravity.CENTER_VERTICAL);

        LinearLayout time = U.col(this);
        String clock = Bus.clock(t.dep);
        time.addView(U.text(this, clock.substring(0, clock.length() - 3), 21, U.INK, U.BOLD));
        time.addView(U.text(this, clock.substring(clock.length() - 2), 11.5f, U.MUTED, U.BOLD));
        c.addView(time, new LinearLayout.LayoutParams(dp(70), -2));

        View bar = new View(this);
        int[] tc = typeColors(t.type);
        bar.setBackground(U.round(tc[1], dp(2)));
        c.addView(bar, U.lpm(this, dp(3), dp(44), 0, 0, 12, 0));

        LinearLayout mid = U.col(this);
        LinearLayout tags = U.row(this);
        TextView type = U.chip(this, t.type, tc[0], tc[1]);
        type.setTextSize(11);
        type.setTypeface(U.BOLD);
        tags.addView(type);
        if (gone) {
            TextView g = U.text(this, "Aaj nikal gayi", 11, 0xFF9CA3AF, U.MEDIUM);
            g.setPadding(dp(8), 0, 0, 0);
            tags.addView(g);
        }
        mid.addView(tags);
        TextView name = U.text(this, t.name, 14.5f, U.INK, U.BOLD);
        name.setPadding(0, dp(5), 0, 0);
        name.setMaxLines(2);
        mid.addView(name);
        if (t.via.length() > 0) {
            TextView via = U.small(this, L.f("via %s", t.via));
            via.setSingleLine(true);
            via.setEllipsize(android.text.TextUtils.TruncateAt.END);
            mid.addView(via);
        }
        c.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));

        LinearLayout right = U.col(this);
        right.setGravity(Gravity.END);
        right.setPadding(dp(8), 0, 0, 0);
        if (t.fare > 0) right.addView(U.text(this, "₹" + t.fare, 16, U.GREEN, U.BOLD));
        if (t.dur > 0) right.addView(U.small(this, Bus.shortDuration(t.dur)));
        c.addView(right);

        if (gone) c.setAlpha(0.55f);
        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { showTrip(t); } });
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 0, 16, 10));
        return c;
    }

    View empty() {
        LinearLayout c = U.card(this);
        c.setGravity(Gravity.CENTER_HORIZONTAL);
        TextView e = U.text(this, "🛣️", 36, U.INK, U.REGULAR);
        e.setGravity(Gravity.CENTER);
        c.addView(e);
        TextView t = U.h3(this, "Is route pe seedhi bus nahi mili");
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, dp(6), 0, dp(4));
        c.addView(t);
        String tip = from.equals("Bhuj") || to.equals("Bhuj")
                ? "Depot pe call karke pooch lo, wo sahi raasta bata denge."
                : L.f("Pehle Bhuj tak jao, wahan se %s ki bus mil jayegi.", to);
        TextView b = U.body(this, tip);
        b.setGravity(Gravity.CENTER);
        c.addView(b);
        List<String> dests = Bus.destinations(from);
        if (!dests.isEmpty()) {
            TextView h = U.small(this, L.f("%s se seedhi bus yahan jaati hai:", from));
            h.setPadding(0, dp(14), 0, dp(6));
            c.addView(h);
            LinearLayout wrap = U.col(this);
            LinearLayout row = null;
            for (int i = 0; i < dests.size(); i++) {
                if (i % 3 == 0) { row = U.row(this); row.setGravity(Gravity.CENTER); wrap.addView(row); }
                final String d = dests.get(i);
                TextView ch = U.chip(this, d, U.GREEN_LIGHT, U.GREEN);
                ch.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { to = d; changed(); } });
                row.addView(ch, U.lpm(this, -2, -2, 3, 3, 3, 3));
            }
            c.addView(wrap);
        }
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 4, 16, 0));
        return c;
    }

    View footer() {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(0xFFEEF2F0, dp(18)));
        c.setPadding(dp(16), dp(14), dp(16), dp(14));
        c.addView(U.text(this, "Dhyan rakhe", 13, U.INK, U.BOLD));
        String upd = Bus.updated.length() > 0 ? " (update: " + Bus.updated + ")" : "";
        TextView n = U.small(this, L.f("Timing GSRTC ke schedule se li gayi hai%s. Bus kabhi late ya cancel ho sakti hai, nikalne se pehle depot pe confirm kar lo.", upd)
                + (Bus.note.length() > 0 ? " " + Bus.note : ""));
        n.setLineSpacing(0, 1.15f);
        n.setPadding(0, dp(4), 0, dp(12));
        c.addView(n);
        Bus.Place p = Bus.place(from);
        if (p == null || p.tel.length() == 0) p = Bus.place("Bhuj");
        final String tel = p != null && p.tel.length() > 0 ? p.tel : "02832220002";
        final String depot = p != null ? p.name : "Bhuj";
        LinearLayout btns = U.row(this);
        TextView call = U.outlineButton(this, L.f("%s depot", depot), U.GREEN, R.drawable.ic_call);
        call.setTextSize(13.5f);
        call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(BusScreen.this, tel.replace("-", "")); } });
        btns.addView(call, new LinearLayout.LayoutParams(0, -2, 1));
        TextView help = U.outlineButton(this, "Helpline", U.INK, R.drawable.ic_call);
        help.setTextSize(13.5f);
        help.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(BusScreen.this, "18002336666"); } });
        btns.addView(help, U.lpm(this, 0, -2, 8, 0, 0, 0));
        ((LinearLayout.LayoutParams) help.getLayoutParams()).weight = 1;
        c.addView(btns);
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 18, 16, 0));
        return c;
    }

    // ---------------- dialogs ----------------

    public void showTrip(final Bus.Trip t) {
        Ga.event(this, "bus_detail_view", "route", from + " - " + to);
        final Dialog d = new Dialog(getActivity());
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(26)));
        c.setPadding(dp(22), dp(22), dp(22), dp(18));

        int[] tc = typeColors(t.type);
        TextView type = U.chip(this, t.type, tc[0], tc[1]);
        type.setTypeface(U.BOLD);
        LinearLayout tr = U.row(this);
        tr.addView(type);
        c.addView(tr);
        TextView name = U.text(this, t.name, 19, U.INK, U.BOLD);
        name.setPadding(0, dp(10), 0, dp(14));
        c.addView(name);

        LinearLayout times = U.row(this);
        times.setGravity(Gravity.CENTER_VERTICAL);
        times.addView(stop(from, Bus.clock(t.dep), "Nikalegi"), new LinearLayout.LayoutParams(0, -2, 1));
        TextView arrow = U.text(this, t.dur > 0 ? "→\n" + Bus.shortDuration(t.dur) : "→", 13, U.MUTED, U.MEDIUM);
        arrow.setGravity(Gravity.CENTER);
        times.addView(arrow, new LinearLayout.LayoutParams(dp(64), -2));
        times.addView(stop(to, t.dur > 0 ? "~" + Bus.clock(t.dep + t.dur) : "–", "Pahunchegi"), new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(times);

        View line = new View(this);
        line.setBackgroundColor(U.LINE);
        c.addView(line, U.lpm(this, -1, 1, 0, 16, 0, 10));
        if (t.via.length() > 0) c.addView(info("Raasta", t.via));
        if (t.dur > 0) c.addView(info("Safar", Bus.duration(t.dur)));
        if (t.fare > 0) c.addView(info("Kiraya", L.f("₹%d (lagbhag, ek insaan)", t.fare)));
        c.addView(info("Ticket", t.book ? "Online booking ho sakti hai, ya bus me conductor se" : "Bus me conductor se ticket lo"));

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
            btns.addView(book, U.lpm(this, 0, -2, 10, 0, 0, 0));
            ((LinearLayout.LayoutParams) book.getLayoutParams()).weight = 1;
        }
        c.addView(btns);

        d.setContentView(c);
        d.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT));
        d.getWindow().setLayout(getResources().getDisplayMetrics().widthPixels - dp(32), ViewGroup.LayoutParams.WRAP_CONTENT);
        d.show();
    }

    View stop(String place, String time, String label) {
        LinearLayout l = U.col(this);
        l.addView(U.text(this, label, 11.5f, U.MUTED, U.MEDIUM));
        l.addView(U.text(this, time, 20, U.INK, U.BOLD));
        l.addView(U.text(this, place, 13, U.GREEN, U.BOLD));
        return l;
    }

    View info(String k, String v) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(5), 0, dp(5));
        r.addView(U.text(this, k, 13, U.MUTED, U.MEDIUM), new LinearLayout.LayoutParams(dp(70), -2));
        TextView tv = U.text(this, v, 13.5f, U.INK, U.REGULAR);
        r.addView(tv, new LinearLayout.LayoutParams(0, -2, 1));
        return r;
    }

    public void pickPlace(final boolean isFrom) {
        final Dialog d = new Dialog(getActivity());
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(26)));
        c.setPadding(dp(18), dp(20), dp(18), dp(10));
        c.addView(U.h2(this, isFrom ? "Kahan se?" : "Kahan tak?"));
        final EditText q = new EditText(this);
        q.setHint(L.t("Gaon ya shehar ka naam likho"));
        q.setInputType(InputType.TYPE_CLASS_TEXT);
        q.setSingleLine(true);
        q.setTextSize(15);
        q.setBackground(U.round(0xFFF1F5F3, dp(14)));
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
                    list.addView(groupLabel(isFrom ? L.f("%s ki seedhi bus yahan se", to) : L.f("%s se seedhi bus", from)));
                    for (Bus.Place p : direct) list.addView(placeRow(p, isFrom, d, true));
                }
                if (!rest.isEmpty()) {
                    list.addView(groupLabel(direct.isEmpty() ? "Sab jagah" : "Baaki jagah"));
                    for (Bus.Place p : rest) list.addView(placeRow(p, isFrom, d, false));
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
        TextView t = U.text(this, s.toUpperCase(java.util.Locale.ENGLISH), 11, U.MUTED, U.BOLD);
        t.setPadding(dp(4), dp(12), 0, dp(4));
        return t;
    }

    View placeRow(final Bus.Place p, final boolean isFrom, final Dialog d, boolean direct) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setBackground(U.ripple(U.round(Color.TRANSPARENT, dp(12)), 0x14035E43));
        r.setPadding(dp(6), dp(11), dp(6), dp(11));
        View dot = new View(this);
        dot.setBackground(U.round(direct ? U.GREEN : 0xFFD1D5DB, dp(5)));
        r.addView(dot, U.lpm(this, dp(10), dp(10), 0, 0, 12, 0));
        r.addView(U.text(this, p.name, 16, direct ? U.INK : 0xFF6B7280, U.MEDIUM), new LinearLayout.LayoutParams(0, -2, 1));
        if (p.gu.length() > 0) r.addView(U.text(this, p.gu, 14, U.MUTED, Fonts.GU));
        boolean sel = p.name.equals(isFrom ? from : to);
        if (sel) r.setBackground(U.round(U.GREEN_LIGHT, dp(12)));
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
