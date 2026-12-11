package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** Full-screen view of the group itinerary PDF pages, with download. */
public class ItineraryScreen extends Screen {
    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        Ga.screen(this, "Itinerary PDF");
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(0xFF1F2937));
        LinearLayout root = U.col(this);
        root.setBackgroundColor(0xFF1F2937);
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(12), dp(12), dp(12), dp(12));
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(0x33FFFFFF, dp(20)), 0x33FFFFFF));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, Color.WHITE, 22), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        top.addView(back, new LinearLayout.LayoutParams(dp(40), dp(40)));
        TextView t = U.text(this, "Group tour itinerary", 16, Color.WHITE, U.BOLD);
        t.setPadding(dp(12), 0, 0, 0);
        top.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        TextView dl = U.chip(this, "⬇  PDF", MainScreen.SAFFRON, Color.WHITE);
        dl.setTypeface(U.BOLD);
        dl.setPadding(dp(14), dp(8), dp(14), dp(8));
        dl.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { Plus.download(getActivity(), Plus.ITINERARY_PDF, "Sanzari-Kashmir-Itinerary-2026.pdf", "Kashmir itinerary 2026"); }
        });
        top.addView(dl);
        root.addView(top);

        final ScrollView sv = new ScrollView(this);
        final LinearLayout pages = U.col(this);
        pages.setPadding(dp(10), 0, dp(10), dp(24));
        for (int i = 0; i < Plus.ITINERARY_PAGES.length; i++) {
            ImageView iv = new ImageView(this);
            iv.setAdjustViewBounds(true);
            iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
            iv.setBackgroundColor(Color.WHITE);
            iv.setMinimumHeight(dp(480));
            Img.load(iv, Plus.ITINERARY_PAGES[i], 1400);
            pages.addView(iv, U.lpm(this, -1, -2, 0, 0, 0, 10));
        }
        sv.addView(pages);
        root.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1));
        TextView hint = U.text(this, "Zoom karne ke liye PDF download karo", 12, 0xB3FFFFFF, U.MEDIUM);
        hint.setGravity(Gravity.CENTER);
        hint.setPadding(0, dp(8), 0, dp(12));
        root.addView(hint);
        setContentView(root);
        final int page = getIntent().getIntExtra("page", 0);
        if (page > 0) sv.postDelayed(new Runnable() {
            public void run() { if (page < pages.getChildCount()) sv.scrollTo(0, pages.getChildAt(page).getTop()); }
        }, 600);
    }
}
