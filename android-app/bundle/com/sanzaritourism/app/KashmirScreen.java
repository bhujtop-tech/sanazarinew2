package com.sanzaritourism.app;

import android.graphics.Color;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.GridLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.List;

/** Native page for the Kashmir Group Tour 2026 from Bhuj. */
public class KashmirScreen extends DetailBase {

    @Override
    void build() {
        Ga.screen(this, "Kashmir Group Tour");
        hero("asset:hero/kashmir-winter.jpg", "Kashmir Group Tour 2026", "Bhuj se Kashmir", "9 din · 15 jagah · Train, snow aur private car");

        body.addView(itineraryCard(this), U.lpm(this, -1, -2, 16, 16, 16, 0));

        // price plans
        body.addView(U.section(this, "Price", "Per person. Sirf train ka class alag hai, baaki sab same."));
        LinearLayout plans = U.row(this);
        plans.setPadding(dp(10), 0, dp(10), 0);
        for (int i = 0; i < Data.PLANS.length; i++) {
            String[] p = Data.PLANS[i];
            LinearLayout c = U.card(this);
            if (i == 0) c.setBackground(U.roundStroke(Color.WHITE, dp(20), dp(2), U.GREEN));
            c.addView(U.text(this, p[0], 13, U.MUTED, U.BOLD));
            c.addView(U.text(this, p[1], 26, i == 0 ? U.GREEN : U.INK, U.BOLD));
            TextView d = U.small(this, p[2]);
            d.setPadding(0, dp(4), 0, 0);
            c.addView(d);
            FrameLayout w = new FrameLayout(this);
            w.setPadding(dp(6), dp(4), dp(6), dp(12));
            w.addView(c, new FrameLayout.LayoutParams(-1, -1));
            plans.addView(w, new LinearLayout.LayoutParams(0, -1, 1));
        }
        body.addView(plans);
        TextView couple = U.small(this, Data.COUPLE_NOTE);
        couple.setPadding(dp(20), dp(6), dp(20), 0);
        body.addView(couple);

        // facts grid
        body.addView(U.section(this, "Kya milega", null));
        GridLayout g = new GridLayout(this);
        g.setColumnCount(2);
        g.setPadding(dp(10), 0, dp(10), 0);
        int[] icons = {R.drawable.ic_moon, R.drawable.ic_food, R.drawable.ic_car, R.drawable.ic_hotel};
        String[][] facts = {{"5 raat", "2 star hotels"}, {"Breakfast + dinner", "Roz"}, {"Private car", "6 din Kashmir me"}, {"4 bed room", "Deluxe"}};
        for (int i = 0; i < 4; i++) {
            LinearLayout c = U.card(this);
            c.addView(U.icon(this, icons[i], U.GOLD, 26));
            TextView t = U.text(this, facts[i][0], 15, U.INK, U.BOLD);
            t.setPadding(0, dp(8), 0, 0);
            c.addView(t);
            c.addView(U.small(this, facts[i][1]));
            GridLayout.LayoutParams p = new GridLayout.LayoutParams(GridLayout.spec(i / 2), GridLayout.spec(i % 2, 1f));
            p.width = 0;
            p.setMargins(dp(6), dp(6), dp(6), dp(6));
            g.addView(c, p);
        }
        body.addView(g);

        // departure date + day by day (real dates for the picked group)
        java.util.List<String[]> days = new java.util.ArrayList<String[]>();
        for (int i = 0; i < Data.TIMELINE.length; i++) {
            String[] t = Data.TIMELINE[i];
            String det = i < Data.DAYS.length ? Data.DAYS[i][1] : t[1].replace("|", " · ");
            String night = i < Data.DAYS.length ? Data.DAYS[i][3] : "";
            days.add(new String[]{t[0], det, t[5], night});
        }
        final Plan plan = new Plan(this, "Kashmir Group Tour", days, Data.upcoming(), true, false);
        final LinearLayout planBox = U.col(this);
        planBox.addView(plan.build());
        body.addView(planBox);
        Plus.loadSeats(this, new Runnable() { public void run() { plan.refresh(); } });

        // route
        body.addView(U.section(this, "Route", "Bhuj se nikal ke wapas Bhuj tak"));
        for (int i = 0; i < Data.ROUTE.length; i++) body.addView(routeRow(i));

        // stays
        body.addView(U.section(this, "Kahan rukenge", "5 raat, breakfast aur dinner ke saath"));
        GridLayout sg = new GridLayout(this);
        sg.setColumnCount(2);
        sg.setPadding(dp(10), 0, dp(10), 0);
        for (int i = 0; i < Data.STAYS.length; i++) {
            String[] s = Data.STAYS[i];
            LinearLayout c = U.col(this);
            c.setBackground(U.round(Color.WHITE, dp(18)));
            U.soft(c);
            U.clip(c, dp(18));
            ImageView iv = new ImageView(this);
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            iv.setBackgroundColor(0xFFE5E7EB);
            Img.load(iv, Data.ROUTE[Integer.parseInt(s[3])][2], 500);
            c.addView(iv, new LinearLayout.LayoutParams(-1, dp(110)));
            LinearLayout t = U.col(this);
            t.setPadding(dp(12), dp(10), dp(12), dp(12));
            t.addView(U.text(this, s[0], 12, U.GREEN, U.BOLD));
            t.addView(U.h3(this, s[1]));
            t.addView(U.small(this, s[2]));
            c.addView(t);
            GridLayout.LayoutParams p = new GridLayout.LayoutParams(GridLayout.spec(i / 2), GridLayout.spec(i % 2, 1f));
            p.width = 0;
            p.setMargins(dp(6), dp(6), dp(6), dp(6));
            sg.addView(c, p);
        }
        body.addView(sg);

        // included / not included
        body.addView(U.section(this, "Price me shamil", null));
        body.addView(listCard(Data.INCLUDED, true), U.lpm(this, -1, -2, 16, 0, 16, 0));
        body.addView(U.section(this, "Shamil nahi (wahan pe dena hota hai)", null));
        body.addView(listCard(Data.NOT_INCLUDED, false), U.lpm(this, -1, -2, 16, 0, 16, 0));

        // packing
        body.addView(U.section(this, "Kya pack kare", "Kashmir ki thand ke liye"));
        GridLayout pg = new GridLayout(this);
        pg.setColumnCount(3);
        pg.setPadding(dp(12), 0, dp(12), 0);
        for (int i = 0; i < Data.PACKING.length; i++) {
            LinearLayout c = U.col(this);
            c.setGravity(Gravity.CENTER_HORIZONTAL);
            c.setBackground(U.round(Color.WHITE, dp(16)));
            c.setPadding(dp(6), dp(8), dp(6), dp(10));
            ImageView iv = new ImageView(this);
            iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
            Img.load(iv, "asset:packing/" + Data.PACKING[i][0] + ".jpg", 300);
            c.addView(iv, new LinearLayout.LayoutParams(-1, dp(72)));
            TextView t = U.text(this, Data.PACKING[i][1], 12, U.INK, U.MEDIUM);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, dp(6), 0, 0);
            c.addView(t);
            GridLayout.LayoutParams p = new GridLayout.LayoutParams(GridLayout.spec(i / 3, GridLayout.FILL), GridLayout.spec(i % 3, 1f));
            p.width = 0;
            p.setMargins(dp(4), dp(4), dp(4), dp(4));
            pg.addView(c, p);
        }
        body.addView(pg);

