package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.Color;
import android.graphics.Typeface;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONObject;

/**
 * Google Play build: "new version" popup.
 * 1. Asks Google Play (In-App Updates API, shell class PlayUpdate) if a newer version is out. This is automatic:
 *    as soon as a new version is live on Play, old phones see the popup. Nothing to edit anywhere.
 * 2. Optional extras from SITE/app-update.json, block "play": {versionCode, versionName, notes, force}.
 *    notes = "what's new" lines; force = true hides "Later" for every phone below that versionCode.
 *    Also used when Play cannot answer (app not installed from Play).
 * Old versions see the popup on every app open, and again when they come back to the app after 30 minutes.
 * "Update now" opens Play's own full screen updater (falls back to the Play Store page).
 */
final class PlayCheck {
    static final long REMIND_MS = 30 * 60 * 1000L;
    static boolean busy, showing;
    static long lastShown;

    private PlayCheck() {}

    static void run(final Screen a, final boolean userAsked) {
        if (busy || showing) return;
        busy = true;
        new Thread(new Runnable() {
            public void run() {
                JSONObject extra = null;
                try { extra = new JSONObject(Live.get(Live.UPDATE_URL + "?t=" + System.currentTimeMillis())).optJSONObject("play"); } catch (Throwable ignored) {}
                final JSONObject play = extra == null ? new JSONObject() : extra;
                Live.MAIN.post(new Runnable() {
                    public void run() {
                        try {
                            final Class<?> pu = Class.forName("com.sanzaritourism.shell.PlayUpdate");
                            pu.getMethod("check", Activity.class, Runnable.class).invoke(null, a.getActivity(), new Runnable() {
                                public void run() { busy = false; decide(a, userAsked, play, pu); }
                            });
                        } catch (Throwable t) {
                            busy = false;
                            decide(a, userAsked, play, null);
                        }
                    }
                });
            }
        }).start();
    }

    static void decide(Screen a, boolean userAsked, JSONObject play, Class<?> pu) {
        if (a.isFinishing()) return;
        int installed = 0;
        try { installed = a.getPackageManager().getPackageInfo(a.getPackageName(), 0).versionCode; } catch (Exception ignored) {}
        int onPlay = -1;
        boolean inProgress = false;
        try {
            onPlay = pu.getField("available").getInt(null);
            inProgress = pu.getField("inProgress").getBoolean(null);
        } catch (Throwable ignored) {}
        // Play's updater was already running (user left the app half way): continue it
        if (inProgress && startPlay(a, pu)) return;

        int listed = play.optInt("versionCode", 0);
        int newer = onPlay > installed ? onPlay : (onPlay < 0 && listed > installed ? listed : 0);
        if (newer <= installed) {
            if (userAsked) Live.toast(a, L.t("App latest hai ✔"));
            return;
        }
        boolean force = play.optBoolean("force") && installed < listed;
        long now = System.currentTimeMillis();
        if (!userAsked && !force && lastShown > 0 && now - lastShown < REMIND_MS) return;
        lastShown = now;
        String name = listed >= newer ? play.optString("versionName", "") : "";
        String notes = listed >= newer ? play.optString("notes", "") : "";
        show(a, pu, installed, name, notes, force);
    }

    static boolean startPlay(Screen a, Class<?> pu) {
        try { return pu != null && (Boolean) pu.getMethod("start", Activity.class).invoke(null, a.getActivity()); }
        catch (Throwable t) { return false; }
    }

