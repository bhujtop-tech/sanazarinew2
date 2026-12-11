package com.sanzaritourism.app;

import android.graphics.Color;
import android.view.View;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONObject;

/** Native page for a package from the website's Firestore "packages" list. */
public class PackageScreen extends DetailBase {

    @Override
    void build() {
        final Fire.Pkg p;
        try {
            p = Fire.fromJson(new JSONObject(getIntent().getStringExtra("json")));
        } catch (Exception e) {
            finish();
            return;
        }
        Ga.screen(this, "Package: " + p.name, "item_name", p.name);
        Ga.event(this, "view_item", "item_name", p.name);
        hero(p.image, p.offer, p.name, p.subtitle);

        // key facts
        LinearLayout facts = U.row(this);
        facts.setPadding(dp(10), dp(16), dp(10), 0);
        if (p.price.length() > 0) facts.addView(fact("Price", MainScreen.price(p.price), true), new LinearLayout.LayoutParams(0, -1, 1));
        if (p.duration.length() > 0) facts.addView(fact("Duration", p.duration, false), new LinearLayout.LayoutParams(0, -1, 1));
        if (p.groupSize.length() > 0) facts.addView(fact("Group", p.groupSize, false), new LinearLayout.LayoutParams(0, -1, 1));
        body.addView(facts);

        if (p.about.length() > 0) {
            body.addView(U.section(this, "Is tour ke baare me", null));
            TextView a = U.body(this, p.about);
            a.setPadding(dp(20), 0, dp(20), 0);
            a.setTextSize(15);
            body.addView(a);
        }
        if (p.specialNote.length() > 0) {
            LinearLayout n = U.card(this);
            n.setBackground(U.round(U.GOLD_LIGHT, dp(18)));
            n.setElevation(0);
            n.addView(U.text(this, "Khaas baat", 13, 0xFF92400E, U.BOLD));
            n.addView(U.body(this, p.specialNote));
            body.addView(n, U.lpm(this, -1, -2, 16, 16, 16, 0));
        }

        if (!p.gallery.isEmpty()) {
            body.addView(U.section(this, "Photos", null));
            LinearLayout row = U.row(this);
            row.setPadding(dp(20), 0, dp(10), 0);
            for (String g : p.gallery) {
                ImageView iv = new ImageView(this);
                iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
                iv.setBackground(U.round(0xFFE5E7EB, dp(16)));
                U.clip(iv, dp(16));
                Img.load(iv, g, 700);
                row.addView(iv, U.lpm(this, dp(220), dp(150), 0, 0, 10, 0));
            }
            HorizontalScrollView hs = new HorizontalScrollView(this);
            hs.setHorizontalScrollBarEnabled(false);
            hs.addView(row);
            body.addView(hs);
        }

        final Plan[] plan = new Plan[1];
        if (!p.itinerary.isEmpty()) {
            java.util.List<String[]> days = new java.util.ArrayList<String[]>();
            java.util.List<String> photos = new java.util.ArrayList<String>(p.gallery);
            if (photos.isEmpty() && p.image.length() > 0) photos.add(p.image);
            for (int i = 0; i < p.itinerary.size(); i++) {
                String[] d = p.itinerary.get(i);
                String photo = photos.isEmpty() ? "" : photos.get(i % photos.size());
                days.add(new String[]{d[1], d[2], photo, ""});
            }
            plan[0] = new Plan(this, p.name, days, Plan.upcoming(p.departures), false, true);
            body.addView(plan[0].build());
        }
        if (!p.inclusions.isEmpty()) {
            body.addView(U.section(this, "Shamil hai", null));
            body.addView(listCard(p.inclusions.toArray(new String[0]), true), U.lpm(this, -1, -2, 16, 0, 16, 0));
        }
        if (!p.exclusions.isEmpty()) {
            body.addView(U.section(this, "Shamil nahi", null));
            body.addView(listCard(p.exclusions.toArray(new String[0]), false), U.lpm(this, -1, -2, 16, 0, 16, 0));
        }

        actions("Call", new View.OnClickListener() {
            public void onClick(View v) { U.call(PackageScreen.this, U.PHONE_OFFICE); }
        }, "Enquire karo", new View.OnClickListener() {
            public void onClick(View v) {
                U.whatsapp(PackageScreen.this, U.WA_OFFICE, plan[0] != null && plan[0].picked != null ? plan[0].bookMessage()
                        : "Hi Sanzari Tourism, mane \"" + p.name + "\" package ni details joiye che.");
            }
        });
    }

    View fact(String k, String v, boolean accent) {
        LinearLayout c = U.card(this);
        c.setPadding(dp(12), dp(12), dp(12), dp(12));
        c.addView(U.text(this, k, 11.5f, U.MUTED, U.BOLD));
        TextView t = U.text(this, v, 15, accent ? U.GREEN : U.INK, U.BOLD);
        t.setPadding(0, dp(2), 0, 0);
        c.addView(t);
        android.widget.FrameLayout w = new android.widget.FrameLayout(this);
        w.setPadding(dp(6), 0, dp(6), dp(4));
        w.addView(c, new android.widget.FrameLayout.LayoutParams(-1, -1));
        return w;
    }
}