        // FAQ
        body.addView(U.section(this, "Sawal jawab", null));
        for (int i = 0; i < Data.FAQ.length; i++) body.addView(expandable(Data.FAQ[i][0], Data.FAQ[i][1], i == 0));

        actions("Call", new View.OnClickListener() {
            public void onClick(View v) { U.call(KashmirScreen.this, U.PHONE_OFFICE); }
        }, "Seat book karo", new View.OnClickListener() {
            public void onClick(View v) {
                U.whatsapp(KashmirScreen.this, U.WA_OFFICE, plan.picked != null ? "Hi Sanzari Tourism, mane Kashmir Group Tour " + Data.pretty(plan.picked) + " (Bhuj thi) ma seat book karvi che." : Data.BOOK_MESSAGE);
            }
        });
    }

    View dayRow(int i) {
        String[] d = Data.DAYS[i];
        LinearLayout c = U.row(this);
        c.setBackground(U.round(Color.WHITE, dp(18)));
        U.soft(c);
        c.setPadding(dp(10), dp(10), dp(14), dp(10));
        LinearLayout badge = U.col(this);
        badge.setGravity(Gravity.CENTER);
        badge.setBackground(U.round(U.GREEN, dp(14)));
        TextView dl = U.text(this, L.f("Din %d", i + 1), 11, Color.WHITE, U.BOLD);
        dl.setGravity(Gravity.CENTER);
        badge.addView(dl);
        c.addView(badge, new LinearLayout.LayoutParams(dp(56), dp(48)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(14), 0, 0, 0);
        t.addView(U.h3(this, d[0]));
        t.addView(U.small(this, d[1]));
        if (d[3].length() > 0) t.addView(U.chip(this, "🌙 " + L.t(d[3]), U.GOLD_LIGHT, 0xFF92400E), U.lpm(this, -2, -2, 0, 6, 0, 0));
        c.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 0, 16, 10));
        return c;
    }

    View routeRow(int i) {
        String[] r = Data.ROUTE[i];
        LinearLayout c = U.row(this);
        c.setBackground(U.round(Color.WHITE, dp(18)));
        U.soft(c);
        c.setPadding(dp(8), dp(8), dp(14), dp(8));
        FrameLayout imgWrap = new FrameLayout(this);
        ImageView iv = new ImageView(this);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        iv.setBackground(U.round(0xFFE5E7EB, dp(14)));
        U.clip(iv, dp(14));
        Img.load(iv, r[2], 400);
        imgWrap.addView(iv, new FrameLayout.LayoutParams(-1, -1));
        TextView n = U.chip(this, String.valueOf(i + 1), 0xF2FFFFFF, U.INK);
        n.setTypeface(U.BOLD);
        FrameLayout.LayoutParams np = new FrameLayout.LayoutParams(-2, -2);
        np.setMargins(dp(5), dp(5), 0, 0);
        imgWrap.addView(n, np);
        c.addView(imgWrap, new LinearLayout.LayoutParams(dp(92), dp(80)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(14), 0, 0, 0);
        t.addView(U.h3(this, r[0]));
        t.addView(U.small(this, r[1]));
        if (r[3].length() > 0) t.addView(U.chip(this, "🌙 " + r[3], U.GOLD_LIGHT, 0xFF92400E), U.lpm(this, -2, -2, 0, 6, 0, 0));
        c.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 0, 16, 10));
        return c;
    }

    /** Group itinerary PDF: page previews, view full screen, download. */
    static View itineraryCard(final com.sanzaritourism.shell.Screen s) {
        int d10 = U.dp(s, 10);
        LinearLayout c = U.col(s);
        c.setBackground(U.round(Color.WHITE, U.dp(s, 20)));
        U.soft(c);
        c.setPadding(U.dp(s, 14), U.dp(s, 14), U.dp(s, 14), U.dp(s, 14));
        LinearLayout head = U.row(s);
        head.setGravity(Gravity.CENTER_VERTICAL);
        TextView pdf = U.text(s, "PDF", 11, Color.WHITE, U.BOLD);
        pdf.setGravity(Gravity.CENTER);
        pdf.setBackground(U.round(0xFFDC2626, U.dp(s, 10)));
        head.addView(pdf, new LinearLayout.LayoutParams(U.dp(s, 40), U.dp(s, 40)));
        LinearLayout tx = U.col(s);
        tx.setPadding(d10, 0, 0, 0);
        tx.addView(U.text(s, "Group tour itinerary", 15.5f, U.INK, U.BOLD));
        tx.addView(U.small(s, "Kashmir Winter Tour 2026 · 4 pages"));
        head.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(head);
        LinearLayout pages = U.row(s);
        for (int i = 0; i < Plus.ITINERARY_PAGES.length; i++) {
            ImageView iv = new ImageView(s);
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            iv.setBackground(U.roundStroke(0xFFF3F4F1, U.dp(s, 10), U.dp(s, 1), 0xFFE5E7EB));
            U.clip(iv, U.dp(s, 10));
            Img.load(iv, Plus.ITINERARY_PAGES[i], 300);
            final int page = i;
            iv.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { s.startActivity(s.screenIntent(ItineraryScreen.class).putExtra("page", page)); }
            });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, U.dp(s, 104), 1);
            if (i > 0) lp.leftMargin = U.dp(s, 6);
            pages.addView(iv, lp);
        }
        c.addView(pages, U.lpm(s, -1, -2, 0, 12, 0, 12));
        LinearLayout btns = U.row(s);
        TextView view = U.outlineButton(s, "Dekho", U.GREEN, R.drawable.ic_explore);
        view.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { s.startActivity(s.screenIntent(ItineraryScreen.class)); }
        });
        btns.addView(view, new LinearLayout.LayoutParams(0, -2, 1));
        btns.addView(new View(s), new LinearLayout.LayoutParams(d10, 1));
        TextView dl = U.button(s, "Download", MainScreen.SAFFRON, Color.WHITE, R.drawable.ic_ticket);
        dl.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { Plus.download(s.getActivity(), Plus.ITINERARY_PDF, "Sanzari-Kashmir-Itinerary-2026.pdf", "Kashmir itinerary 2026"); }
        });
        btns.addView(dl, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(btns);
        return c;
    }
}