    static void show(final Screen a, final Class<?> pu, int installed, String newName, String notes, final boolean force) {
        final Dialog d = new Dialog(a.getActivity());
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        d.setCancelable(!force);
        d.setCanceledOnTouchOutside(false);

        LinearLayout card = U.col(a);
        card.setBackground(U.round(Color.WHITE, U.dp(a, 28)));
        U.clip(card, U.dp(a, 28));

        // green top with the app icon
        FrameLayout top = new FrameLayout(a);
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{0xFF0B7A3E, U.GREEN_DARK});
        top.setBackground(g);
        View glow = new View(a);
        glow.setBackground(U.round(0x22FFFFFF, U.dp(a, 90)));
        FrameLayout.LayoutParams gp = new FrameLayout.LayoutParams(U.dp(a, 180), U.dp(a, 180), Gravity.TOP | Gravity.END);
        gp.setMargins(0, -U.dp(a, 70), -U.dp(a, 50), 0);
        top.addView(glow, gp);
        LinearLayout tc = U.col(a);
        tc.setGravity(Gravity.CENTER_HORIZONTAL);
        tc.setPadding(U.dp(a, 20), U.dp(a, 26), U.dp(a, 20), U.dp(a, 22));
        FrameLayout iconBox = new FrameLayout(a);
        iconBox.setBackground(U.round(Color.WHITE, U.dp(a, 22)));
        iconBox.setPadding(U.dp(a, 6), U.dp(a, 6), U.dp(a, 6), U.dp(a, 6));
        iconBox.setElevation(U.dp(a, 6));
        ImageView ic = new ImageView(a);
        ic.setImageResource(R.mipmap.ic_launcher);
        iconBox.addView(ic, new FrameLayout.LayoutParams(U.dp(a, 60), U.dp(a, 60)));
        tc.addView(iconBox, new LinearLayout.LayoutParams(-2, -2));
        TextView badge = U.text(a, " " + L.t("Naya version") + (newName.length() > 0 ? "  v" + newName : "") + " ", 12, Color.WHITE, Typeface.DEFAULT_BOLD);
        badge.setBackground(U.round(0xFFEF7B10, U.dp(a, 20)));
        badge.setPadding(U.dp(a, 10), U.dp(a, 4), U.dp(a, 10), U.dp(a, 4));
        tc.addView(badge, U.lpm(a, -2, -2, 0, 14, 0, 0));
        TextView title = U.text(a, L.t("Naya version aa gaya hai"), 21, Color.WHITE, Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        tc.addView(title, U.lpm(a, -2, -2, 0, 10, 0, 0));
        top.addView(tc, new FrameLayout.LayoutParams(-1, -2));
        card.addView(top, new LinearLayout.LayoutParams(-1, -2));

        LinearLayout body = U.col(a);
        body.setPadding(U.dp(a, 22), U.dp(a, 18), U.dp(a, 22), U.dp(a, 16));
        TextView msg = U.text(a, force ? L.t("Ye update zaroori hai. App chalane ke liye update karo.")
                : L.t("Purane version me kuch cheezein sahi kaam nahi karengi. Abhi update karo, 1 minute lagega."), 14.5f, 0xFF374151, Typeface.DEFAULT);
        msg.setGravity(Gravity.CENTER);
        msg.setLineSpacing(0, 1.15f);
        body.addView(msg);

        if (notes.trim().length() > 0) {
            LinearLayout box = U.col(a);
            box.setBackground(U.round(U.GREEN_LIGHT, U.dp(a, 16)));
            box.setPadding(U.dp(a, 14), U.dp(a, 12), U.dp(a, 14), U.dp(a, 12));
            box.addView(U.text(a, L.t("Kya naya hai"), 13, U.GREEN, Typeface.DEFAULT_BOLD));
            for (String line : notes.split("\n")) {
                if (line.trim().length() == 0) continue;
                TextView t = U.text(a, "•  " + line.trim(), 13.5f, U.INK, Typeface.DEFAULT);
                t.setPadding(0, U.dp(a, 5), 0, 0);
                box.addView(t);
            }
            body.addView(box, U.lpm(a, -1, -2, 0, 14, 0, 0));
        }

        TextView yours = U.text(a, L.t("Aapka version") + ": " + versionName(a) + "  ·  " + L.t("Google Play se free update"), 11.5f, U.MUTED, Typeface.DEFAULT);
        yours.setGravity(Gravity.CENTER);
        body.addView(yours, U.lpm(a, -1, -2, 0, 14, 0, 0));

        TextView go = U.button(a, L.t("Abhi update karo"), U.GREEN, Color.WHITE, R.drawable.ic_check);
        go.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                showing = false;
                d.dismiss();
                if (!startPlay(a, pu)) Live.openPlayStore(a);
            }
        });
        body.addView(go, U.lpm(a, -1, -2, 0, 16, 0, 0));
        if (!force) {
            TextView later = U.text(a, L.t("Baad me"), 14, U.MUTED, Typeface.DEFAULT_BOLD);
            later.setGravity(Gravity.CENTER);
            later.setPadding(0, U.dp(a, 14), 0, U.dp(a, 4));
            later.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { showing = false; d.dismiss(); } });
            body.addView(later, new LinearLayout.LayoutParams(-1, -2));
        }
        card.addView(body);

        d.setOnDismissListener(new android.content.DialogInterface.OnDismissListener() {
            public void onDismiss(android.content.DialogInterface di) { showing = false; }
        });
        d.setContentView(card);
        d.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT));
        d.getWindow().setLayout(Math.min(a.getResources().getDisplayMetrics().widthPixels - U.dp(a, 40), U.dp(a, 380)), ViewGroup.LayoutParams.WRAP_CONTENT);
        showing = true;
        d.show();
    }

    static String versionName(Screen a) {
        try { return a.getPackageManager().getPackageInfo(a.getPackageName(), 0).versionName; } catch (Exception e) { return "?"; }
    }
}
