package com.sanzaritourism.app;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Paint;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.List;

/** My Trip "Tour updates": the office's pinned update on top, then the latest automatic ones. */
public final class TripUpdates {
    private TripUpdates() {}

    static final int SAFFRON = MainScreen.SAFFRON, GREEN = MainScreen.BRAND_GREEN;

    static int dp(Context c, float v) { return U.dp(c, v); }

    /** The whole section (header + list). seeAll opens the full list. */
    public static LinearLayout section(final Context c, final View.OnClickListener seeAll) {
        final LinearLayout box = U.col(c);
        fill(c, box, seeAll);
        Notifier.refresh(c, new Runnable() { public void run() { fill(c, box, seeAll); } });
        return box;
    }

    static void fill(final Context c, LinearLayout box, View.OnClickListener seeAll) {
        box.removeAllViews();
        List<Notifier.Item> feed = Notifier.feed(c);
        long seen = Notifier.sp(c).getLong("feed_seen", 0);
        int unread = Notifier.unread(c);

        LinearLayout h = U.row(c);
        h.setGravity(Gravity.CENTER_VERTICAL);
        h.setPadding(dp(c, 6), dp(c, 20), dp(c, 4), dp(c, 10));
        h.addView(U.text(c, L.t("Tour updates"), 19, U.INK, U.BOLD));
        if (unread > 0) {
            TextView n = U.text(c, L.f("%d NEW", unread), 10.5f, Color.WHITE, U.BOLD);
            n.setBackground(U.round(SAFFRON, dp(c, 10)));
            n.setPadding(dp(c, 8), dp(c, 2), dp(c, 8), dp(c, 2));
            h.addView(n, U.lpm(c, -2, -2, 8, 0, 0, 0));
        }
        h.addView(new View(c), new LinearLayout.LayoutParams(0, 1, 1));
        if (!feed.isEmpty()) {
            TextView all = U.text(c, L.t("See all") + " ›", 13.5f, GREEN, U.BOLD);
            all.setPadding(dp(c, 8), dp(c, 4), 0, dp(c, 4));
            all.setOnClickListener(seeAll);
            h.addView(all);
        }
        box.addView(h);

        View hint = setupHint(c);
        if (hint != null) box.addView(hint, U.lpm(c, -1, -2, 0, 0, 0, 10));

        if (feed.isEmpty()) {
            LinearLayout e = U.row(c);
            e.setGravity(Gravity.CENTER_VERTICAL);
            e.setBackground(U.round(Color.WHITE, dp(c, 16)));
            e.setPadding(dp(c, 14), dp(c, 14), dp(c, 14), dp(c, 14));
            e.addView(bubble(c, "general", false), new LinearLayout.LayoutParams(dp(c, 40), dp(c, 40)));
            TextView t = U.text(c, L.t("Office updates, tickets and reminders for your tour will show here."), 13.5f, 0xFF4B5563, U.REGULAR);
            t.setPadding(dp(c, 12), 0, 0, 0);
            e.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
            box.addView(e);
            return;
        }
        Notifier.Item pin = Notifier.pinned(c);
        if (pin != null) {
            View pv = pinBox(c, pin);
            pv.setOnClickListener(seeAll);
            box.addView(pv, U.lpm(c, -1, -2, 0, 0, 0, 12));
        }
        LinearLayout card = U.col(c);
        card.setBackground(U.round(Color.WHITE, dp(c, 18)));
        int shown = 0;
        for (Notifier.Item i : feed) {
            if (i == pin || (pin != null && i.key.equals(pin.key))) continue;
            if (shown == 3) break;
            if (shown > 0) card.addView(U.divider(c));
            card.addView(row(c, i, i.time > seen));
            shown++;
        }
        if (shown > 0) {
            card.setOnClickListener(seeAll);
            box.addView(card);
        }
    }

