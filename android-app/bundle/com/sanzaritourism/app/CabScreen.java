package com.sanzaritourism.app;

import android.app.Dialog;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.location.Location;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

/**
 * One way cab for customers: search a route, see cabs going that way, pick seats, pay (test mode
 * for now), and follow the booking until the driver confirms and the cab comes live on the map.
 * Modes (extra "mode"): search (default), results, book, status, mine.
 */
public class CabScreen extends CabUi {
    String mode, from, to, date;
    int want = 1;
    boolean full;
    List<Cab.Trip> trips;

    @Override
    public void onCreate(Bundle state) {
        Intent i = getIntent();
        mode = i.getStringExtra("mode");
        if (mode == null) mode = "search";
        from = i.getStringExtra("from");
        to = i.getStringExtra("to");
        if (from == null) from = Cab.prefs(this).getString("cab_from", "Ahmedabad");
        if (to == null) to = Cab.prefs(this).getString("cab_to", "Bhuj");
        date = i.getStringExtra("date");
        if (date == null) date = Cab.today();
        want = i.getIntExtra("seats", 1);
        full = i.getBooleanExtra("full", false);
        root();
        Ga.screen(this, "Cab " + mode);
        if ("results".equals(mode)) Ga.event(this, "cab_search", "route", from + " - " + to, "full_cab", full ? "yes" : "no");
        if ("results".equals(mode)) results();
        else if ("book".equals(mode)) book();
        else if ("status".equals(mode)) status();
        else if ("mine".equals(mode)) mine();
        else search();
    }

    Intent go(String m) {
        return screenIntent(CabScreen.class).putExtra("mode", m).putExtra("from", from).putExtra("to", to)
                .putExtra("date", date).putExtra("seats", want).putExtra("full", full);
    }

    // =============== 1. search ===============

    TextView seatsTv;
    LinearLayout datesRow, segRow, popularBox, todayBox;

