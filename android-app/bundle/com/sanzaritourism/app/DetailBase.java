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

/** Shared layout for detail screens: photo header, scrolling body, sticky action bar. */
public abstract class DetailBase extends Screen {
    LinearLayout body;
    LinearLayout bar;

    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        getActivity().setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));
        LinearLayout root = U.col(this);
        root.setBackgroundColor(U.BG);

        FrameLayout stack = new FrameLayout(this);
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        body = U.col(this);
        body.setPadding(0, 0, 0, dp(110)); // room for the floating action bar
        sv.setClipToPadding(false);
        sv.addView(body);
        stack.addView(sv, new FrameLayout.LayoutParams(-1, -1));

        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(0xE6FFFFFF, dp(22)), 0x33000000));
        back.setElevation(dp(3));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, U.INK, 22), ip);
        FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(dp(44), dp(44));
        bp.setMargins(dp(16), dp(16), 0, 0);
        stack.addView(back, bp);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });

        root.addView(stack, new LinearLayout.LayoutParams(-1, 0, 1));

        // floating rounded action bar over the content
        bar = U.row(this);
        bar.setBackground(U.roundStroke(Color.WHITE, dp(34), dp(1), 0x14035E43));
        bar.setElevation(dp(14));
        bar.setPadding(dp(8), dp(8), dp(8), dp(8));
        FrameLayout.LayoutParams barp = new FrameLayout.LayoutParams(-1, -2);
        barp.gravity = Gravity.BOTTOM;
        barp.setMargins(dp(16), 0, dp(16), dp(14));
        stack.addView(bar, barp);
        setContentView(root);
        build();
    }

    abstract void build();

    void hero(String image, String kicker, String title, String sub) {
        FrameLayout f = new FrameLayout(this);
        f.setBackgroundColor(U.GREEN_DARK);
        ImageView iv = new ImageView(this);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        Img.load(iv, image, 1100);
        f.addView(iv, new FrameLayout.LayoutParams(-1, -1));
        f.addView(U.scrim(this));
        LinearLayout t = U.col(this);
        t.setPadding(dp(20), 0, dp(20), dp(22));
        if (kicker != null && kicker.length() > 0) {
            TextView k = U.text(this, kicker.toUpperCase(), 12, U.GOLD, U.BOLD);
            k.setLetterSpacing(0.08f);
            t.addView(k);
        }
        TextView h = U.text(this, title, 27, Color.WHITE, U.BOLD);
        h.setPadding(0, dp(4), 0, 0);
        t.addView(h);
        if (sub != null && sub.length() > 0) {
            TextView s = U.text(this, sub, 14, 0xE6FFFFFF, U.REGULAR);
            s.setPadding(0, dp(4), 0, 0);
            t.addView(s);
        }
        U.shadow(t);
        FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(-1, -2);
        tp.gravity = Gravity.BOTTOM;
        f.addView(t, tp);
        U.clipBottom(f, dp(28));
        body.addView(f, new LinearLayout.LayoutParams(-1, dp(360)));
    }

    /** Two equal buttons in the sticky bar. */
    void actions(String callLabel, View.OnClickListener onCall, String waLabel, View.OnClickListener onWa) {
        TextView c = U.outlineButton(this, callLabel, U.GREEN, R.drawable.ic_call);
        c.setOnClickListener(onCall);
        bar.addView(c, new LinearLayout.LayoutParams(0, -2, 1));
        View g = new View(this);
        bar.addView(g, new LinearLayout.LayoutParams(dp(10), 1));
        TextView w = U.button(this, waLabel, U.WA, Color.WHITE, R.drawable.ic_chat);
        w.setOnClickListener(onWa);
        bar.addView(w, new LinearLayout.LayoutParams(0, -2, 1.4f));
    }

    LinearLayout listCard(String[] items, boolean good) {
        LinearLayout card = U.card(this);
        for (int i = 0; i < items.length; i++) {
            LinearLayout r = U.row(this);
            r.setGravity(Gravity.TOP);
            r.setPadding(0, dp(i == 0 ? 0 : 10), 0, 0);
            FrameLayout dot = new FrameLayout(this);
            dot.setBackground(U.round(good ? U.GREEN_LIGHT : 0xFFFEE2E2, dp(11)));
            FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(14), dp(14));
            ip.gravity = Gravity.CENTER;
            dot.addView(U.icon(this, good ? R.drawable.ic_check : R.drawable.ic_close, good ? U.GREEN : 0xFFDC2626, 14), ip);
            r.addView(dot, new LinearLayout.LayoutParams(dp(22), dp(22)));
            TextView t = U.body(this, items[i]);
            t.setPadding(dp(12), dp(1), 0, 0);
            r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
            card.addView(r);
        }
        return card;
    }

    /** Tap to open / close answer. */
    View expandable(String q, String a, boolean open) {
        final LinearLayout c = U.card(this);
        c.setPadding(dp(16), dp(14), dp(16), dp(14));
        LinearLayout r = U.row(this);
        TextView qt = U.text(this, q, 15, U.INK, U.BOLD);
        r.addView(qt, new LinearLayout.LayoutParams(0, -2, 1));
        final ImageView arrow = U.icon(this, R.drawable.ic_expand, U.MUTED, 22);
        r.addView(arrow);
        c.addView(r);
        final TextView at = U.body(this, a);
        at.setPadding(0, dp(8), 0, 0);
        at.setVisibility(open ? View.VISIBLE : View.GONE);
        arrow.setRotation(open ? 180 : 0);
        c.addView(at);
        c.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                boolean show = at.getVisibility() != View.VISIBLE;
                at.setVisibility(show ? View.VISIBLE : View.GONE);
                arrow.animate().rotation(show ? 180 : 0).setDuration(180).start();
            }
        });
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 0, 16, 10));
        return c;
    }
}
