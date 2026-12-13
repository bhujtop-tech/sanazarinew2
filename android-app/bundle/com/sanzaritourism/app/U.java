package com.sanzaritourism.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Outline;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.Uri;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/** Small UI toolkit so screens stay readable. */
public final class U {
    public static final int GREEN = 0xFF035E43;
    public static final int GREEN_DARK = 0xFF02402E;
    public static final int GREEN_LIGHT = 0xFFE6F2EE;
    public static final int GOLD = 0xFFE0A526;
    public static final int GOLD_LIGHT = 0xFFFFF5DE;
    public static final int INK = 0xFF111827;
    public static final int MUTED = 0xFF6B7280;
    public static final int LINE = 0xFFE5E7EB;
    public static final int BG = 0xFFF6F7F5;
    public static final int WA = 0xFF25D366;

    public static final String PHONE_OFFICE = "+916355135992";
    public static final String WA_OFFICE = "916355135992";
    public static final String PHONE_RIZWAN = "+917874635992";
    public static final String SITE = "https://sanzaritourism.com";

    static Typeface BOLD = Typeface.create("sans-serif", Typeface.BOLD);
    static Typeface MEDIUM = Typeface.create("sans-serif-medium", Typeface.NORMAL);
    static Typeface REGULAR = Typeface.create("sans-serif", Typeface.NORMAL);

    private U() {}

    static Boolean play;
    /** True in the Google Play build (no APK downloads there; updates come from Play). Older shells have no Flavor class. */
    public static boolean play() {
        if (play == null) {
            try { play = Class.forName("com.sanzaritourism.shell.Flavor").getField("PLAY").getBoolean(null); }
            catch (Throwable t) { play = false; }
        }
        return play;
    }

    public static int dp(Context c, float v) {
        return (int) (v * c.getResources().getDisplayMetrics().density + 0.5f);
    }

    public static TextView text(Context c, String s, float sp, int color, Typeface tf) {
        TextView t = new TextView(c);
        String shown = L.t(c, s);
        t.setText(shown);
        t.setTextSize(sp);
        t.setTextColor(color);
        Typeface face = L.face(c, shown, tf);
        t.setTypeface(face);
        if (face != tf && tf == BOLD) t.getPaint().setFakeBoldText(true);
        t.setIncludeFontPadding(true);
        t.setLineSpacing(0, 1.12f);
        return t;
    }

    public static TextView h1(Context c, String s) { return text(c, s, 24, INK, BOLD); }
    public static TextView h2(Context c, String s) { return text(c, s, 19, INK, BOLD); }
    public static TextView h3(Context c, String s) { return text(c, s, 16, INK, BOLD); }
    public static TextView body(Context c, String s) { return text(c, s, 14.5f, 0xFF374151, REGULAR); }
    public static TextView small(Context c, String s) { return text(c, s, 12.5f, MUTED, REGULAR); }

