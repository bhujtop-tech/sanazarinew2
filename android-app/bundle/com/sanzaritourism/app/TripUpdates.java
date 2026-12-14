package com.sanzaritourism.app;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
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

    /** Design A: one slim line under the quick buttons. Shows the most important update; tap opens the full list. */
    public static LinearLayout section(final Context c, final View.OnClickListener seeAll) {
        final LinearLayout box = U.col(c);
        fill(c, box, seeAll);
        Notifier.refresh(c, new Runnable() { public void run() { fill(c, box, seeAll); } });
        return box;
    }

    static void fill(final Context c, LinearLayout box, View.OnClickListener seeAll) {
        box.removeAllViews();
        List<Notifier.Item> feed = Notifier.feed(c);
        // My Trip keeps only the slim line; the "turn on notifications" hint lives in the full list
        if (feed.isEmpty()) { box.setVisibility(View.GONE); return; }
        box.setVisibility(View.VISIBLE);
        long seen = Notifier.sp(c).getLong("feed_seen", 0);
        Notifier.Item pin = Notifier.pinned(c);
        Notifier.Item top = pin != null ? pin : feed.get(0);
        boolean hot = top.time > seen || pin != null;
        int unreadOther = 0;
        for (Notifier.Item i : feed) if (i != top && !i.key.equals(top.key) && i.time > seen) unreadOther++;
        int more = feed.size() - 1;

        LinearLayout r = U.row(c);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setBackground(U.ripple(hot ? U.roundStroke(0xFFFFF6EC, dp(c, 16), dp(c, 1.5f), 0xFFF6C08A)
                : U.roundStroke(Color.WHITE, dp(c, 16), dp(c, 1), 0xFFECECEC), 0x22EF7B10));
        r.setPadding(dp(c, 12), dp(c, 10), dp(c, 10), dp(c, 10));
        r.addView(bubble(c, top.type, false, 34), new LinearLayout.LayoutParams(dp(c, 34), dp(c, 34)));

        LinearLayout tx = U.col(c);
        tx.setPadding(dp(c, 11), 0, dp(c, 8), 0);
        TextView l1 = U.text(c, "", 14.5f, U.INK, U.BOLD);
        l1.setText(headline(top));
        l1.setSingleLine(true);
        l1.setEllipsize(android.text.TextUtils.TruncateAt.END);
        tx.addView(l1);
        TextView l2 = U.text(c, "", 12.5f, 0xFF6B7280, U.REGULAR);
        l2.setText(subline(top));
        l2.setSingleLine(true);
        l2.setEllipsize(android.text.TextUtils.TruncateAt.END);
        l2.setPadding(0, dp(c, 1), 0, 0);
        tx.addView(l2);
        r.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));

        if (more > 0) {
            TextView n = U.text(c, "+" + (more > 9 ? "9" : String.valueOf(more)), 12, unreadOther > 0 ? Color.WHITE : 0xFF4B5563, U.BOLD);
            n.setGravity(Gravity.CENTER);
            n.setBackground(U.round(unreadOther > 0 ? SAFFRON : 0xFFF1F1EF, dp(c, 12)));
            n.setPadding(dp(c, 9), dp(c, 3), dp(c, 9), dp(c, 3));
            r.addView(n, new LinearLayout.LayoutParams(-2, -2));
        }
        TextView go = U.text(c, "›", 22, GREEN, U.BOLD);
        go.setPadding(dp(c, 8), 0, dp(c, 2), dp(c, 2));
        r.addView(go);
        r.setOnClickListener(seeAll);
        box.addView(r, U.lpm(c, -1, -2, 0, 12, 0, 0));
    }

    /** "5:30 → 6:15 PM" with the old time struck out and the new one green; place after a dot. */
    static CharSequence timeChange(Notifier.Item i, boolean withPlace) {
        android.text.SpannableStringBuilder b = new android.text.SpannableStringBuilder();
        if (i.oldTime.length() > 0) {
            int s = b.length();
            String old = i.oldTime;
            if (!withPlace) {   // "5:30 → 6:15 PM" when both share AM/PM
                String o = old.trim().toUpperCase(java.util.Locale.US), n = i.newTime.trim().toUpperCase(java.util.Locale.US);
                for (String ap : new String[]{" AM", " PM"})
                    if (o.endsWith(ap) && n.endsWith(ap)) old = old.trim().substring(0, old.trim().length() - 3);
            }
            b.append(old);
            b.setSpan(new android.text.style.StrikethroughSpan(), s, b.length(), 0);
            b.setSpan(new android.text.style.ForegroundColorSpan(0xFF9CA3AF), s, b.length(), 0);
            b.append(" → ");
        }
        int s = b.length();
        b.append(i.newTime);
        b.setSpan(new android.text.style.ForegroundColorSpan(GREEN), s, b.length(), 0);
        b.setSpan(new android.text.style.StyleSpan(android.graphics.Typeface.BOLD), s, b.length(), 0);
        if (withPlace && i.place.length() > 0) b.append(" · ").append(i.place);
        return b;
    }

    /** Line 1 of the slim strip. */
    static CharSequence headline(Notifier.Item i) {
        if (i.office && i.newTime.length() > 0) {
            android.text.SpannableStringBuilder b = new android.text.SpannableStringBuilder();
            b.append(typeLabel(i.type)).append(": ");
            b.append(timeChange(i, false));
            return b;
        }
        return i.title;
    }

    /** Line 2 of the slim strip: who + where + when, or the text of an automatic reminder. */
    static String subline(Notifier.Item i) {
        if (i.office) {
            StringBuilder b = new StringBuilder(L.t("Office"));
            if (i.place.length() > 0) b.append(" · ").append(i.place);
            else if (i.text.length() > 0) b.append(" · ").append(i.text.replace('\n', ' '));
            return b.append(" · ").append(Plus.ago(i.time)).toString();
        }
        String t = i.text.replace('\n', ' ');
        return t.length() > 0 ? t : Plus.ago(i.time);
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
        TextView t = U.text(c, "🔔  " + msg, 12, 0xFF9A4A04, U.MEDIUM);
        t.setBackground(U.ripple(U.round(0xFFFFF4E8, dp(c, 12)), 0x22EF7B10));
        t.setPadding(dp(c, 12), dp(c, 7), dp(c, 12), dp(c, 7));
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

    static View bubble(Context c, String type, boolean strong, int sizeDp) {
        int[] t = tint(type);
        FrameLayout f = new FrameLayout(c);
        f.setBackground(U.round(strong ? SAFFRON : t[1], dp(c, sizeDp * 0.32f)));
        int is = Math.round(sizeDp * 0.52f);
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(c, is), dp(c, is));
        ip.gravity = Gravity.CENTER;
        f.addView(U.icon(c, Notifier.icon(type), strong ? Color.WHITE : t[0], is), ip);
        return f;
    }

    /** One compact row of the full list (design E): icon, title + new dot, one detail line, who/when. */
    public static View row(Context c, Notifier.Item i, boolean isNew, boolean pinned) {
        LinearLayout r = U.row(c);
        r.setGravity(Gravity.TOP);
        r.setPadding(dp(c, 14), dp(c, 13), dp(c, 14), dp(c, 13));
        boolean strong = pinned || (i.office && "time".equals(i.type) && isNew);
        r.addView(bubble(c, i.type, strong, 38), new LinearLayout.LayoutParams(dp(c, 38), dp(c, 38)));
        LinearLayout tx = U.col(c);
        tx.setPadding(dp(c, 12), 0, 0, 0);
        LinearLayout tr = U.row(c);
        tr.setGravity(Gravity.CENTER_VERTICAL);
        TextView t = U.text(c, i.title, 15, U.INK, U.BOLD);
        tr.addView(t, new LinearLayout.LayoutParams(-2, -2));
        if (isNew) {
            View dot = new View(c);
            dot.setBackground(U.round(SAFFRON, dp(c, 4)));
            tr.addView(dot, U.lpm(c, dp(c, 7), dp(c, 7), 6, 0, 0, 0));
        }
        tx.addView(tr);
        if (i.office && i.newTime.length() > 0) {
            TextView tc = U.text(c, "", 13.5f, 0xFF4B5563, U.REGULAR);
            tc.setText(timeChange(i, true));
            tc.setPadding(0, dp(c, 2), 0, 0);
            tx.addView(tc);
        }
        if (i.text.length() > 0) {
            TextView s = U.text(c, i.text, 13.5f, 0xFF4B5563, U.REGULAR);
            s.setPadding(0, dp(c, 2), 0, 0);
            s.setTextIsSelectable(i.office);
            tx.addView(s);
        }
        TextView w = U.text(c, (pinned ? "📌 " : "") + (i.office ? L.t("Office") + " · " : "") + Plus.ago(i.time), 11.5f, 0xFF9CA3AF, U.MEDIUM);
        w.setPadding(0, dp(c, 3), 0, 0);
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