    /** "Turn on notifications" / "update the app" line when phone notifications cannot reach this phone. */
    static View setupHint(final Context c) {
        String msg = null;
        View.OnClickListener l = null;
        if (!Notifier.hasJob()) {
            msg = U.play() ? L.t("Update the app from Play Store to get these on your phone.") : L.t("Update the app to get these as phone notifications.");
            l = new View.OnClickListener() {
                public void onClick(View v) {
                    U.open(c, U.play() ? "https://play.google.com/store/apps/details?id=com.sanzaritourism.app" : U.SITE + "/downloads/sanzari-tourism.apk");
                }
            };
        } else if (!Notifier.permitted(c)) {
            msg = L.t("Notifications are off. Tap to turn on.");
            l = new View.OnClickListener() {
                public void onClick(View v) {
                    try {
                        Intent i = new Intent("android.settings.APP_NOTIFICATION_SETTINGS");
                        i.putExtra("android.provider.extra.APP_PACKAGE", c.getPackageName());
                        i.putExtra("app_package", c.getPackageName());
                        i.putExtra("app_uid", c.getApplicationInfo().uid);
                        c.startActivity(i);
                    } catch (Throwable t) {
                        c.startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.parse("package:" + c.getPackageName())));
                    }
                }
            };
        }
        if (msg == null) return null;
        TextView t = U.text(c, "🔔  " + msg, 12.5f, 0xFF9A4A04, U.BOLD);
        t.setBackground(U.ripple(U.round(0xFFFFF4E8, dp(c, 12)), 0x22EF7B10));
        t.setPadding(dp(c, 12), dp(c, 9), dp(c, 12), dp(c, 9));
        t.setOnClickListener(l);
        return t;
    }

    static String typeLabel(String type) {
        if ("time".equals(type)) return L.t("Time change");
        if ("transport".equals(type)) return L.t("Bus / Train");
        if ("hotel".equals(type)) return L.t("Hotel");
        if ("weather".equals(type)) return L.t("Weather");
        if ("payment".equals(type)) return L.t("Payment");
        return L.t("Update");
    }

    static int[] tint(String type) {
        if ("ticket".equals(type) || "saved".equals(type)) return new int[]{GREEN, 0xFFE7F4EC};
        if ("weather".equals(type)) return new int[]{0xFF2563EB, 0xFFE8F1FB};
        if ("review".equals(type)) return new int[]{0xFFDB2777, 0xFFFCE7F3};
        if ("hotel".equals(type) || "dayplan".equals(type)) return new int[]{0xFF0E7490, 0xFFE0F2FE};
        return new int[]{SAFFRON, 0xFFFFF4E8};
    }

    static View bubble(Context c, String type, boolean strong) {
        int[] t = tint(type);
        FrameLayout f = new FrameLayout(c);
        f.setBackground(U.round(strong ? SAFFRON : t[1], dp(c, 12)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(c, 20), dp(c, 20));
        ip.gravity = Gravity.CENTER;
        f.addView(U.icon(c, Notifier.icon(type), strong ? Color.WHITE : t[0], 20), ip);
        return f;
    }

    /** Orange box for the office's pinned update, with old → new time when given. */
    public static View pinBox(Context c, Notifier.Item i) {
        LinearLayout b = U.col(c);
        b.setBackground(U.roundStroke(0xFFFFF8F0, dp(c, 18), dp(c, 1.5f), 0xFFF6C08A));
        b.setPadding(dp(c, 14), dp(c, 14), dp(c, 14), dp(c, 14));
        LinearLayout top = U.row(c);
        top.addView(bubble(c, i.type, true), new LinearLayout.LayoutParams(dp(c, 40), dp(c, 40)));
        LinearLayout tx = U.col(c);
        tx.setPadding(dp(c, 12), 0, 0, 0);
        LinearLayout lr = U.row(c);
        TextView lab = U.text(c, (typeLabel(i.type) + " · " + L.t("Office")).toUpperCase(java.util.Locale.US), 10.5f, 0xFFC2620A, U.BOLD);
        lab.setLetterSpacing(0.1f);
        lr.addView(lab, new LinearLayout.LayoutParams(0, -2, 1));
        lr.addView(U.text(c, Plus.ago(i.time), 11, 0xFF9CA3AF, U.MEDIUM));
        tx.addView(lr);
        TextView t = U.text(c, i.title, 15.5f, U.INK, U.BOLD);
        t.setPadding(0, dp(c, 3), 0, 0);
        tx.addView(t);
        if (i.text.length() > 0) {
            TextView s = U.text(c, i.text, 13.5f, 0xFF4B5563, U.REGULAR);
            s.setPadding(0, dp(c, 3), 0, 0);
            s.setTextIsSelectable(true);
            tx.addView(s);
        }
        top.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        b.addView(top);
        if (i.newTime.length() > 0 || i.place.length() > 0) {
            LinearLayout tr = U.row(c);
            tr.setGravity(Gravity.CENTER_VERTICAL);
            tr.setBackground(U.round(Color.WHITE, dp(c, 12)));
            tr.setPadding(dp(c, 12), dp(c, 9), dp(c, 12), dp(c, 9));
            if (i.oldTime.length() > 0) {
                TextView o = U.text(c, i.oldTime, 13.5f, 0xFF9CA3AF, U.MEDIUM);
                o.setPaintFlags(o.getPaintFlags() | Paint.STRIKE_THRU_TEXT_FLAG);
                tr.addView(o);
                tr.addView(U.text(c, "  →  ", 14, SAFFRON, U.BOLD));
            }
            if (i.newTime.length() > 0) tr.addView(U.text(c, i.newTime, 18, GREEN, U.BOLD));
            tr.addView(new View(c), new LinearLayout.LayoutParams(0, 1, 1));
            if (i.place.length() > 0) {
                TextView p = U.text(c, i.place, 12.5f, GREEN, U.BOLD);
                p.setMaxLines(2);
                p.setGravity(Gravity.END);
                tr.addView(p, new LinearLayout.LayoutParams(-2, -2));
            }
            b.addView(tr, U.lpm(c, -1, -2, 0, 12, 0, 0));
        }
        return b;
    }

    /** One plain row: icon, title (+ new dot), text, time. */
    public static View row(Context c, Notifier.Item i, boolean isNew) {
        LinearLayout r = U.row(c);
        r.setPadding(dp(c, 14), dp(c, 13), dp(c, 14), dp(c, 13));
        r.addView(bubble(c, i.type, false), new LinearLayout.LayoutParams(dp(c, 40), dp(c, 40)));
        LinearLayout tx = U.col(c);
        tx.setPadding(dp(c, 12), 0, 0, 0);
        LinearLayout tr = U.row(c);
        tr.setGravity(Gravity.CENTER_VERTICAL);
        TextView t = U.text(c, i.title, 14.5f, U.INK, U.BOLD);
        tr.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        if (isNew) {
            View dot = new View(c);
            dot.setBackground(U.round(SAFFRON, dp(c, 4)));
            tr.addView(dot, U.lpm(c, dp(c, 8), dp(c, 8), 6, 0, 0, 0));
        }
        tx.addView(tr);
        String body = i.text;
        if (i.office && i.newTime.length() > 0)
            body = (i.oldTime.length() > 0 ? i.oldTime + " → " : "") + i.newTime + (i.place.length() > 0 ? " · " + i.place : "") + (body.length() > 0 ? "\n" + body : "");
        if (body.length() > 0) {
            TextView s = U.text(c, body, 13, 0xFF4B5563, U.REGULAR);
            s.setPadding(0, dp(c, 2), 0, 0);
            tx.addView(s);
        }
        TextView w = U.text(c, (i.office ? L.t("Office") + " · " : "") + Plus.ago(i.time), 11.5f, 0xFF9CA3AF, U.MEDIUM);
        w.setPadding(0, dp(c, 4), 0, 0);
        tx.addView(w);
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        if ("review".equals(i.type) && i.place.length() > 0) {
            final String url = i.place;
            final Context cc = c;
            r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.open(cc, url); } });
        }
        return r;
    }
}
