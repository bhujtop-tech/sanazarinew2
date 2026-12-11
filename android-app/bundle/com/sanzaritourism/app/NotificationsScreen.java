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

/** Office notifications inbox (sent from the admin panel to every customer). */
public class NotificationsScreen extends Screen {
    LinearLayout list;
    long seenBefore;
    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        Ga.screen(this, "Notifications");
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
        tt.addView(U.text(this, "Notifications", 22, U.INK, U.BOLD));
        tt.addView(U.small(this, "Sanzari office ki taraf se naye updates"));
        top.addView(tt, new LinearLayout.LayoutParams(0, -2, 1));
        root.addView(top);
        ScrollView sv = new ScrollView(this);
        list = U.col(this);
        list.setPadding(dp(16), dp(6), dp(16), dp(30));
        sv.addView(list);
        root.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(root);
        seenBefore = Plus.prefs(this).getLong("notes_seen", 0);
        render();
        Plus.markRead(this);
        Plus.loadNotes(this, new Runnable() { public void run() { render(); Plus.markRead(NotificationsScreen.this); } });
    }

    void render() {
        list.removeAllViews();
        List<Plus.Note> notes = Plus.notes(this);
        if (notes.isEmpty()) {
            TextView e = U.body(this, "Abhi koi notification nahi hai.");
            e.setGravity(Gravity.CENTER);
            e.setPadding(0, dp(60), 0, 0);
            list.addView(e);
            return;
        }
        for (Plus.Note n : notes) {
            boolean isNew = n.time > seenBefore;
            LinearLayout c = U.row(this);
            c.setBackground(isNew ? U.roundStroke(Color.WHITE, dp(18), dp(2), MainScreen.SAFFRON) : U.round(Color.WHITE, dp(18)));
            U.soft(c);
            c.setPadding(dp(12), dp(12), dp(14), dp(12));
            FrameLayout ic = new FrameLayout(this);
            ic.setBackground(U.round(isNew ? 0xFFFDEBD8 : 0xFFE8F3EC, dp(14)));
            View bell = new View(this);
            bell.setBackground(new Plus.Bell(isNew ? MainScreen.SAFFRON : MainScreen.BRAND_GREEN));
            FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(dp(20), dp(20));
            bp.gravity = Gravity.CENTER;
            ic.addView(bell, bp);
            c.addView(ic, new LinearLayout.LayoutParams(dp(40), dp(40)));
            LinearLayout tx = U.col(this);
            tx.setPadding(dp(12), 0, 0, 0);
            LinearLayout hr = U.row(this);
            hr.setGravity(Gravity.CENTER_VERTICAL);
            TextView when = U.text(this, Plus.ago(n.time), 11, U.MUTED, U.MEDIUM);
            hr.addView(when, new LinearLayout.LayoutParams(0, -2, 1));
            if (isNew) {
                TextView nw = U.text(this, "NEW", 9.5f, Color.WHITE, U.BOLD);
                nw.setBackground(U.round(MainScreen.SAFFRON, dp(6)));
                nw.setPadding(dp(6), dp(1), dp(6), dp(1));
                hr.addView(nw);
            }
            tx.addView(hr);
            TextView t = U.text(this, n.title, 15, U.INK, U.BOLD);
            t.setPadding(0, dp(2), 0, 0);
            tx.addView(t);
            if (n.text.length() > 0) {
                TextView b = U.text(this, n.text, 13.5f, 0xFF4B5563, U.REGULAR);
                b.setPadding(0, dp(4), 0, 0);
                b.setTextIsSelectable(true);
                tx.addView(b);
            }
            c.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
            list.addView(c, U.lpm(this, -1, -2, 0, 0, 0, 10));
        }
    }
}