    public static GradientDrawable round(int color, float radiusPx) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(radiusPx);
        return g;
    }

    public static GradientDrawable roundStroke(int color, float radiusPx, int strokePx, int strokeColor) {
        GradientDrawable g = round(color, radiusPx);
        g.setStroke(strokePx, strokeColor);
        return g;
    }

    public static Drawable ripple(Drawable content, int rippleColor) {
        return new RippleDrawable(ColorStateList.valueOf(rippleColor), content, content);
    }

    /** Clip a view (and its children, e.g. images) to rounded corners. */
    public static void clip(View v, final float radiusPx) {
        v.setOutlineProvider(new ViewOutlineProvider() {
            @Override public void getOutline(View view, Outline outline) {
                outline.setRoundRect(0, 0, view.getWidth(), view.getHeight(), radiusPx);
            }
        });
        v.setClipToOutline(true);
    }

    public static ImageView icon(Context c, int res, int color, int sizeDp) {
        ImageView iv = new ImageView(c);
        iv.setImageResource(res);
        iv.setImageTintList(ColorStateList.valueOf(color));
        iv.setLayoutParams(new LinearLayout.LayoutParams(dp(c, sizeDp), dp(c, sizeDp)));
        return iv;
    }

    public static LinearLayout col(Context c) {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.VERTICAL);
        return l;
    }

    public static LinearLayout row(Context c) {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.HORIZONTAL);
        l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }

    public static LinearLayout.LayoutParams lp(int w, int h) { return new LinearLayout.LayoutParams(w, h); }

    public static LinearLayout.LayoutParams lpm(Context c, int w, int h, int l, int t, int r, int b) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(w, h);
        p.setMargins(dp(c, l), dp(c, t), dp(c, r), dp(c, b));
        return p;
    }

    public static LinearLayout.LayoutParams weight(float w) {
        return new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, w);
    }

    /** Micro shadow: soft and light, so cards float a little without looking heavy. */
    public static void soft(View v) {
        Context c = v.getContext();
        if (android.os.Build.VERSION.SDK_INT >= 28) {
            v.setElevation(dp(c, 6));
            try {
                View.class.getMethod("setOutlineSpotShadowColor", int.class).invoke(v, 0x30000000);
                View.class.getMethod("setOutlineAmbientShadowColor", int.class).invoke(v, 0x12000000);
            } catch (Throwable t) { v.setElevation(dp(c, 2)); }
        } else {
            v.setElevation(dp(c, 2));
        }
    }

    /** Round only the bottom corners of a view (photo headers). */
    public static void clipBottom(View v, final float radiusPx) {
        v.setOutlineProvider(new ViewOutlineProvider() {
            @Override public void getOutline(View view, Outline outline) {
                outline.setRoundRect(0, (int) -radiusPx, view.getWidth(), view.getHeight(), radiusPx);
            }
        });
        v.setClipToOutline(true);
    }

    /** White rounded card with soft elevation. */
    public static LinearLayout card(Context c) {
        LinearLayout l = col(c);
        l.setBackground(round(Color.WHITE, dp(c, 20)));
        soft(l);
        int p = dp(c, 16);
        l.setPadding(p, p, p, p);
        return l;
    }

    /** Pill button. */
    public static TextView button(Context c, String label, int bg, int fg, int iconRes) {
        TextView b = text(c, label, 15, fg, BOLD);
        b.setGravity(Gravity.CENTER);
        b.setBackground(ripple(round(bg, dp(c, 28)), 0x33FFFFFF));
        b.setPadding(dp(c, 20), 0, dp(c, 20), 0);
        b.setMinHeight(dp(c, 50));
        b.setClickable(true);
        if (iconRes != 0) {
            Drawable d = c.getDrawable(iconRes).mutate();
            d.setTint(fg);
            d.setBounds(0, 0, dp(c, 20), dp(c, 20));
            b.setCompoundDrawables(d, null, null, null);
            b.setCompoundDrawablePadding(dp(c, 8));
        }
        return b;
    }

    public static TextView outlineButton(Context c, String label, int color, int iconRes) {
        TextView b = button(c, label, Color.WHITE, color, iconRes);
        b.setBackground(ripple(roundStroke(Color.WHITE, dp(c, 28), dp(c, 1.5f), color), 0x22035E43));
        return b;
    }

    public static TextView chip(Context c, String label, int bg, int fg) {
        TextView t = text(c, label, 12, fg, MEDIUM);
        t.setBackground(round(bg, dp(c, 20)));
        t.setPadding(dp(c, 10), dp(c, 4), dp(c, 10), dp(c, 4));
        return t;
    }

    public static View space(Context c, int hDp) {
        View v = new View(c);
        v.setLayoutParams(new LinearLayout.LayoutParams(1, dp(c, hDp)));
        return v;
    }

    public static View divider(Context c) {
        View v = new View(c);
        v.setBackgroundColor(LINE);
        v.setLayoutParams(lpm(c, -1, 1, 0, 12, 0, 12));
        return v;
    }

    /** Section heading with optional subtitle. */
    public static LinearLayout section(Context c, String title, String sub) {
        LinearLayout l = col(c);
        l.setPadding(dp(c, 20), dp(c, 28), dp(c, 20), dp(c, 12));
        l.addView(h2(c, title));
        if (sub != null) {
            TextView s = small(c, sub);
            s.setTextSize(13.5f);
            s.setPadding(0, dp(c, 4), 0, 0);
            l.addView(s);
        }
        return l;
    }

    /** Dark gradient so white text is readable on photos. */
    public static View scrim(Context c) {
        View v = new View(c);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{0x26000000, 0x1A000000, 0x66000000, 0xE6000000});
        v.setBackground(g);
        v.setLayoutParams(new FrameLayout.LayoutParams(-1, -1));
        return v;
    }

    /** Soft shadow on every TextView inside v, so text on photos stays readable. */
    public static void shadow(View v) {
        if (v instanceof TextView) ((TextView) v).setShadowLayer(14f, 0f, 2f, 0xB3000000);
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) shadow(((ViewGroup) v).getChildAt(i));
    }

    // ---------- actions ----------

    public static void open(Context c, String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            if (!(c instanceof Activity)) i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(c, L.t("Is link ke liye koi app nahi mila"), Toast.LENGTH_SHORT).show();
        }
    }

    public static void call(Context c, String phone) {
        Ga.event(c, "call_click", "screen_name", Ga.lastScreen, "to", phone.replaceAll("[^0-9]", "").endsWith("6355135992") ? "office" : "other");
        try {
            c.startActivity(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + phone)));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(c, phone, Toast.LENGTH_LONG).show();
        }
    }

    public static void whatsapp(Context c, String number, String message) {
        Ga.event(c, "whatsapp_click", "screen_name", Ga.lastScreen, "to", number.equals(WA_OFFICE) ? "office" : "other");
        open(c, "https://wa.me/" + number + "?text=" + Uri.encode(message));
    }
}