    void search() {
        clear();
        header(Cab.myBookingIds(this).isEmpty() && Cab.myPhone(this).length() == 0 ? "Aadhe daam" : "Meri bookings",
                "One way cab", "Wapas ja rahi taxi me seat ya poori cab", 52);
        if (kicker != null && !"Aadhe daam".equals(kicker.getText().toString()))
            kicker.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { startActivity(go("mine")); } });
        LinearLayout c = overlapCard(38);
        c.addView(routeBlock(from, to, new Runnable() {
            public void run() { pickCity("Kahan se?", new Pick() { public void pick(String v) { from = v; setPlace(fromTv, v); saveRoute(); } }); }
        }, new Runnable() {
            public void run() { pickCity("Kahan tak?", new Pick() { public void pick(String v) { to = v; setPlace(toTv, v); saveRoute(); } }); }
        }, new Runnable() {
            public void run() { String t = from; from = to; to = t; setPlace(fromTv, from); setPlace(toTv, to); saveRoute(); }
        }));
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(0, dp(10), 0, 0);
        datesRow = U.row(this);
        r.addView(datesRow);
        r.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        seatsTv = U.text(this, "👤 " + want + " ▾", 12.5f, U.INK, U.BOLD);
        seatsTv.setBackground(U.ripple(U.round(FIELD, dp(16)), 0x22035E43));
        seatsTv.setPadding(dp(10), dp(6), dp(10), dp(6));
        seatsTv.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                final String[] n = {"1", "2", "3", "4", "5", "6"};
                new android.app.AlertDialog.Builder(getActivity()).setTitle(L.t(CabScreen.this, "Kitne log?"))
                        .setItems(n, new android.content.DialogInterface.OnClickListener() {
                            public void onClick(android.content.DialogInterface d, int w) { want = w + 1; seatsTv.setText("👤 " + want + " ▾"); }
                        }).show();
            }
        });
        r.addView(seatsTv);
        c.addView(r);
        paintDates();
        segRow = U.row(this);
        segRow.setBackground(U.round(0xFFF0F2EE, dp(12)));
        segRow.setPadding(dp(3), dp(3), dp(3), dp(3));
        c.addView(segRow, U.lpm(this, -1, -2, 0, 10, 0, 0));
        paintSeg(null);
        TextView goBtn = U.button(this, "Cab dhundo", SAFFRON, Color.WHITE, R.drawable.ic_car);
        goBtn.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (from.equalsIgnoreCase(to)) { toast("Kahan se aur kahan tak alag chuno"); return; }
                saveRoute();
                startActivity(go("results"));
            }
        });
        c.addView(goBtn, U.lpm(this, -1, -2, 0, 12, 0, 0));
        LinearLayout trust = U.row(this);
        trust.setGravity(Gravity.CENTER);
        trust.setPadding(0, dp(10), 0, 0);
        String[] tr = {"✓ Verified drivers", "🔒 App me booking", "📍 Live gaadi"};
        for (int i = 0; i < tr.length; i++) trust.addView(U.text(this, L.t(this, tr[i]) + (i < 2 ? "   " : ""), 10.5f, INK2, U.BOLD));
        c.addView(trust);

        sectionTitle("Popular routes", null);
        popularBox = U.row(this);
        popularBox.setPadding(dp(14), 0, dp(8), 0);
        page.addView(hs(popularBox));
        TextView rt = sectionTitle("Aane wali cabs", "Sab dekho");
        todayBox = U.col(this);
        page.addView(todayBox);
        todayBox.addView(loading("Cabs aa rahi hain…"));
        if (rt != null) rt.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { startActivity(go("results").putExtra("any", true)); } });

        View cta = driverCta();
        cta.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { startActivity(screenIntent(CabDriverScreen.class)); } });
        page.addView(cta, U.lpm(this, -1, -2, 14, 6, 14, 0));
        LinearLayout links = U.row(this);
        links.setPadding(dp(14), dp(10), dp(14), 0);
        TextView bus = smallBtn("🚌 Kutch bus timetable", Color.WHITE, INK2);
        bus.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { startActivity(screenIntent(BusScreen.class)); } });
        links.addView(bus, new LinearLayout.LayoutParams(0, -2, 1));
        links.addView(new View(this), new LinearLayout.LayoutParams(dp(8), 1));
        TextView rent = smallBtn("🚗 Poori gaadi rent", Color.WHITE, INK2);
        rent.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { startActivity(screenIntent(BookingScreen.class).putExtra("type", BookingScreen.CAB)); } });
        links.addView(rent, new LinearLayout.LayoutParams(0, -2, 1));
        page.addView(links);

        bg(new Work() { public void call() throws Exception { trips = Cab.openTrips(); } }, new Done() {
            public void done(String err) {
                todayBox.removeAllViews();
                if (err != null) { todayBox.addView(empty("📶", "Cabs load nahi hui", "Internet check karke dobara kholo"), U.lpm(CabScreen.this, -1, -2, 14, 0, 14, 0)); return; }
                fillPopular();
                int n = 0;
                for (Cab.Trip t : trips) {
                    if (!"open".equals(t.status) || t.left() == 0) continue;
                    todayBox.addView(cabCard(t, true), U.lpm(CabScreen.this, -1, -2, 14, 0, 14, 10));
                    if (++n >= 3) break;
                }
                if (n == 0) todayBox.addView(empty("🚕", "Abhi koi cab nahi", "Drivers trip daalte hi yahan dikhegi"), U.lpm(CabScreen.this, -1, -2, 14, 0, 14, 0));
            }
        });
    }

    void saveRoute() { Cab.prefs(this).edit().putString("cab_from", from).putString("cab_to", to).apply(); }

    void paintDates() {
        datesRow.removeAllViews();
        String[][] ds = {{Cab.today(), "Aaj"}, {Cab.plusDays(1), "Kal"}, {Cab.plusDays(2), Cab.dateLabel(Cab.plusDays(2)).split(",")[0] + " " + Cab.plusDays(2).substring(8).replaceFirst("^0", "")}};
        boolean other = true;
        for (final String[] d : ds) {
            boolean on = d[0].equals(date);
            if (on) other = false;
            TextView p = pill(d[1], on);
            p.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { date = d[0]; paintDates(); } });
            datesRow.addView(p, U.lpm(this, -2, -2, 0, 0, 6, 0));
        }
        TextView cal = pill(other ? Cab.dateLabel(date) : "📅", other);
        cal.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { pickDate(date, new Pick() { public void pick(String v) { date = v; paintDates(); } }); }
        });
        datesRow.addView(cal);
    }

    void paintSeg(String priceHint) {
        segRow.removeAllViews();
        String[][] sg = {{"Seat chahiye", "Sirf aapki seats"}, {"Poori cab", "Puri gaadi aapki"}};
        for (int i = 0; i < 2; i++) {
            final boolean f = i == 1;
            LinearLayout t = U.col(this);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, dp(6), 0, dp(6));
            boolean on = f == full;
            TextView a = U.text(this, sg[i][0], 13, on ? BRAND_GREEN : U.MUTED, U.BOLD);
            a.setGravity(Gravity.CENTER);
            t.addView(a, new LinearLayout.LayoutParams(-1, -2));
            TextView b = U.text(this, sg[i][1], 10.5f, U.MUTED, U.MEDIUM);
            b.setGravity(Gravity.CENTER);
            t.addView(b, new LinearLayout.LayoutParams(-1, -2));
            if (on) { t.setBackground(U.round(Color.WHITE, dp(10))); t.setElevation(dp(1)); }
            t.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { full = f; paintSeg(null); } });
            segRow.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        }
    }

    void fillPopular() {
        popularBox.removeAllViews();
        Map<String, int[]> agg = new LinkedHashMap<String, int[]>();
        for (Cab.Trip t : trips) {
            if (t.left() == 0 || !"open".equals(t.status)) continue;
            String k = t.from + "→" + t.to;
            int[] a = agg.get(k);
            if (a == null) agg.put(k, a = new int[]{0, Integer.MAX_VALUE});
            a[0]++;
            if (t.price > 0) a[1] = Math.min(a[1], t.price);
        }
        List<String[]> items = new ArrayList<String[]>();
        for (Map.Entry<String, int[]> e : agg.entrySet()) {
            String[] p = e.getKey().split("→");
            items.add(new String[]{p[0], p[1], e.getValue()[0] + " " + L.t(this, "cabs"), e.getValue()[1] == Integer.MAX_VALUE ? "" : L.f("%s se", Cab.rs(e.getValue()[1]))});
        }
        String[][] base = {{"Ahmedabad", "Bhuj"}, {"Bhuj", "Ahmedabad"}, {"Rajkot", "Bhuj"}, {"Gandhidham", "Ahmedabad"}};
        for (String[] b : base) if (!agg.containsKey(b[0] + "→" + b[1])) items.add(new String[]{b[0], b[1], null, null});
        for (final String[] p : items) {
            LinearLayout m = U.col(this);
            m.setBackground(U.ripple(U.round(Color.WHITE, dp(16)), 0x22035E43));
            U.soft(m);
            m.setPadding(dp(12), dp(10), dp(12), dp(10));
            m.addView(U.text(this, p[0], 13, U.INK, U.BOLD));
            m.addView(U.text(this, "→ " + p[1], 13, U.INK, U.BOLD));
            LinearLayout b = U.row(this);
            b.setGravity(Gravity.CENTER_VERTICAL);
            b.setPadding(0, dp(6), 0, 0);
            if (p[2] != null) {
                b.addView(tag(p[2], GREEN_SOFT, BRAND_GREEN));
                if (p[3].length() > 0) b.addView(U.text(this, "  " + p[3], 11.5f, SAFFRON, U.BOLD));
            } else b.addView(tag("Dekho", FIELD, U.MUTED));
            m.addView(b);
            m.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { from = p[0]; to = p[1]; saveRoute(); startActivity(go("results").putExtra("anyDate", true)); }
            });
            popularBox.addView(m, U.lpm(this, -2, -2, 0, 2, 8, 6));
        }
    }

    View driverCta() {
        LinearLayout c = U.row(this);
        c.setGravity(Gravity.CENTER_VERTICAL);
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{0xFFFFF4E8, 0xFFFDE3C8});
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
        boolean isDriver = Cab.driverPhone(this).length() > 0;
        t.addView(U.text(this, isDriver ? "Driver panel" : "Taxi driver ho?", 14.5f, 0xFF7A3C03, U.BOLD));
        t.addView(U.text(this, isDriver ? "Apni trips aur bookings dekho" : "Khali wapsi ki trip daalo, free", 12, 0xFF9A4A04, U.MEDIUM));
        c.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        TextView j = U.text(this, isDriver ? "Kholo" : "Join", 12.5f, Color.WHITE, U.BOLD);
        j.setBackground(U.round(SAFFRON, dp(14)));
        j.setPadding(dp(14), dp(7), dp(14), dp(7));
        c.addView(j);
        return c;
    }

    // =============== 2. results ===============

    int filter = 0;
    LinearLayout list;
    TextView countTv;

    void results() {
        clear();
        final boolean any = getIntent().getBooleanExtra("any", false), anyDate = getIntent().getBooleanExtra("anyDate", false);
        header(any || anyDate ? null : Cab.dateLabel(date), any ? "Saari cabs" : from + " → " + to,
                any ? "Har route ki aane wali cabs" : anyDate ? "Aane wale saare din" : (full ? L.t(this, "Poori cab") : L.f("%d seat chahiye", want)), 16);
        LinearLayout f = U.row(this);
        f.setPadding(dp(14), dp(12), dp(8), dp(2));
        final String[] fl = {"Sab", "Subah", "Dopahar", "Raat", "Sedan", "SUV", "Premium"};
        final LinearLayout fr = f;
        for (int i = 0; i < fl.length; i++) {
            final int k = i;
            TextView p = pill(fl[i], i == 0);
            p.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    filter = k;
                    for (int j = 0; j < fr.getChildCount(); j++) {
                        TextView x = (TextView) fr.getChildAt(j);
                        boolean on = j == k;
                        x.setTextColor(on ? Color.WHITE : U.INK);
                        x.setBackground(on ? U.round(BRAND_GREEN, dp(16)) : U.roundStroke(Color.WHITE, dp(16), dp(1), LINE));
                    }
                    fillResults(any, anyDate);
                }
            });
            f.addView(p, U.lpm(this, -2, -2, 0, 0, 6, 0));
        }
        page.addView(hs(f));
        countTv = U.text(this, "", 12, INK2, U.BOLD);
        countTv.setPadding(dp(18), dp(8), dp(18), dp(8));
        page.addView(countTv);
        list = U.col(this);
        page.addView(list);
        list.addView(loading("Cabs dhoondh rahe hain…"));
        TextView note = U.text(this, "Book dabao, seat chuno, driver app me confirm karega. Trip ke din gaadi map pe live dikhegi.", 11.5f, U.MUTED, U.REGULAR);
        note.setGravity(Gravity.CENTER);
        note.setPadding(dp(28), dp(4), dp(28), 0);
        page.addView(note);
        bg(new Work() { public void call() throws Exception { trips = Cab.openTrips(); } }, new Done() {
            public void done(String err) {
                if (err != null) { list.removeAllViews(); list.addView(empty("📶", "Cabs load nahi hui", err), U.lpm(CabScreen.this, -1, -2, 14, 0, 14, 0)); return; }
                fillResults(any, anyDate);
            }
        });
    }

    boolean passes(Cab.Trip t) {
        int m = Cab.minutes(t.time);
        switch (filter) {
            case 1: return m < 12 * 60;
            case 2: return m >= 12 * 60 && m < 17 * 60;
            case 3: return m >= 17 * 60;
            case 4: return "Sedan".equals(t.carType);
            case 5: return "SUV".equals(t.carType);
            case 6: return "Premium".equals(t.carType) || "Tempo".equals(t.carType);
            default: return true;
        }
    }

    void fillResults(boolean any, boolean anyDate) {
        list.removeAllViews();
        int n = 0, seats = 0;
        List<Cab.Trip> sameRoute = new ArrayList<Cab.Trip>();
        for (Cab.Trip t : trips) {
            boolean route = any || (t.from.equalsIgnoreCase(from) && t.to.equalsIgnoreCase(to));
            if (!route || !"open".equals(t.status)) continue;
            if (!any && !anyDate && !t.date.equals(date)) { if (t.left() > 0) sameRoute.add(t); continue; }
            if (full ? !t.whollyFree() : t.left() < want) continue;
            if (!passes(t)) continue;
            list.addView(cabCard(t, any || anyDate), U.lpm(this, -1, -2, 14, 0, 14, 10));
            n++;
            seats += t.left();
        }
        countTv.setText(L.f("%d cabs · %d seats khali", n, seats));
        if (n > 0) return;
        list.addView(empty("🚕", "Is din koi cab nahi mili", "Dusra din ya filter try karo. Naye drivers roz trip daalte hain."), U.lpm(this, -1, -2, 14, 0, 14, 10));
        if (!sameRoute.isEmpty()) {
            TextView h = U.text(this, "Isi route pe dusre din", 13, U.INK, U.BOLD);
            h.setPadding(dp(18), dp(8), dp(18), dp(6));
            list.addView(h);
            LinearLayout r = U.row(this);
            r.setPadding(dp(14), 0, dp(8), dp(6));
            List<String> seen = new ArrayList<String>();
            for (final Cab.Trip t : sameRoute) {
                if (seen.contains(t.date)) continue;
                seen.add(t.date);
                TextView p = pill(Cab.dateLabel(t.date), false);
                p.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { date = t.date; startActivity(go("results")); finish(); } });
                r.addView(p, U.lpm(this, -2, -2, 0, 0, 6, 0));
            }
            list.addView(hs(r));
        }
    }

    View cabCard(final Cab.Trip t, boolean showDate) {
        LinearLayout c = U.col(this);
        c.setBackground(U.ripple(U.round(Color.WHITE, dp(18)), 0x11035E43));
        U.soft(c);
        c.setPadding(dp(14), dp(12), dp(14), dp(10));
        LinearLayout tr = U.row(this);
        tr.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout tl = U.col(this);
        LinearLayout times = U.row(this);
        times.setGravity(Gravity.CENTER_VERTICAL);
        times.addView(U.text(this, Cab.time12(t.time), 16, U.INK, U.BOLD));
        if (t.arrive.length() > 0) {
            LinearLayout mid = U.col(this);
            mid.setGravity(Gravity.CENTER_HORIZONTAL);
            TextView dur = U.text(this, Cab.duration(t.time, t.arrive), 9.5f, U.MUTED, U.BOLD);
            dur.setGravity(Gravity.CENTER);
            mid.addView(dur, new LinearLayout.LayoutParams(-1, -2));
            View ln = new View(this);
            ln.setBackgroundColor(0xFFCFDCD3);
            mid.addView(ln, new LinearLayout.LayoutParams(-1, dp(2)));
            times.addView(mid, U.lpm(this, dp(48), -2, 8, 0, 8, 0));
            times.addView(U.text(this, Cab.time12(t.arrive), 16, U.INK, U.BOLD));
        }
        tl.addView(times);
        String sub = (showDate ? Cab.dateLabel(t.date) + " · " + t.from + " → " + t.to : L.t(this, "Pickup") + ": " + t.pickup);
        TextView st = U.text(this, sub, 11.5f, U.MUTED, U.MEDIUM);
        st.setSingleLine(true);
        st.setEllipsize(android.text.TextUtils.TruncateAt.END);
        tl.addView(st);
        tr.addView(tl, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout pr = U.col(this);
        pr.setGravity(Gravity.END);
        LinearLayout pp = U.row(this);
        pp.setGravity(Gravity.BOTTOM);
        pp.addView(U.text(this, Cab.rs(t.price), 18, BRAND_GREEN, U.BOLD));
        pp.addView(U.text(this, "/seat", 10.5f, U.MUTED, U.MEDIUM), U.lpm(this, -2, -2, 2, 0, 0, 2));
        pr.addView(pp);
        if (t.priceFull > 0) pr.addView(U.text(this, L.t(this, "Cab") + " " + Cab.rs(t.priceFull), 11, U.MUTED, U.MEDIUM));
        tr.addView(pr);
        c.addView(tr);
        LinearLayout cr = U.row(this);
        cr.setGravity(Gravity.CENTER_VERTICAL);
        cr.setPadding(0, dp(9), 0, 0);
        cr.addView(U.icon(this, R.drawable.ic_car, INK2, 15), new LinearLayout.LayoutParams(dp(15), dp(15)));
        TextView cm = U.text(this, " " + t.carModel, 13, U.INK, U.BOLD);
        cm.setSingleLine(true);
        cr.addView(cm);
        cr.addView(tag(t.carType, GREEN_SOFT, BRAND_GREEN), U.lpm(this, -2, -2, 6, 0, 0, 0));
        cr.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        int left = t.left();
        cr.addView(U.text(this, left == 0 ? L.t(this, "Full") : L.f("%d seats khali", left), 11.5f, left == 0 ? RED : left <= 2 ? SAFFRON : BRAND_GREEN, U.BOLD));
        c.addView(cr);
        StringBuilder meta = new StringBuilder();
        meta.append(t.ac ? "❄ AC" : "Non AC").append("  ·  🧳 ").append(t.bags).append(" ").append(L.t(this, "bags"));
        if (t.via.length() > 0) meta.append("  ·  ").append(L.t(this, "Via")).append(" ").append(t.via);
        TextView mt = U.text(this, meta.toString(), 11, U.MUTED, U.MEDIUM);
        mt.setSingleLine(true);
        mt.setEllipsize(android.text.TextUtils.TruncateAt.END);
        mt.setPadding(0, dp(4), 0, 0);
        c.addView(mt);
        c.addView(seatStrip(t), U.lpm(this, -1, -2, 0, 8, 0, 0));
        View sep = new View(this);
        sep.setBackgroundColor(0xFFF0F2EE);
        c.addView(sep, U.lpm(this, -1, 1, 0, 9, 0, 8));
        LinearLayout dr = U.row(this);
        dr.setGravity(Gravity.CENTER_VERTICAL);
        dr.addView(avatar(t.driverPhoto, t.driverId, 32));
        LinearLayout dn = U.col(this);
        dn.setPadding(dp(8), 0, 0, 0);
        LinearLayout nm = U.row(this);
        nm.setGravity(Gravity.CENTER_VERTICAL);
        nm.addView(U.text(this, t.driverName, 12.5f, U.INK, U.BOLD));
        TextView ver = U.text(this, "✓", 8, Color.WHITE, U.BOLD);
        ver.setGravity(Gravity.CENTER);
        ver.setBackground(U.round(0xFF2563EB, dp(6)));
        nm.addView(ver, U.lpm(this, dp(12), dp(12), 4, 0, 0, 0));
        dn.addView(nm);
        String rating = "★ " + String.format(java.util.Locale.US, "%.1f", t.rating) + (t.tripsDone > 0 ? " · " + t.tripsDone + " " + L.t(this, "trips") : "") + " · " + t.carNoMasked();
        dn.addView(U.text(this, rating, 10.5f, U.MUTED, U.MEDIUM));
        dr.addView(dn, new LinearLayout.LayoutParams(0, -2, 1));
        TextView bk = U.text(this, left == 0 ? "Full" : "Book", 13, Color.WHITE, U.BOLD);
        bk.setGravity(Gravity.CENTER);
        bk.setBackground(U.ripple(U.round(left == 0 ? SEAT_TAKEN : SAFFRON, dp(12)), 0x33FFFFFF));
        bk.setPadding(dp(18), dp(7), dp(18), dp(7));
        dr.addView(bk);
        c.addView(dr);
        View.OnClickListener open = new View.OnClickListener() {
            public void onClick(View v) {
                if (t.left() == 0) { toast("Is cab me seat khali nahi"); return; }
                startActivity(go("book").putExtra("trip", t.id));
            }
        };
        c.setOnClickListener(open);
        bk.setOnClickListener(open);
        return c;
    }

    // =============== 3. book + test payment ===============

    Cab.Trip trip;
    TreeSet<Integer> picked = new TreeSet<Integer>();
    LinearLayout fare;
    TextView payBtn;
    EditText nameE, phoneE, pickE;
    int pickMode = 0;
    double lat, lng;

    void book() {
        clear();
        header("Step 1/2", "Seat book karo", "Driver app me confirm karega", 52);
        final LinearLayout c = overlapCard(38);
        c.addView(loading("Trip khul rahi hai…"));
        final String id = getIntent().getStringExtra("trip");
        bg(new Work() { public void call() throws Exception { trip = Cab.tripById(id); } }, new Done() {
            public void done(String err) {
                c.removeAllViews();
                if (err != null || trip == null) { c.addView(empty("😕", "Trip nahi mili", err)); return; }
                fillBook(c);
            }
        });
    }

    void fillBook(LinearLayout c) {
        form = c;
        final Cab.Trip t = trip;
        LinearLayout mini = U.row(this);
        mini.setGravity(Gravity.CENTER_VERTICAL);
        mini.setBackground(U.round(FIELD, dp(14)));
        mini.setPadding(dp(12), dp(10), dp(12), dp(10));
        LinearLayout a = U.col(this);
        a.addView(U.text(this, t.from + " → " + t.to, 14, U.INK, U.BOLD));
        a.addView(U.text(this, Cab.dateLabel(t.date) + " · " + Cab.time12(t.time) + " · " + t.carModel + " · " + t.carNoMasked(), 11, U.MUTED, U.MEDIUM));
        mini.addView(a, new LinearLayout.LayoutParams(0, -2, 1));
        mini.addView(tag(L.f("%d seats khali", t.left()), GREEN_SOFT, BRAND_GREEN));
        c.addView(mini);
        LinearLayout dr = U.row(this);
        dr.setGravity(Gravity.CENTER_VERTICAL);
        dr.setPadding(0, dp(10), 0, 0);
        dr.addView(avatar(t.driverPhoto, t.driverId, 26));
        dr.addView(U.text(this, "  " + t.driverName + " ✓  ·  ★ " + String.format(java.util.Locale.US, "%.1f", t.rating) + (t.tripsDone > 0 ? "  ·  " + t.tripsDone + " " + L.t(this, "trips") : ""), 12, INK2, U.BOLD));
        c.addView(dr);

        group("Seat chuno");
        picked.clear();
        if (full && t.whollyFree()) { for (int s = 1; s <= t.seats; s++) picked.add(s); }
        else {
            full = false;
            for (int s = 1; s <= t.seats && picked.size() < want; s++) if (t.free(s)) picked.add(s);
        }
        final LinearLayout seatsBox = U.col(this);
        c.addView(seatsBox, U.lpm(this, -1, -2, 0, 4, 0, 0));
        final Runnable[] paintSeats = new Runnable[1];
        paintSeats[0] = new Runnable() {
            public void run() {
                seatsBox.removeAllViews();
                seatsBox.addView(seatPicker(t, picked, new SeatsChanged() { public void changed() { full = false; paintFare(); } }));
                if (t.whollyFree() && t.priceFull > 0) {
                    LinearLayout fc = U.row(CabScreen.this);
                    fc.setGravity(Gravity.CENTER_VERTICAL);
                    fc.setBackground(U.ripple(full ? U.roundStroke(GREEN_SOFT, dp(12), dp(2), BRAND_GREEN) : U.roundStroke(Color.WHITE, dp(12), dp(1), LINE), 0x22035E43));
                    fc.setPadding(dp(12), dp(9), dp(12), dp(9));
                    fc.addView(U.text(CabScreen.this, (full ? "☑ " : "☐ ") + L.t(CabScreen.this, "Poori cab book karo"), 13, full ? BRAND_GREEN : U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
                    fc.addView(U.text(CabScreen.this, Cab.rs(t.priceFull), 13, SAFFRON, U.BOLD));
                    fc.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) {
                            full = !full;
                            picked.clear();
                            if (full) for (int s = 1; s <= t.seats; s++) picked.add(s); else if (t.free(1)) picked.add(1);
                            paintSeats[0].run();
                            paintFare();
                        }
                    });
                    seatsBox.addView(fc, U.lpm(CabScreen.this, -1, -2, 0, 8, 0, 0));
                }
            }
        };
        paintSeats[0].run();

        group("Pickup kahan se?");
        final boolean canLoc = locDeclared();
        String[][] opts = canLoc
                ? new String[][]{{t.pickup.length() > 0 ? t.pickup : "Driver ka point", "Driver ka point"}, {"📍 Meri jagah", "Live location"}, {"✏️ Dusri jagah", "Address likho"}}
                : new String[][]{{t.pickup.length() > 0 ? t.pickup : "Driver ka point", "Driver ka point"}, {"✏️ Dusri jagah", "Address likho"}};
        final LinearLayout pickBox = U.col(this);
        c.addView(choiceRow(opts, 0, new Chose() {
            public void chose(int i) {
                pickMode = canLoc ? i : (i == 1 ? 2 : 0);
                pickBox.removeAllViews();
                pickE = null;
                if (pickMode == 1) {
                    if (!locGranted()) { askLoc(); pickBox.addView(note("Location ki permission do, phir dobara 'Meri jagah' chuno")); return; }
                    Location l = lastLocation();
                    if (l == null) { pickBox.addView(note("Location nahi mili. GPS on karo ya address likho.")); return; }
                    lat = l.getLatitude(); lng = l.getLongitude();
                    pickBox.addView(note(L.f("✓ Aapki location driver ko dikhegi (%s)", String.format(java.util.Locale.US, "%.4f, %.4f", lat, lng))));
                    pickE = input(pickBox, "Landmark (optional)", "Jaise: Vastrapur lake gate", "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
                } else if (pickMode == 2) {
                    lat = 0; lng = 0;
                    pickE = input(pickBox, "Pickup address", "Society, area, landmark", "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
                } else { lat = 0; lng = 0; }
            }
        }));
        c.addView(pickBox);

        group("Savari");
        LinearLayout[] tw = two(c);
        nameE = input(tw[0], "Naam", "Aapka naam", Cab.myName(this), InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        phoneE = input(tw[1], "Mobile", "10 digit", Cab.myPhone(this), InputType.TYPE_CLASS_PHONE);

        fare = U.col(this);
        fare.setBackground(U.round(0xFFFFF8F0, dp(14)));
        fare.setPadding(dp(12), dp(8), dp(12), dp(8));
        c.addView(fare, U.lpm(this, -1, -2, 0, 12, 0, 0));
        payBtn = U.button(this, "Aage: Payment", SAFFRON, Color.WHITE, R.drawable.ic_send);
        payBtn.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { checkAndPay(); } });
        c.addView(payBtn, U.lpm(this, -1, -2, 0, 12, 0, 0));
        c.addView(note("Driver app me confirm karega. Confirm hote hi yahan aur 'Meri bookings' me dikhega."));
        paintFare();
    }

    int amount() { return full ? trip.priceFull : trip.price * picked.size(); }

    void paintFare() {
        if (fare == null) return;
        fare.removeAllViews();
        if (full) fare.addView(kv(L.f("Poori cab (%d seats)", trip.seats), Cab.rs(trip.priceFull), false));
        else fare.addView(kv((picked.isEmpty() ? L.t(this, "Seat chuno") : L.t(this, "Seat") + " " + Cab.join(picked).replace(",", ", ")) + " × " + Cab.rs(trip.price), Cab.rs(amount()), false));
        fare.addView(kv("Booking fee", "₹0", false));
        View sep = new View(this);
        sep.setBackgroundColor(0xFFF3DFC8);
        fare.addView(sep, U.lpm(this, -1, 1, 0, 4, 0, 4));
        fare.addView(kv("Total", Cab.rs(amount()), true));
        payBtn.setText(L.t(this, "Aage: Payment") + " · " + Cab.rs(amount()));
    }

    void checkAndPay() {
        String name = nameE.getText().toString().trim(), phone = Fire.phone10(phoneE.getText().toString());
        if (picked.isEmpty()) { toast("Kam se kam ek seat chuno"); return; }
        if (name.length() < 2) { nameE.setError(L.t(this, "Naam likho")); nameE.requestFocus(); return; }
        if (phone.length() != 10) { phoneE.setError(L.t(this, "10 digit mobile number")); phoneE.requestFocus(); return; }
        String pickup;
        if (pickMode == 0) pickup = trip.pickup.length() > 0 ? trip.pickup : L.t(this, "Driver ka point");
        else if (pickMode == 1) {
            if (lat == 0 && lng == 0) { toast("Location nahi mili. 'Dusri jagah' me address likho."); return; }
            pickup = L.t(this, "Meri location") + (pickE != null && pickE.getText().length() > 0 ? " · " + pickE.getText().toString().trim() : "");
        } else {
            if (pickE == null || pickE.getText().toString().trim().length() < 3) { toast("Pickup address likho"); return; }
            pickup = pickE.getText().toString().trim();
        }
        payDialog(name, phone, pickup);
    }

    /** Payment sheet. Test mode until Cab.PAY_LIVE: nothing is charged. */
    void payDialog(final String name, final String phone, final String pickup) {
        final Dialog d = new Dialog(getActivity());
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        final LinearLayout box = U.col(this);
        box.setBackground(U.round(Color.WHITE, dp(22)));
        box.setPadding(dp(18), dp(16), dp(18), dp(16));
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.addView(U.text(this, "Payment", 18, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        top.addView(U.text(this, Cab.rs(amount()), 18, BRAND_GREEN, U.BOLD));
        box.addView(top);
        if (!Cab.PAY_LIVE) {
            TextView test = U.text(this, "🧪 TEST MODE · Abhi koi paisa nahi katega. Office live karega tab asli payment hoga.", 11.5f, 0xFF7A5A00, U.BOLD);
            test.setBackground(U.round(0xFFFFF7D6, dp(10)));
            test.setPadding(dp(10), dp(8), dp(10), dp(8));
            box.addView(test, U.lpm(this, -1, -2, 0, 10, 0, 4));
        }
        final String[][] ways = {{"📱  UPI", "GPay, PhonePe, Paytm", "test-upi"}, {"💳  Card", "Debit / Credit card", "test-card"}, {"💵  Gaadi me driver ko", "Cash ya UPI, safar ke time", "cash"}};
        final int[] sel = {0};
        final LinearLayout opts = U.col(this);
        final Runnable[] paint = new Runnable[1];
        paint[0] = new Runnable() {
            public void run() {
                opts.removeAllViews();
                for (int i = 0; i < ways.length; i++) {
                    final int k = i;
                    LinearLayout r = U.row(CabScreen.this);
                    r.setGravity(Gravity.CENTER_VERTICAL);
                    boolean on = sel[0] == i;
                    r.setBackground(on ? U.roundStroke(GREEN_SOFT, dp(14), dp(2), BRAND_GREEN) : U.roundStroke(FIELD, dp(14), dp(1), LINE));
                    r.setPadding(dp(12), dp(10), dp(12), dp(10));
                    LinearLayout tx = U.col(CabScreen.this);
                    tx.addView(U.text(CabScreen.this, ways[i][0], 14, U.INK, U.BOLD));
                    tx.addView(U.text(CabScreen.this, ways[i][1], 11, U.MUTED, U.MEDIUM));
                    r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
                    r.addView(U.text(CabScreen.this, on ? "◉" : "○", 18, on ? BRAND_GREEN : U.MUTED, U.BOLD));
                    r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { sel[0] = k; paint[0].run(); } });
                    opts.addView(r, U.lpm(CabScreen.this, -1, -2, 0, 8, 0, 0));
                }
            }
        };
        paint[0].run();
        box.addView(opts);
        final TextView pay = U.button(this, "", SAFFRON, Color.WHITE, R.drawable.ic_check);
        pay.setText(L.t(this, "Pay karo") + " " + Cab.rs(amount()) + (Cab.PAY_LIVE ? "" : " (test)"));
        box.addView(pay, U.lpm(this, -1, -2, 0, 14, 0, 0));
        final TextView status = U.text(this, "", 12, U.MUTED, U.MEDIUM);
        status.setGravity(Gravity.CENTER);
        box.addView(status, new LinearLayout.LayoutParams(-1, -2));
        pay.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                pay.setEnabled(false);
                pay.setAlpha(0.6f);
                final boolean cash = "cash".equals(ways[sel[0]][2]);
                status.setText(L.t(CabScreen.this, cash ? "Booking bhej rahe hain…" : "Payment ho raha hai… (test)"));
                final String[] id = {null};
                bg(new Work() {
                    public void call() throws Exception {
                        if (!cash) Thread.sleep(1400);
                        id[0] = Cab.request(CabScreen.this, trip, name, phone, picked, full, pickup, lat, lng, ways[sel[0]][2]);
                    }
                }, new Done() {
                    public void done(String err) {
                        if (err != null) { pay.setEnabled(true); pay.setAlpha(1f); status.setTextColor(RED); status.setText(err); return; }
                        d.dismiss();
                        Ga.event(CabScreen.this, "cab_book_request", "route", trip.from + " - " + trip.to, "payment", cash ? "cash" : "online_test", "value", String.valueOf(amount()), "currency", "INR");
                        toast(cash ? "✓ Booking request bhej di" : "✓ Payment ho gaya (test). Request driver ko gayi.");
                        startActivity(screenIntent(CabScreen.class).putExtra("mode", "status").putExtra("booking", id[0]));
                        finish();
                    }
                });
            }
        });
        d.setContentView(box);
        if (d.getWindow() != null) {
            d.getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
            d.getWindow().setLayout(getResources().getDisplayMetrics().widthPixels - dp(28), -2);
        }
        d.show();
    }

    // =============== 4. booking status + live cab ===============

    Cab.Booking bk;
    JSONObject liveDoc;
    final Runnable poll = new Runnable() { public void run() { loadStatus(); } };

    void status() {
        clear();
        header(null, "Booking", null, 16);
        page.addView(loading("Booking khul rahi hai…"));
        loadStatus();
    }

    void loadStatus() {
        final String id = getIntent().getStringExtra("booking");
        final Cab.Booking[] b = {null};
        final Cab.Trip[] t = {null};
        final JSONObject[] lv = {null};
        bg(new Work() {
            public void call() throws Exception {
                b[0] = Cab.bookingById(id);
                if (b[0] != null) t[0] = Cab.tripById(b[0].tripId);
                if (t[0] != null && "started".equals(t[0].status)) lv[0] = Cab.live(t[0].id);
            }
        }, new Done() {
            public void done(String err) {
                if (err == null && b[0] != null) { bk = b[0]; trip = t[0]; liveDoc = lv[0]; paintStatus(); }
                else if (bk == null) { clear(); header(null, "Booking", null, 16); page.addView(empty("📶", "Booking load nahi hui", err), U.lpm(CabScreen.this, -1, -2, 14, 14, 14, 0)); }
                ui.removeCallbacks(poll);
                if (bk == null || bk.open()) ui.postDelayed(poll, trip != null && "started".equals(trip.status) ? 15000 : 30000);
            }
        });
    }

    void paintStatus() {
        int y = scroll.getScrollY();
        clear();
        final Cab.Booking b = bk;
        boolean started = trip != null && "started".equals(trip.status);
        boolean doneTrip = "done".equals(b.status) || (trip != null && "done".equals(trip.status));
        String title, sub;
        int at;
        if ("rejected".equals(b.status)) { title = "Driver ne mana kiya"; sub = "Koi aur cab chuno, seats khali hain"; at = 0; }
        else if ("cancelled".equals(b.status)) { title = "Booking cancel ho gayi"; sub = "Ye booking ab band hai"; at = 0; }
        else if (doneTrip) { title = "Safar poora hua"; sub = "Sanzari ke saath safar ke liye shukriya"; at = 3; }
        else if ("boarded".equals(b.status)) { title = "Safar chal raha hai"; sub = "Aap gaadi me ho"; at = 2; }
        else if ("confirmed".equals(b.status)) { title = started ? "Gaadi raste me hai" : "Booking confirmed"; sub = started ? "Driver aapke pickup ki taraf aa raha hai" : L.f("Driver ne aapki %d seats pakki kar di", b.seats.size()); at = started ? 2 : 1; }
        else { title = "Request bheji gayi"; sub = "Driver app me confirm karega"; at = 0; }
        header("SZ-" + b.id.substring(0, Math.min(6, b.id.length())).toUpperCase(), title, sub, 52);
        LinearLayout c = overlapCard(38);
        boolean closed = "rejected".equals(b.status) || "cancelled".equals(b.status);
        if (!closed) c.addView(stepper(new String[]{"Request", "Confirmed", "Raste me", "Pahunche"}, at));
        if (started && liveDoc != null && !closed && !doneTrip) {
            FrameLayout mf = new FrameLayout(this);
            mf.setBackground(U.round(FIELD, dp(16)));
            mf.setClipToOutline(true);
            CabMap map = new CabMap(this);
            double la = liveDoc.optDouble("lat", 0), lo = liveDoc.optDouble("lng", 0);
            long age = Cab.ageMin(liveDoc.optString("at"));
            map.setCar(la, lo, liveDoc.optInt("speed") > 3 ? liveDoc.optInt("speed") + " km/h" : L.t(this, "Gaadi yahan hai"));
            if (b.lat != 0) map.setPin(b.lat, b.lng, L.t(this, "Aapka pickup"));
            mf.addView(map, new FrameLayout.LayoutParams(-1, dp(200)));
            TextView live = U.text(this, age <= 2 ? "● LIVE" : "● " + L.f("%d min pehle", (int) Math.min(age, 999)), 10.5f, Color.WHITE, U.BOLD);
            live.setBackground(U.round(age <= 5 ? 0xE6DC2626 : 0xE66B7280, dp(10)));
            live.setPadding(dp(8), dp(3), dp(8), dp(3));
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-2, -2);
            lp.gravity = Gravity.TOP | Gravity.END;
            lp.setMargins(0, dp(10), dp(10), 0);
            mf.addView(live, lp);
            c.addView(mf, U.lpm(this, -1, -2, 0, 12, 0, 0));
            if (b.lat != 0 && !"boarded".equals(b.status)) {
                double km = Cab.km(la, lo, b.lat, b.lng);
                int mins = (int) Math.max(1, Math.round(km / 40 * 60));
                c.addView(etaRow(L.f("Gaadi lagbhag %d min me pickup pe", mins), L.f("%.1f km door", km), b));
            } else c.addView(etaRow("boarded".equals(b.status) ? L.t(this, "Safar chal raha hai") : L.t(this, "Gaadi live chal rahi hai"), L.t(this, "Map pe tap karo: Google Maps me khulega"), b));
        } else if (!closed) {
            String info = doneTrip ? "Safar poora. Agli baar fir milte hain!" : "confirmed".equals(b.status)
                    ? L.f("Trip %s %s ko shuru hogi. Tab gaadi yahan map pe live dikhegi.", Cab.dateLabel(b.date), Cab.time12(b.time))
                    : "Driver ke confirm ka intezaar… Aam taur pe 15 minute me jawab aata hai.";
            TextView it = U.text(this, info, 12.5f, INK2, U.MEDIUM);
            it.setBackground(U.round(FIELD, dp(12)));
            it.setPadding(dp(12), dp(10), dp(12), dp(10));
            c.addView(it, U.lpm(this, -1, -2, 0, 12, 0, 0));
            if ("confirmed".equals(b.status)) c.addView(etaRow(L.t(this, "Gaadi me baithte waqt driver ko OTP batao"), null, b));
        } else {
            TextView again = U.button(this, "Dusri cab dhundo", SAFFRON, Color.WHITE, R.drawable.ic_car);
            again.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { from = b.from; to = b.to; date = b.date; startActivity(go("results")); }
            });
            c.addView(again);
        }

        LinearLayout d = card();
        LinearLayout dr = U.row(this);
        dr.setGravity(Gravity.CENTER_VERTICAL);
        dr.addView(avatar(b.driverPhoto, b.driverId, 38));
        LinearLayout dn = U.col(this);
        dn.setPadding(dp(10), 0, 0, 0);
        dn.addView(U.text(this, b.driverName + " ✓", 14, U.INK, U.BOLD));
        dn.addView(U.text(this, b.carModel, 11.5f, U.MUTED, U.MEDIUM));
        dr.addView(dn, new LinearLayout.LayoutParams(0, -2, 1));
        TextView plate = U.text(this, "confirmed".equals(b.status) || "boarded".equals(b.status) ? b.carNo : maskPlate(b.carNo), 12, U.INK, U.BOLD);
        plate.setBackground(U.roundStroke(0xFFFFF7D6, dp(6), dp(1), 0xFFE5C64A));
        plate.setPadding(dp(8), dp(4), dp(8), dp(4));
        dr.addView(plate);
        d.addView(dr);
        View sep = new View(this);
        sep.setBackgroundColor(0xFFF0F2EE);
        d.addView(sep, U.lpm(this, -1, 1, 0, 10, 0, 6));
        d.addView(kv("Route", b.from + " → " + b.to, false));
        d.addView(kv("Nikalna", Cab.dateLabel(b.date) + " · " + Cab.time12(b.time), false));
        d.addView(kv("Pickup", b.pickup, false));
        d.addView(kv("Seats", b.full ? L.t(this, "Poori cab") : Cab.join(b.seats).replace(",", ", "), false));
        d.addView(kv("Payment", "cash".equals(b.pay) ? L.t(this, "Gaadi me driver ko") : b.pay.startsWith("test") ? L.t(this, "Test payment ✓") : L.t(this, "Paid ✓"), false));
        d.addView(kv("cash".equals(b.pay) ? "Driver ko dena" : "Total", Cab.rs(b.amount), true));
        LinearLayout acts = U.row(this);
        acts.setPadding(0, dp(10), 0, 0);
        List<TextView> btns = new ArrayList<TextView>();
        if (("confirmed".equals(b.status) || "boarded".equals(b.status)) && b.driverPhone.length() > 0) {
            TextView m = smallBtn("💬 Driver ko message", GREEN_SOFT, BRAND_GREEN);
            m.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { U.whatsapp(CabScreen.this, "91" + Fire.phone10(b.driverPhone), "Meri Sanzari one way cab booking SZ-" + b.id.substring(0, 6).toUpperCase() + " (" + b.from + " → " + b.to + ")"); }
            });
            btns.add(m);
        }
        TextView share = smallBtn("📤 Share", GREEN_SOFT, BRAND_GREEN);
        share.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                Intent s = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,
                        L.t(CabScreen.this, "Meri cab: ") + b.from + " → " + b.to + ", " + Cab.dateLabel(b.date) + " " + Cab.time12(b.time) + "\n" + b.carModel + " " + b.carNo + "\nDriver: " + b.driverName + "\nSanzari Tourism app");
                startActivity(Intent.createChooser(s, "Share"));
            }
        });
        btns.add(share);
        boolean canCancel = ("requested".equals(b.status) || "confirmed".equals(b.status)) && !started;
        if (canCancel) {
            TextView x = smallBtn("✕ Cancel", 0xFFFDECEC, RED);
            x.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    ask("Booking cancel karein?", "Seats wapas khali ho jayengi.", "Haan, cancel", new Runnable() {
                        public void run() {
                            bg(new Work() { public void call() throws Exception { Cab.cancel(b); } }, new Done() {
                                public void done(String err) { if (err != null) toast(err); else { toast("Booking cancel ho gayi"); loadStatus(); } }
                            });
                        }
                    });
                }
            });
            btns.add(x);
        }
        for (int i = 0; i < btns.size(); i++) {
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.leftMargin = dp(6);
            acts.addView(btns.get(i), lp);
        }
        d.addView(acts);
        TextView mine = U.text(this, "Meri saari bookings ›", 12.5f, BRAND_GREEN, U.BOLD);
        mine.setGravity(Gravity.CENTER);
        mine.setPadding(0, dp(10), 0, dp(4));
        mine.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { startActivity(go("mine")); } });
        page.addView(mine);
        final int sy = y;
        scroll.post(new Runnable() { public void run() { scroll.scrollTo(0, sy); } });
    }

    static String maskPlate(String p) { return p.length() < 6 ? p : p.substring(0, 5).trim() + " •• " + p.substring(p.length() - 4); }

    View etaRow(String title, String sub, Cab.Booking b) {
        LinearLayout eta = U.row(this);
        eta.setGravity(Gravity.CENTER_VERTICAL);
        eta.setPadding(0, dp(10), 0, 0);
        LinearLayout ea = U.col(this);
        ea.addView(U.text(this, title, 14, U.INK, U.BOLD));
        if (sub != null) ea.addView(U.text(this, sub, 11.5f, U.MUTED, U.MEDIUM));
        eta.addView(ea, new LinearLayout.LayoutParams(0, -2, 1));
        if (("confirmed".equals(b.status)) && b.otp.length() > 0) {
            LinearLayout otp = U.col(this);
            otp.setGravity(Gravity.CENTER);
            otp.setBackground(U.roundStroke(GREEN_SOFT, dp(12), dp(1), 0xFFBFDCC9));
            otp.setPadding(dp(12), dp(5), dp(12), dp(5));
            otp.addView(U.text(this, "Boarding OTP", 9.5f, BRAND_GREEN, U.BOLD));
            StringBuilder s = new StringBuilder();
            for (char ch : b.otp.toCharArray()) s.append(ch).append(' ');
            otp.addView(U.text(this, s.toString().trim(), 17, BRAND_GREEN, U.BOLD));
            eta.addView(otp);
        }
        return eta;
    }

    // =============== 5. my bookings ===============

    void mine() {
        clear();
        header(null, "Meri cab bookings", "Request, confirmed aur purani", 16);
        final LinearLayout box = U.col(this);
        box.setPadding(0, dp(12), 0, 0);
        page.addView(box);
        if (Cab.myPhone(this).length() == 0 && Cab.myBookingIds(this).isEmpty()) {
            form = U.col(this);
            form.setBackground(U.round(Color.WHITE, dp(18)));
            U.soft(form);
            form.setPadding(dp(14), dp(8), dp(14), dp(14));
            final EditText ph = input(form, "Booking wala mobile number", "10 digit", "", InputType.TYPE_CLASS_PHONE);
            TextView go = U.button(this, "Bookings dekho", SAFFRON, Color.WHITE, R.drawable.ic_check);
            go.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    String p = Fire.phone10(ph.getText().toString());
                    if (p.length() != 10) { ph.setError("10 digit"); return; }
                    Cab.saveMe(CabScreen.this, Cab.myName(CabScreen.this), p);
                    mine();
                }
            });
            form.addView(go, U.lpm(this, -1, -2, 0, 12, 0, 0));
            box.addView(form, U.lpm(this, -1, -2, 14, 0, 14, 0));
            return;
        }
        box.addView(loading("Bookings aa rahi hain…"));
        final List<Cab.Booking>[] got = new List[]{null};
        bg(new Work() { public void call() throws Exception { got[0] = Cab.myBookings(CabScreen.this); } }, new Done() {
            public void done(String err) {
                box.removeAllViews();
                if (err != null) { box.addView(empty("📶", "Load nahi hui", err), U.lpm(CabScreen.this, -1, -2, 14, 0, 14, 0)); return; }
                if (got[0].isEmpty()) { box.addView(empty("🎫", "Abhi koi booking nahi", "Cab dhundo aur seat book karo"), U.lpm(CabScreen.this, -1, -2, 14, 0, 14, 0)); return; }
                for (final Cab.Booking b : got[0]) {
                    LinearLayout r = U.row(CabScreen.this);
                    r.setGravity(Gravity.CENTER_VERTICAL);
                    r.setBackground(U.ripple(U.round(Color.WHITE, dp(16)), 0x11035E43));
                    U.soft(r);
                    r.setPadding(dp(14), dp(12), dp(14), dp(12));
                    LinearLayout tx = U.col(CabScreen.this);
                    tx.addView(U.text(CabScreen.this, b.from + " → " + b.to, 14.5f, U.INK, U.BOLD));
                    tx.addView(U.text(CabScreen.this, Cab.dateLabel(b.date) + " · " + Cab.time12(b.time) + " · " + (b.full ? L.t(CabScreen.this, "Poori cab") : b.seats.size() + " " + L.t(CabScreen.this, "seats")) + " · " + Cab.rs(b.amount), 11.5f, U.MUTED, U.MEDIUM));
                    r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
                    r.addView(statusTag(b.status));
                    r.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) { startActivity(screenIntent(CabScreen.class).putExtra("mode", "status").putExtra("booking", b.id)); }
                    });
                    box.addView(r, U.lpm(CabScreen.this, -1, -2, 14, 0, 14, 8));
                }
            }
        });
    }

    TextView statusTag(String s) {
        if ("confirmed".equals(s)) return tag("✓ Confirmed", GREEN_SOFT, BRAND_GREEN);
        if ("boarded".equals(s)) return tag("Safar me", GREEN_SOFT, BRAND_GREEN);
        if ("done".equals(s)) return tag("Poora", FIELD, U.MUTED);
        if ("rejected".equals(s)) return tag("Mana", 0xFFFDECEC, RED);
        if ("cancelled".equals(s)) return tag("Cancel", FIELD, U.MUTED);
        return tag("Request", 0xFFFFF1E2, 0xFFB45309);
    }

    @Override
    public void onResume() {
        if ("status".equals(mode) && bk != null) loadStatus();
    }

    @Override public void onPause() { ui.removeCallbacks(poll); }
}
