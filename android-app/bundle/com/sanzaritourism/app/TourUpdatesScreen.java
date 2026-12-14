package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.List;

/** Every My Trip update: the office's group updates and the automatic reminders, newest first. */
public class TourUpdatesScreen extends Screen {
    LinearLayout list, chips;
    long seenBefore;
    int filter = 0;
    static final String[] FILTERS = {"All", "Office", "Tickets", "Reminders"};
    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));
        LinearLayout root = U.col(this);
        root.setBackgroundColor(U.BG);
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(16), dp(14), dp(16), dp(10));
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(Color.WHITE, dp(22)), 0x22000000));
        U.soft(back);
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, U.INK, 22), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        top.addView(back, new LinearLayout.LayoutParams(dp(44), dp(44)));
        TextView tt = U.text(this, L.t("Tour updates"), 21, U.INK, U.BOLD);
        tt.setPadding(dp(14), 0, 0, 0);
        top.addView(tt, new LinearLayout.LayoutParams(0, -2, 1));
        TextView read = U.text(this, L.t("Mark all read") + " ✓", 13, 0xFF6B7280, U.MEDIUM);
        read.setPadding(dp(8), dp(8), dp(4), dp(8));
        read.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { seenBefore = System.currentTimeMillis(); Notifier.markRead(TourUpdatesScreen.this); render(); }
        });
        top.addView(read);
        root.addView(top);
        android.widget.HorizontalScrollView hs = new android.widget.HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        chips = U.row(this);
        chips.setPadding(dp(16), dp(2), dp(16), dp(10));
        hs.addView(chips);
        root.addView(hs);
        ScrollView sv = new ScrollView(this);
        list = U.col(this);
        list.setPadding(dp(16), dp(6), dp(16), dp(30));
        sv.addView(list);
        root.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(root);
        seenBefore = Notifier.sp(this).getLong("feed_seen", 0);
        render();
        Notifier.markRead(this);
        Notifier.refresh(this, new Runnable() { public void run() { if (!isFinishing()) { render(); Notifier.markRead(TourUpdatesScreen.this); } } });
    }

    boolean match(Notifier.Item i) {
        boolean ticket = "ticket".equals(i.type);
        if (filter == 1) return i.office;
        if (filter == 2) return !i.office && ticket;
        if (filter == 3) return !i.office && !ticket;
        return true;
    }

    void renderChips() {
        chips.removeAllViews();
        for (int k = 0; k < FILTERS.length; k++) {
            final int fk = k;
            boolean on = k == filter;
            TextView ch = U.text(this, L.t(FILTERS[k]), 13.5f, on ? Color.WHITE : U.INK, U.BOLD);
            ch.setGravity(Gravity.CENTER);
            ch.setBackground(U.round(on ? MainScreen.BRAND_GREEN : Color.WHITE, dp(18)));
            ch.setPadding(dp(15), dp(7), dp(15), dp(7));
            ch.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { filter = fk; render(); } });
            chips.addView(ch, U.lpm(this, -2, -2, 0, 0, 8, 0));
        }
    }

    void render() {
        renderChips();
        list.removeAllViews();
        View hint = TripUpdates.setupHint(this);
        if (hint != null) list.addView(hint, U.lpm(this, -1, -2, 0, 0, 0, 10));
        List<Notifier.Item> feed = Notifier.feed(this);
        Notifier.Item pin = Notifier.pinned(this);
        LinearLayout card = U.col(this);
        card.setBackground(U.round(Color.WHITE, dp(18)));
        int n = 0;
        if (pin != null && match(pin)) {
            View r = TripUpdates.row(this, pin, pin.time > seenBefore, true);
            android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable();
            g.setColor(0xFFFFF6EC);
            float rr = dp(18);
            g.setCornerRadii(new float[]{rr, rr, rr, rr, 0, 0, 0, 0});
            r.setBackground(g);
            card.addView(r);
            n++;
        }
        for (Notifier.Item i : feed) {
            if (pin != null && i.key.equals(pin.key)) continue;
            if (!match(i)) continue;
            if (n > 0) {
                View d = new View(this);
                d.setBackgroundColor(0xFFF0F0EE);
                card.addView(d, new LinearLayout.LayoutParams(-1, Math.max(1, dp(1))));
            }
            card.addView(TripUpdates.row(this, i, i.time > seenBefore, false));
            n++;
        }
        if (n == 0) {
            TextView e = U.body(this, L.t("Office updates, tickets and reminders for your tour will show here."));
            e.setGravity(Gravity.CENTER);
            e.setPadding(dp(10), dp(50), dp(10), 0);
            list.addView(e);
            return;
        }
        list.addView(card);
    }
}
