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
    LinearLayout list;
    long seenBefore;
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
        LinearLayout tt = U.col(this);
        tt.setPadding(dp(14), 0, 0, 0);
        tt.addView(U.text(this, L.t("Tour updates"), 22, U.INK, U.BOLD));
        tt.addView(U.small(this, L.t("Your group, tickets and reminders")));
        top.addView(tt, new LinearLayout.LayoutParams(0, -2, 1));
        root.addView(top);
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

    void render() {
        list.removeAllViews();
        View hint = TripUpdates.setupHint(this);
        if (hint != null) list.addView(hint, U.lpm(this, -1, -2, 0, 0, 0, 10));
        List<Notifier.Item> feed = Notifier.feed(this);
        if (feed.isEmpty()) {
            TextView e = U.body(this, L.t("Office updates, tickets and reminders for your tour will show here."));
            e.setGravity(Gravity.CENTER);
            e.setPadding(dp(10), dp(60), dp(10), 0);
            list.addView(e);
            return;
        }
        Notifier.Item pin = Notifier.pinned(this);
        if (pin != null) list.addView(TripUpdates.pinBox(this, pin), U.lpm(this, -1, -2, 0, 0, 0, 12));
        for (Notifier.Item i : feed) {
            if (pin != null && i.key.equals(pin.key)) continue;
            View r = TripUpdates.row(this, i, i.time > seenBefore);
            boolean isNew = i.time > seenBefore;
            r.setBackground(isNew ? U.roundStroke(Color.WHITE, dp(18), dp(1.5f), MainScreen.SAFFRON) : U.round(Color.WHITE, dp(18)));
            list.addView(r, U.lpm(this, -1, -2, 0, 0, 0, 10));
        }
    }
}
