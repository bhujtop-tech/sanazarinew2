package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;

import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.InputMethodManager;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Base of the Sanzari Office app: navigation (floating tab bar, back stack, drawer) and the premium
 * building blocks (cards, chips, pills, rings, buttons). Screens live in StaffPages + StaffMain.
 * Nothing in this app ever deletes data.
 */
abstract class StaffKit extends Screen {
    static final String[] TABS = {"Home", "Tours", "Leads", "Money", "More"};
    static final String[] TAB_ICONS = {"home", "folder", "users", "wallet", "grid"};

    SharedPreferences prefs;
    final Handler ui = new Handler(Looper.getMainLooper());
    FrameLayout root, content, overlay;
    LinearLayout tabBar;
    int tab = 0;
    final List<Runnable> stack = new ArrayList<Runnable>();
    Runnable page;
    boolean loading;
    int statusH;

    abstract Runnable tabPage(int i);
    abstract Runnable login();

    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        getActivity().setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        Px.init(this);
        prefs = getSharedPreferences("sanzari_staff", MODE_PRIVATE);
        try { Fonts.init(this); } catch (Throwable ignored) {}   // Hind Vadodara for Gujarati receipts
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Px.BG));
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Px.BG);
        int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
        statusH = id > 0 ? getResources().getDimensionPixelSize(id) : dp(24);

        root = new FrameLayout(this);
        root.setBackgroundColor(Px.BG);
        root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        content = new FrameLayout(this);
        root.addView(content, new FrameLayout.LayoutParams(-1, -1));
        tabBar = U.row(this);
        FrameLayout.LayoutParams tl = new FrameLayout.LayoutParams(-1, dp(64), Gravity.BOTTOM);
        tl.setMargins(dp(16), 0, dp(16), dp(20));
        root.addView(tabBar, tl);
        overlay = new FrameLayout(this);
        overlay.setVisibility(View.GONE);
        root.addView(overlay, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        start();
    }

    abstract void start();

    boolean loggedIn() { return prefs.getString("name", "").length() > 0; }

    String who() { return prefs.getString("name", ""); }

    // ---------------- navigation ----------------

    /** Dark (white icons) status bar for photo / dark pages. */
    boolean darkTop;

    void show(Runnable p) {
        boolean changed = page != p;
        page = p;
        content.removeAllViews();
        hideKeyboard();
        darkTop = false;
        p.run();
        if (Px.ANIM) pressable(content);
        if (Px.ANIM && changed) {
            content.setAlpha(0f);
            content.setTranslationY(dp(14));
            content.animate().alpha(1f).translationY(0).setDuration(240)
                    .setInterpolator(new android.view.animation.DecelerateInterpolator(2f)).start();
            stagger(content);
        }
        int f = View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE;
        if (!darkTop) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        root.setSystemUiVisibility(f);
        boolean top = stack.isEmpty() && loggedIn();
        tabBar.setVisibility(top ? View.VISIBLE : View.GONE);
        if (top) buildTabs();
        tabBar.bringToFront();
        overlay.bringToFront();
    }

    /** First rows of the page column slide up one after another (iOS list feel). */
    void stagger(View root) {
        ScrollView sv = firstScroll(root);
        if (sv == null || sv.getChildCount() == 0 || !(sv.getChildAt(0) instanceof ViewGroup)) return;
        ViewGroup col = (ViewGroup) sv.getChildAt(0);
        for (int i = 0, n = 0; i < col.getChildCount() && n < 12; i++) {
            View c = col.getChildAt(i);
            if (c.getVisibility() != View.VISIBLE) continue;
            c.setAlpha(0f);
            c.setTranslationY(dp(16));
            c.animate().alpha(1f).translationY(0).setStartDelay(40 + n * 28L).setDuration(320).setInterpolator(ease()).start();
            n++;
        }
    }

    static ScrollView firstScroll(View v) {
        if (v instanceof ScrollView) return (ScrollView) v;
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { ScrollView r = firstScroll(((ViewGroup) v).getChildAt(i)); if (r != null) return r; }
        return null;
    }

    // ---------------- success animation after a save ----------------

    /** Animated tick that draws itself. */
    static class Tick extends View {
        float t = Px.ANIM ? 0 : 1;
        final android.graphics.Paint ring = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG), mark = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        Tick(android.content.Context c) {
            super(c);
            float w = U.dp(c, 3.5f);
            ring.setStyle(android.graphics.Paint.Style.STROKE); ring.setStrokeWidth(w); ring.setColor(0xFF34C759); ring.setStrokeCap(android.graphics.Paint.Cap.ROUND);
            mark.setStyle(android.graphics.Paint.Style.STROKE); mark.setStrokeWidth(w); mark.setColor(Color.WHITE); mark.setStrokeCap(android.graphics.Paint.Cap.ROUND); mark.setStrokeJoin(android.graphics.Paint.Join.ROUND);
        }
        void play() {
            if (!Px.ANIM) return;
            android.animation.ValueAnimator a = android.animation.ValueAnimator.ofFloat(0f, 1f);
            a.setDuration(520);
            a.setInterpolator(new android.view.animation.DecelerateInterpolator(1.6f));
            a.addUpdateListener(new android.animation.ValueAnimator.AnimatorUpdateListener() { public void onAnimationUpdate(android.animation.ValueAnimator x) { t = (Float) x.getAnimatedValue(); invalidate(); } });
            a.start();
        }
        @Override protected void onDraw(android.graphics.Canvas c) {
            float w = getWidth(), h = getHeight(), pad = ring.getStrokeWidth();
            android.graphics.RectF r = new android.graphics.RectF(pad, pad, w - pad, h - pad);
            c.drawArc(r, -90, 360 * Math.min(1f, t * 1.6f), false, ring);
            float k = Math.max(0f, Math.min(1f, (t - 0.35f) / 0.65f));
            if (k <= 0) return;
            float x1 = w * 0.29f, y1 = h * 0.52f, x2 = w * 0.44f, y2 = h * 0.66f, x3 = w * 0.72f, y3 = h * 0.37f;
            android.graphics.Path p = new android.graphics.Path();
            p.moveTo(x1, y1);
            if (k < 0.4f) { float q = k / 0.4f; p.lineTo(x1 + (x2 - x1) * q, y1 + (y2 - y1) * q); }
            else { float q = (k - 0.4f) / 0.6f; p.lineTo(x2, y2); p.lineTo(x2 + (x3 - x2) * q, y2 + (y3 - y2) * q); }
            c.drawPath(p, mark);
        }
    }

    /** iOS-style "Saved" card: pops in, tick draws itself, fades away. Replaces the plain toast after saves. */
    void success(String text) {
        final LinearLayout hud = U.col(this);
        hud.setGravity(Gravity.CENTER_HORIZONTAL);
        hud.setPadding(dp(22), dp(22), dp(22), dp(18));
        hud.setBackground(Px.round(0xF21C1B18, dp(22)));
        Tick tk = new Tick(this);
        hud.addView(tk, new LinearLayout.LayoutParams(dp(56), dp(56)));
        TextView l = tx(text, 15, Color.WHITE, Px.SEMI);
        l.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams ll = new LinearLayout.LayoutParams(-1, -2);
        ll.topMargin = dp(12);
        hud.addView(l, ll);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(dp(172), -2, Gravity.CENTER);
        root.addView(hud, lp);
        hud.bringToFront();
        try { root.performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY); } catch (Throwable ignored) {}
        if (!Px.ANIM) { ui.postDelayed(new Runnable() { public void run() { root.removeView(hud); } }, 1200); return; }
        hud.setAlpha(0f);
        hud.setScaleX(0.8f);
        hud.setScaleY(0.8f);
        hud.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(260).setInterpolator(new android.view.animation.OvershootInterpolator(1.6f)).start();
        tk.play();
        ui.postDelayed(new Runnable() {
            public void run() {
                hud.animate().alpha(0f).scaleX(0.92f).scaleY(0.92f).setDuration(220).withEndAction(new Runnable() { public void run() { root.removeView(hud); } }).start();
            }
        }, 1150);
    }

    /** Briefly glows a view (the item that was just added or changed). */
    void flash(View v) {
        if (!Px.ANIM || v == null) return;
        v.setScaleX(0.97f); v.setScaleY(0.97f);
        v.animate().scaleX(1f).scaleY(1f).setDuration(420).setInterpolator(new android.view.animation.OvershootInterpolator(2f)).start();
    }

    /** Every tappable card / button shrinks a little while pressed (micro animation). */
    void pressable(View v) {
        if (v instanceof android.widget.EditText || v instanceof ScrollView || v instanceof HorizontalScrollView) {
            if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) pressable(((ViewGroup) v).getChildAt(i));
            return;
        }
        if (v.isClickable() && v.getTag(0x7f0f0001) == null) {
            v.setTag(0x7f0f0001, Boolean.TRUE);
            v.setOnTouchListener(PRESS);
        }
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) pressable(((ViewGroup) v).getChildAt(i));
    }

    static final View.OnTouchListener PRESS = new View.OnTouchListener() {
        public boolean onTouch(View v, android.view.MotionEvent e) {
            int a = e.getActionMasked();
            float s = v.getWidth() > U.dp(v.getContext(), 200) ? 0.98f : 0.94f;
            if (a == android.view.MotionEvent.ACTION_DOWN) v.animate().scaleX(s).scaleY(s).alpha(0.82f).setDuration(90).setInterpolator(null).start();
            else if (a == android.view.MotionEvent.ACTION_UP || a == android.view.MotionEvent.ACTION_CANCEL)
                v.animate().scaleX(1f).scaleY(1f).alpha(1f).setDuration(260).setInterpolator(new android.view.animation.OvershootInterpolator(2.2f)).start();
            return false;
        }
    };

    void go(Runnable p) { if (page != null) stack.add(page); show(p); }

    void openTab(int i) {
        tab = i;
        stack.clear();
        show(tabPage(i));
    }

    @Override
    public void onBackPressed() {
        if (overlay.getVisibility() == View.VISIBLE) { closeOverlay(); return; }
        if (!stack.isEmpty()) { show(stack.remove(stack.size() - 1)); return; }
        if (loggedIn() && tab != 0) { openTab(0); return; }
        super.onBackPressed();
    }

    void buildTabs() {
        tabBar.removeAllViews();
        tabBar.setBackground(Px.round(0xEB16140F, dp(32)));
        Px.lift(tabBar, 12);
        tabBar.setPadding(dp(8), 0, dp(8), 0);
        for (int i = 0; i < TABS.length; i++) {
            final int idx = i;
            boolean on = i == tab;
            LinearLayout b = U.col(this);
            b.setGravity(Gravity.CENTER);
            ImageView ic = Px.icon(this, TAB_ICONS[i], on ? Px.OR_L : 0xFF8D8A83, 22);
            ((LinearLayout.LayoutParams) ic.getLayoutParams()).gravity = Gravity.CENTER_HORIZONTAL;
            b.addView(ic);
            if (on && Px.ANIM && shownTab != tab) {
                ic.setScaleX(0.6f); ic.setScaleY(0.6f); ic.setTranslationY(dp(4));
                ic.animate().scaleX(1f).scaleY(1f).translationY(0).setDuration(380)
                        .setInterpolator(new android.view.animation.OvershootInterpolator(3f)).start();
            }
            TextView t = tx(TABS[i], 11, on ? Color.WHITE : 0xFF8D8A83, on ? Px.SEMI : Px.MED);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, dp(2), 0, 0);
            b.addView(t, new LinearLayout.LayoutParams(-1, -2));
            b.setBackground(U.ripple(new GradientDrawable(), 0x22FFFFFF));
            b.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { if (idx == tab && stack.isEmpty()) return; openTab(idx); }
            });
            tabBar.addView(b, new LinearLayout.LayoutParams(0, -1, 1));
        }
        shownTab = tab;
    }
    int shownTab = -1;

    void redraw() { if (page != null) show(page); }

    /** showToast = the user asked (Refresh button). Automatic calls only read when the phone copy is old. */
    void refresh(final boolean showToast) {
        if (loading) return;
        if (!StaffData.shouldFetch(showToast)) {
            if (showToast) toast(StaffData.quotaBlocked() ? StaffData.quotaText() : "Data just updated");
            return;
        }
        loading = true;
        new Thread(new Runnable() {
            public void run() {
                String err = null;
                try { StaffData.refresh(StaffKit.this); } catch (Throwable t) { err = String.valueOf(t.getMessage()); }
                final String e = err;
                ui.post(new Runnable() {
                    public void run() {
                        loading = false;
                        if (isFinishing()) return;
                        if (e != null) { if (showToast || StaffData.quotaBlocked()) toast(StaffData.quotaBlocked() ? StaffData.quotaText() : "No network. Showing saved data."); }
                        else if (showToast) toast("Updated");
                        if (overlay.getVisibility() != View.VISIBLE) redraw();
                    }
                });
            }
        }).start();
    }

    // ---------------- overlay (drawer, sheets) ----------------

    /** Drawer parts the open / close animation moves (set by openDrawer, else null). */
    View ovMenu, ovPeek;
    ViewGroup ovItems;
    int overlayGen;

    static android.view.animation.Interpolator ease() { return new android.view.animation.DecelerateInterpolator(2.2f); }

    void openOverlay(View v) {
        overlayGen++;
        overlay.removeAllViews();
        overlay.addView(v, new FrameLayout.LayoutParams(-1, -1));
        overlay.setVisibility(View.VISIBLE);
        overlay.bringToFront();
        tabBar.setVisibility(View.GONE);
        if (!Px.ANIM) return;
        pressable(v);
        // iOS-style: background fades in, menu slides from the left, page card slides and settles, rows come in one by one
        v.setAlpha(0f);
        v.animate().alpha(1f).setDuration(200).start();
        if (ovMenu != null) {
            ovMenu.setTranslationX(-dp(56));
            ovMenu.animate().translationX(0).setDuration(380).setInterpolator(ease()).start();
        }
        if (ovPeek != null) {
            ovPeek.setTranslationX(-dp(160));
            ovPeek.setScaleX(1.12f);
            ovPeek.setScaleY(1.12f);
            ovPeek.animate().translationX(0).scaleX(1f).scaleY(1f).setDuration(420).setInterpolator(ease()).start();
        }
        if (ovItems != null) {
            for (int i = 0; i < ovItems.getChildCount(); i++) {
                View c = ovItems.getChildAt(i);
                c.setAlpha(0f);
                c.setTranslationX(-dp(18));
                c.animate().alpha(1f).translationX(0).setStartDelay(60 + Math.min(i, 14) * 22L).setDuration(300).setInterpolator(ease()).start();
            }
        }
    }

    void closeOverlay() {
        if (!Px.ANIM || overlay.getVisibility() != View.VISIBLE || overlay.getChildCount() == 0) { closeOverlayNow(); return; }
        final int gen = overlayGen;
        View v = overlay.getChildAt(0);
        tabBar.setVisibility(stack.isEmpty() && loggedIn() ? View.VISIBLE : View.GONE);
        if (stack.isEmpty() && loggedIn()) { tabBar.setAlpha(0f); tabBar.animate().alpha(1f).setDuration(220).start(); }
        if (ovMenu != null) ovMenu.animate().translationX(-dp(56)).setDuration(220).setInterpolator(new android.view.animation.AccelerateInterpolator(1.5f)).start();
        if (ovPeek != null) ovPeek.animate().translationX(-dp(160)).scaleX(1.12f).scaleY(1.12f).setDuration(240).setInterpolator(new android.view.animation.AccelerateInterpolator(1.5f)).start();
        overlay.bringToFront();
        v.animate().alpha(0f).setDuration(240).withEndAction(new Runnable() {
            public void run() { if (gen == overlayGen) closeOverlayNow(); }
        }).start();
    }

    void closeOverlayNow() {
        overlay.removeAllViews();
        overlay.setVisibility(View.GONE);
        ovMenu = null; ovPeek = null; ovItems = null;
        tabBar.setVisibility(stack.isEmpty() && loggedIn() ? View.VISIBLE : View.GONE);
        tabBar.setAlpha(1f);
    }

    // ---------------- text ----------------

    TextView tx(String s, float sp, int color, Typeface tf) {
        TextView v = new TextView(this);
        v.setText(s);
        v.setTextSize(sp);
        v.setTextColor(color);
        v.setTypeface(tf);
        v.setIncludeFontPadding(true);
        v.setLineSpacing(0, 1.08f);
        if (sp >= 20) v.setLetterSpacing(-0.025f);
        return v;
    }

    /** Big page title (Inter Display). */
    TextView h28(String s) { TextView t = tx(s, 28, Px.INK, Px.DISPLAY); t.setLetterSpacing(-0.03f); return t; }
    TextView h17(String s) { return tx(s, 17, Px.INK, Px.SEMI); }
    TextView b15(String s) { return tx(s, 15, Px.INK, Px.MED); }
    TextView s12(String s) { return tx(s, 12, Px.INK2, Px.REG); }
    TextView num(String s, float sp, int color) { TextView t = tx(s, sp, color, Px.DISPLAY); t.setLetterSpacing(-0.02f); return t; }

    TextView one(TextView t) { t.setSingleLine(true); t.setEllipsize(TextUtils.TruncateAt.END); return t; }

    TextView sec(String s) {
        TextView t = tx(s.toUpperCase(Locale.US), 12, Px.INK3, Px.SEMI);
        t.setLetterSpacing(0.06f);
        return t;
    }

    // ---------------- layout ----------------

    LinearLayout.LayoutParams m(int l, int t, int r, int b) { return U.lpm(this, -1, -2, l, t, r, b); }
    LinearLayout.LayoutParams w(float weight) { return new LinearLayout.LayoutParams(0, -2, weight); }

    View gap(int dpW) { View v = new View(this); v.setLayoutParams(new LinearLayout.LayoutParams(dp(dpW), dp(dpW))); return v; }

    /** Scroll page. pad = side padding; topInset adds the status bar height. Returns the column. */
    LinearLayout page(boolean pull, boolean topInset, int pad) {
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        sv.setClipToPadding(false);
        sv.setOverScrollMode(View.OVER_SCROLL_NEVER);
        LinearLayout col = U.col(this);
        col.setPadding(dp(pad), topInset ? statusH : 0, dp(pad), dp(stack.isEmpty() ? 120 : 112));
        sv.addView(col);
        if (pull) {
            PullRefresh pr = new PullRefresh(this, sv, new PullRefresh.Listener() {
                public void onRefresh(final Runnable done) {
                    if (!StaffData.shouldFetch(true)) {
                        done.run();
                        if (StaffData.quotaBlocked()) toast(StaffData.quotaText());
                        return;
                    }
                    new Thread(new Runnable() {
                        public void run() {
                            try { StaffData.refresh(StaffKit.this); } catch (Throwable ignored) {}
                            ui.post(new Runnable() {
                                public void run() {
                                    done.run();
                                    if (isFinishing()) return;
                                    if (StaffData.quotaBlocked()) toast(StaffData.quotaText());
                                    redraw();
                                }
                            });
                        }
                    }).start();
                }
            });
            content.addView(pr, new FrameLayout.LayoutParams(-1, -1));
        } else {
            content.addView(sv, new FrameLayout.LayoutParams(-1, -1));
        }
        return col;
    }

    LinearLayout page(boolean pull) { return page(pull, true, 16); }

    /** Title row: big title + round buttons on the right. */
    LinearLayout titleRow(LinearLayout col, String title) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(8), 0, dp(8));
        r.setMinimumHeight(dp(56));
        r.addView(h28(title), w(1));
        col.addView(r);
        return r;
    }

    /** Back button row for detail pages (title in the middle). */
    LinearLayout backRow(LinearLayout col, String center) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(8), 0, dp(8));
        r.addView(roundBtn("left", false, new View.OnClickListener() { public void onClick(View v) { onBackPressed(); } }));
        TextView c = one(tx(center == null ? "" : center, 15, Px.INK2, Px.MED));
        c.setGravity(Gravity.CENTER);
        r.addView(c, w(1));
        col.addView(r);
        return r;
    }

    FrameLayout roundBtn(String icon, boolean dark, View.OnClickListener l) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.ripple(dark ? Px.round(Px.DARK, dp(20)) : Px.stroke(Color.WHITE, dp(20), dp(1), Px.LINE), 0x22EF7B10));
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER);
        f.addView(Px.icon(this, icon, dark ? Color.WHITE : Px.INK, 20), p);
        if (l != null) f.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(40), dp(40));
        lp.leftMargin = dp(8);
        f.setLayoutParams(lp);
        return f;
    }

    /** Glass round button for photo headers. */
    FrameLayout glassBtn(String icon, View.OnClickListener l) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.ripple(Px.stroke(0x33FFFFFF, dp(20), dp(1), 0x44FFFFFF), 0x33FFFFFF));
        f.addView(Px.icon(this, icon, Color.WHITE, 20), new FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER));
        if (l != null) f.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(40), dp(40));
        lp.leftMargin = dp(8);
        f.setLayoutParams(lp);
        return f;
    }

    LinearLayout card() {
        LinearLayout l = U.col(this);
        l.setBackground(Px.stroke(Px.CARD, dp(20), dp(1), Px.LINE));
        l.setPadding(dp(16), dp(16), dp(16), dp(16));
        return l;
    }

    LinearLayout listCard() { LinearLayout c = card(); c.setPadding(dp(16), dp(4), dp(16), dp(4)); return c; }

    TextView pill(String s, int fg, int bg) {
        TextView p = tx(s, 12, fg, Px.SEMI);
        p.setBackground(Px.round(bg, dp(12)));
        p.setPadding(dp(8), dp(3), dp(8), dp(3));
        p.setGravity(Gravity.CENTER);
        return p;
    }

    TextView glassPill(String s) {
        TextView p = tx(s, 12, Color.WHITE, Px.SEMI);
        p.setBackground(Px.stroke(0x2EFFFFFF, dp(12), dp(1), 0x3DFFFFFF));
        p.setPadding(dp(10), dp(4), dp(10), dp(4));
        return p;
    }

    interface Pick { void pick(String v); }

    /** Horizontal chips ("key|Label"). */
    View chips(String[] labels, String current, final Pick pick) {
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        hs.setClipToPadding(false);
        LinearLayout r = U.row(this);
        for (String l : labels) {
            final String key = l.contains("|") ? l.substring(0, l.indexOf('|')) : l;
            String shown = l.contains("|") ? l.substring(l.indexOf('|') + 1) : l;
            boolean on = key.equals(current);
            TextView c = tx(shown, 13, on ? Color.WHITE : Px.INK, Px.SEMI);
            c.setGravity(Gravity.CENTER);
            c.setPadding(dp(14), 0, dp(14), 0);
            c.setBackground(U.ripple(on ? Px.round(Px.DARK, dp(18)) : Px.stroke(Color.WHITE, dp(18), dp(1), Px.LINE2), 0x22EF7B10));
            c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pick.pick(key); } });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, dp(36));
            lp.rightMargin = dp(8);
            r.addView(c, lp);
        }
        hs.addView(r);
        return hs;
    }

    /** Segmented control (iOS style) on a warm grey track. */
    View segment(String[] labels, String current, final Pick pick) {
        LinearLayout r = U.row(this);
        r.setBackground(Px.round(Px.TRACK, dp(14)));
        r.setPadding(dp(4), dp(4), dp(4), dp(4));
        for (final String l : labels) {
            boolean on = l.equals(current);
            TextView c = tx(l, l.length() > 9 ? 12 : 13, on ? Px.INK : Px.INK2, Px.SEMI);
            c.setGravity(Gravity.CENTER);
            c.setSingleLine(true);
            c.setPadding(dp(2), dp(8), dp(2), dp(8));
            if (on) { c.setBackground(Px.round(Color.WHITE, dp(10))); Px.lift(c, 1); }
            c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pick.pick(l); } });
            r.addView(c, w(1));
        }
        return r;
    }

    static final int[][] AV = {{0xFFFDE7D3, 0xFFB4560A}, {0xFFE3F1E7, 0xFF0B7A3E}, {0xFFE6EEFA, 0xFF2557A7},
            {0xFFF3E8F8, 0xFF7A3E9D}, {0xFFFBE9E7, 0xFFB0341F}, {0xFFEEF0F2, 0xFF4A4F55}};

    TextView avatar(String name, int sizeDp) {
        String[] p = (name == null ? "" : name).trim().split("\\s+");
        String in = "";
        for (int i = 0; i < p.length && in.length() < 2; i++) if (p[i].length() > 0 && Character.isLetterOrDigit(p[i].charAt(0))) in += Character.toUpperCase(p[i].charAt(0));
        if (in.length() == 0) in = "?";
        int[] c = AV[Math.abs((name == null ? "" : name).length() * 7 + (in.length() > 0 ? in.charAt(0) : 0)) % AV.length];
        TextView a = tx(in, sizeDp >= 40 ? 15 : 12, c[1], Px.SEMI);
        a.setGravity(Gravity.CENTER);
        a.setBackground(Px.round(c[0], dp(sizeDp / 2f)));
        a.setLayoutParams(new LinearLayout.LayoutParams(dp(sizeDp), dp(sizeDp)));
        return a;
    }

    /** Round icon tile. */
    FrameLayout iconTile(String icon, int fg, int bg, int sizeDp, int radiusDp, int iconDp) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(Px.round(bg, dp(radiusDp)));
        f.addView(Px.icon(this, icon, fg, iconDp), new FrameLayout.LayoutParams(dp(iconDp), dp(iconDp), Gravity.CENTER));
        f.setLayoutParams(new LinearLayout.LayoutParams(dp(sizeDp), dp(sizeDp)));
        return f;
    }

    /** Ring with centred label. */
    FrameLayout ring(double frac, int sizeDp, int color, int track, float strokeDp, String label, int labelColor, float labelSp) {
        FrameLayout f = new FrameLayout(this);
        f.addView(new Px.Ring(this, (float) frac, color, track, strokeDp), new FrameLayout.LayoutParams(-1, -1));
        if (label != null) {
            TextView t = tx(label, labelSp, labelColor, Px.SEMI);
            t.setGravity(Gravity.CENTER);
            f.addView(t, new FrameLayout.LayoutParams(-1, -1));
        }
        f.setLayoutParams(new LinearLayout.LayoutParams(dp(sizeDp), dp(sizeDp)));
        return f;
    }

    View line() {
        View v = new View(this);
        v.setBackgroundColor(0xFFF2F0EC);
        v.setLayoutParams(new LinearLayout.LayoutParams(-1, 1));
        return v;
    }

    /** Big primary button. kind: 0 orange gradient, 1 dark, 2 outline. */
    /** TextView whose compound icon + single-line text sit together in the centre. */
    static class CenterText extends TextView {
        int minPad;
        CenterText(android.content.Context c, int minPad) { super(c); this.minPad = minPad; setSingleLine(true); setEllipsize(android.text.TextUtils.TruncateAt.END); }
        @Override protected void onMeasure(int w, int h) {
            setPadding(minPad, getPaddingTop(), minPad, getPaddingBottom());
            super.onMeasure(w, h);
            int mw = getMeasuredWidth();
            android.graphics.drawable.Drawable d = getCompoundDrawables()[0];
            float content = getPaint().measureText(getText().toString()) + (d != null ? d.getBounds().width() + getCompoundDrawablePadding() : 0);
            int pad = (int) Math.max(minPad, (mw - content) / 2f - 1);
            if (pad != minPad) { setPadding(pad, getPaddingTop(), pad, getPaddingBottom()); super.onMeasure(MeasureSpec.makeMeasureSpec(mw, MeasureSpec.EXACTLY), h); }
        }
    }

    TextView ctx(String s, float sp, int color, Typeface tf, int minPad) {
        CenterText v = new CenterText(this, minPad);
        v.setText(s); v.setTextSize(sp); v.setTextColor(color); v.setTypeface(tf);
        return v;
    }

    TextView button(String label, String icon, int kind) {
        TextView b = ctx(label, 15, kind == 2 ? Px.INK : Color.WHITE, Px.SEMI, dp(16));
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setMinHeight(dp(52));
        if (icon != null) {
            Px.Ico d = new Px.Ico(icon, kind == 2 ? Px.INK : Color.WHITE, 2f);
            d.setBounds(0, 0, dp(18), dp(18));
            b.setCompoundDrawables(d, null, null, null);
            b.setCompoundDrawablePadding(dp(8));
        }
        GradientDrawable bg = kind == 0 ? Px.orange(dp(16)) : kind == 1 ? Px.round(Px.DARK, dp(16)) : Px.stroke(Color.WHITE, dp(16), dp(1), Px.LINE2);
        b.setBackground(U.ripple(bg, 0x33FFFFFF));
        if (kind != 2) Px.lift(b, 6);
        return b;
    }

    /** Wrap a button so the inner compound drawable sits next to the text (centred). */
    View centered(TextView b) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(b.getBackground());
        f.setElevation(b.getElevation());
        b.setBackground(null);
        b.setElevation(0);
        f.setClickable(false);
        f.addView(b, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        f.setMinimumHeight(dp(52));
        return f;
    }

    /** Button pinned to the bottom of the screen (detail pages). */
    void bottomButton(View b) {
        LinearLayout box = U.col(this);
        box.setPadding(dp(16), dp(24), dp(16), dp(20));
        GradientDrawable fade = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0x00FAFAF8, 0xF2FAFAF8, Px.BG});
        box.setBackground(fade);
        box.addView(b, new LinearLayout.LayoutParams(-1, dp(52)));
        content.addView(box, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
    }

    /** Small action button (Call / WhatsApp) used inside cards. */
    TextView mini(String label, String icon, int fg, int bg, boolean outline) {
        TextView b = ctx(label, 13, fg, Px.SEMI, dp(8));
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setMinHeight(dp(40));
        Px.Ico d = new Px.Ico(icon, fg, 2f);
        d.setBounds(0, 0, dp(16), dp(16));
        b.setCompoundDrawables(d, null, null, null);
        b.setCompoundDrawablePadding(dp(6));
        b.setBackground(U.ripple(outline ? Px.stroke(Color.WHITE, dp(12), dp(1), Px.LINE2) : Px.round(bg, dp(12)), 0x22EF7B10));
        return b;
    }

    /** Equal-width row of views. */
    LinearLayout evenRow(View... vs) {
        LinearLayout r = U.row(this);
        for (int i = 0; i < vs.length; i++) {
            if (i > 0) r.addView(new View(this), new LinearLayout.LayoutParams(dp(8), 1));
            FrameLayout f = new FrameLayout(this);
            f.addView(vs[i], new FrameLayout.LayoutParams(-1, -2, Gravity.CENTER));
            r.addView(f, w(1));
        }
        return r;
    }

    /** KPI tile: icon, value, label. */
    LinearLayout kpi(String icon, int fg, int bg, String value, String label, int valueColor, View.OnClickListener l) {
        LinearLayout k = U.col(this);
        k.setBackground(U.ripple(Px.stroke(Color.WHITE, dp(16), dp(1), Px.LINE), 0x14EF7B10));

        k.setPadding(dp(12), dp(12), dp(12), dp(12));
        if (icon != null) {
            LinearLayout top = U.row(this);
            top.addView(iconTile(icon, fg, bg, 28, 9, 16));
            top.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
            if (l != null) top.addView(Px.icon(this, "right", Px.INK3, 16));
            k.addView(top);
        }
        TextView v = one(num(value, 17, valueColor));
        k.addView(v, m(0, icon != null ? 8 : 0, 0, 0));
        k.addView(one(s12(label)));
        if (l != null) k.setOnClickListener(l);
        return k;
    }

    /** Simple label/value KPI (no icon). */
    LinearLayout stat(String label, String value, int color) {
        LinearLayout k = U.col(this);
        k.setBackground(Px.stroke(Color.WHITE, dp(16), dp(1), Px.LINE));

        k.setPadding(dp(12), dp(12), dp(12), dp(12));
        k.addView(one(s12(label)));
        k.addView(one(num(value, 17, color)), m(0, 4, 0, 0));
        return k;
    }

    /** Soft orange note box (for example: Firebase daily limit used up). */
    View notice(String s) {
        TextView t = tx(s, 13, Px.OR_TXT, Px.MED);
        t.setPadding(dp(14), dp(12), dp(14), dp(12));
        t.setBackground(Px.round(Px.OR_SOFT, dp(14)));
        return t;
    }

    void empty(LinearLayout col, String s) {
        TextView e = s12(s);
        e.setGravity(Gravity.CENTER);
        e.setPadding(dp(16), dp(32), dp(16), dp(32));
        col.addView(e);
    }

    void hideKeyboard() {
        View f = getCurrentFocus();
        if (f != null) ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(f.getWindowToken(), 0);
    }

    void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }

    // ---------------- money + data helpers ----------------

    boolean showMoney() { return prefs.getBoolean("show_money", false); }

    void toggleMoney() { prefs.edit().putBoolean("show_money", !showMoney()).apply(); redraw(); }

    String amt(double v) { return showMoney() ? StaffData.money(v) : "₹ ••••"; }

    /** Short lakh format: ₹4.86L, ₹96,000. */
    String lakh(double v) {
        if (!showMoney()) return "₹ ••••";
        double a = Math.abs(v);
        String s;
        if (a >= 1e7) s = trim(a / 1e7) + "Cr";
        else if (a >= 1e5) s = trim(a / 1e5) + "L";
        else return (v < 0 ? "−" : "") + StaffData.money(a);
        return (v < 0 ? "−₹" : "₹") + s;
    }

    static String trim(double v) {
        String s = String.format(Locale.US, "%.2f", v);
        while (s.contains(".") && (s.endsWith("0") || s.endsWith("."))) s = s.substring(0, s.length() - 1);
        return s;
    }

    static String cap(String s) {
        if (s == null) return "";
        StringBuilder b = new StringBuilder();
        boolean up = true;
        for (char c : s.toCharArray()) {
            b.append(up ? Character.toUpperCase(c) : c);
            up = c == ' ' || c == '-' || c == '(';
        }
        return b.toString();
    }

    static int pax(JSONObject b) {
        int m = (int) Math.round(StaffData.num(b, "membersCount"));
        if (m > 0) return m;
        JSONArray a = b.optJSONArray("members");
        if (a != null && a.length() > 0) return a.length();
        return (int) Math.round(StaffData.num(b, "adultsCount") + StaffData.num(b, "kidsCount"));
    }

    static long daysTo(String ymd) {
        try {
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US);
            long a = f.parse(StaffData.today()).getTime(), b = f.parse(ymd.substring(0, 10)).getTime();
            return Math.round((b - a) / 86400000.0);
        } catch (Throwable t) { return 0; }
    }

    static String plusDays(int n) {
        java.util.Calendar c = java.util.Calendar.getInstance();
        c.add(java.util.Calendar.DAY_OF_MONTH, n);
        return new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.getTime());
    }

    static JSONObject fresh(String coll, JSONObject old) {
        String id = StaffData.str(old, "_id");
        for (JSONObject o : StaffData.get(coll)) if (id.equals(StaffData.str(o, "_id"))) return o;
        return old;
    }

    static String shortDest(String d) {
        int i = d.indexOf('(');
        return cap((i > 0 ? d.substring(0, i) : d).trim());
    }

    /** Batch photo, the same one for the same date every time. */
    static String batchPhoto(JSONObject b) {
        String id = b == null ? "" : StaffData.str(b, "_id");
        return Px.PICS[Math.abs(id.hashCode()) % Px.PICS.length];
    }

    // ---------------- writes ----------------

    interface Work { void run() throws Exception; }

    void save(String busy, final Work w, final Runnable after) { save(busy, StaffData.WRITE_COLLS, w, after); }

    /** colls = the lists this save changes; only those are read again afterwards (saves Firebase reads). */
    void save(final String busy, final String[] colls, final Work w, final Runnable after) {
        final android.app.ProgressDialog pd = android.app.ProgressDialog.show(getActivity(), null, busy, true, false);
        new Thread(new Runnable() {
            public void run() {
                String err = null;
                java.util.List<String> touched = new java.util.ArrayList<String>();
                StaffWrite.TOUCHED.set(touched);
                try { w.run(); } catch (Throwable t) { err = String.valueOf(t.getMessage()); }
                finally { StaffWrite.TOUCHED.remove(); }
                // read back only the saved documents; whole lists only if that is not possible
                if (err == null && !StaffData.refreshDocs(StaffKit.this, touched) && !StaffData.quotaBlocked()) {
                    try { StaffData.refresh(StaffKit.this, colls); } catch (Throwable ignored) {}
                }
                final String e = err;
                ui.post(new Runnable() {
                    public void run() {
                        try { pd.dismiss(); } catch (Throwable ignored) {}
                        if (isFinishing()) return;
                        if (e != null) { toast("Could not save: " + e); return; }
                        success(busy.startsWith("Saving payment") ? "Payment saved" : busy.startsWith("Saving booking") ? "Booking saved"
                                : busy.startsWith("Saving inquiry") || busy.startsWith("Saving lead") ? "Lead saved" : "Saved");
                        if (after != null) after.run(); else redraw();
                    }
                });
            }
        }).start();
    }

    void backFresh() { if (!stack.isEmpty()) show(stack.remove(stack.size() - 1)); else redraw(); }

    String updatedText() {
        if (loading) return "Updating...";
        if (StaffData.quotaBlocked()) return "Firebase limit reached · fresh data after " + StaffData.resetTime();
        if (StaffData.loadedAt == 0) return "";
        long min = (System.currentTimeMillis() - StaffData.loadedAt) / 60000;
        return "From Sanzari Accounts · " + (min < 1 ? "just now" : min < 60 ? min + " min ago" : (min / 60) + " h ago");
    }

    /** Simple text-input dialog. */
    void ask(String title, String hint, String value, int type, final Pick done) {
        final android.widget.EditText e = new android.widget.EditText(this);
        e.setHint(hint);
        e.setText(value);
        e.setInputType(type);
        e.setTypeface(Px.REG);
        FrameLayout f = new FrameLayout(this);
        f.setPadding(dp(20), dp(8), dp(20), 0);
        f.addView(e);
        new android.app.AlertDialog.Builder(getActivity()).setTitle(title).setView(f)
                .setPositiveButton("OK", new android.content.DialogInterface.OnClickListener() {
                    public void onClick(android.content.DialogInterface d, int w) { done.pick(e.getText().toString().trim()); }
                }).setNegativeButton("Cancel", null).show();
    }

    void choose(String title, final String[] items, final Pick done) {
        new android.app.AlertDialog.Builder(getActivity()).setTitle(title)
                .setItems(items, new android.content.DialogInterface.OnClickListener() {
                    public void onClick(android.content.DialogInterface d, int which) { done.pick(items[which]); }
                }).setNegativeButton("Cancel", null).show();
    }

    // ---------------- bottom sheet ----------------

    /** Last sheet built (screenshots in tests). */
    View lastSheet;

    /** Shows content in a white bottom sheet with a grab handle. */
    android.app.Dialog sheet(View content) {
        final android.app.Dialog d = new android.app.Dialog(getActivity());
        d.requestWindowFeature(android.view.Window.FEATURE_NO_TITLE);
        ScrollView sv = new ScrollView(this);
        sv.addView(sheetBox(content));
        d.setContentView(sv);
        android.view.Window w = d.getWindow();
        if (w != null) {
            w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(0));
            w.setLayout(-1, -2);
            w.setGravity(Gravity.BOTTOM);
            w.addFlags(android.view.WindowManager.LayoutParams.FLAG_DIM_BEHIND);
            w.setDimAmount(0.5f);
        }
        if (Px.ANIM) {
            pressable(content);
            if (w != null) w.setWindowAnimations(android.R.style.Animation_InputMethod);   // slides up from the bottom
        }
        d.show();
        return d;
    }

    LinearLayout sheetBox(View content) {
        LinearLayout box = U.col(this);
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.WHITE);
        float r = dp(24);
        g.setCornerRadii(new float[]{r, r, r, r, 0, 0, 0, 0});
        box.setBackground(g);
        box.setPadding(dp(16), dp(8), dp(16), dp(24));
        View h = new View(this);
        h.setBackground(Px.round(0xFFDDD9D2, dp(2)));
        LinearLayout.LayoutParams hl = new LinearLayout.LayoutParams(dp(36), dp(4));
        hl.gravity = Gravity.CENTER_HORIZONTAL;
        hl.bottomMargin = dp(16);
        box.addView(h, hl);
        box.addView(content, new LinearLayout.LayoutParams(-1, -2));
        lastSheet = box;
        return box;
    }

    /** Sheet option: coloured icon tile, title, small line, chevron. */
    View optionRow(String icon, int fg, int bg, String title, String sub, View.OnClickListener l) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(dp(4), dp(8), dp(4), dp(8));
        r.addView(iconTile(icon, fg, bg, 44, 14, 22));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        t.addView(tx(title, 15, Px.INK, Px.SEMI));
        if (sub != null && sub.length() > 0) t.addView(tx(sub, 12, Px.INK3, Px.REG));
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(Px.icon(this, "right", Px.INK3, 18), new LinearLayout.LayoutParams(dp(18), dp(18)));
        r.setBackground(U.ripple(Px.round(Color.WHITE, dp(14)), 0x14000000));
        r.setClickable(true);
        r.setOnClickListener(l);
        return r;
    }

    /** Small "selected" tick badge for preview pickers. */
    View tick() {
        FrameLayout f = iconTile("check", Color.WHITE, Px.OR, 24, 12, 14);
        return f;
    }

    void share(String text) {
        android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(android.content.Intent.EXTRA_TEXT, text);
        try { startActivity(android.content.Intent.createChooser(i, "Share")); } catch (Throwable t) { toast("Could not share"); }
    }

    ViewGroup.LayoutParams fill() { return new FrameLayout.LayoutParams(-1, -1); }

    // ---------------- skeleton loading ----------------

    View bone(int hDp, int rDp) {
        View v = new View(this);
        v.setBackground(Px.round(0xFFEDEAE4, dp(rDp)));
        v.setLayoutParams(new LinearLayout.LayoutParams(-1, dp(hDp)));
        return v;
    }

    View boneRow() {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(12));
        View a = new View(this);
        a.setBackground(Px.round(0xFFEDEAE4, dp(20)));
        r.addView(a, new LinearLayout.LayoutParams(dp(40), dp(40)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(24), 0);
        View l1 = new View(this); l1.setBackground(Px.round(0xFFEDEAE4, dp(6)));
        View l2 = new View(this); l2.setBackground(Px.round(0xFFF2F0EC, dp(6)));
        t.addView(l1, new LinearLayout.LayoutParams(-1, dp(14)));
        LinearLayout.LayoutParams p2 = new LinearLayout.LayoutParams(dp(140), dp(11));
        p2.topMargin = dp(8);
        t.addView(l2, p2);
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        View v = new View(this); v.setBackground(Px.round(0xFFEDEAE4, dp(6)));
        r.addView(v, new LinearLayout.LayoutParams(dp(56), dp(16)));
        return r;
    }

    /** Grey placeholder blocks that gently pulse while data loads. kind 0 = home, 1 = list. */
    void skeleton(LinearLayout col, int kind) {
        LinearLayout sk = U.col(this);
        if (kind == 0) {
            sk.addView(bone(236, 24));
            LinearLayout.LayoutParams cl = new LinearLayout.LayoutParams(-1, dp(150));
            cl.topMargin = dp(12);
            sk.addView(bone(150, 20), cl);
            LinearLayout k = U.row(this);
            for (int i = 0; i < 3; i++) {
                if (i > 0) k.addView(new View(this), new LinearLayout.LayoutParams(dp(8), 1));
                k.addView(bone(96, 16), new LinearLayout.LayoutParams(0, dp(96), 1));
            }
            sk.addView(k, m(0, 8, 0, 8));
        } else {
            LinearLayout ch = U.row(this);
            for (int i = 0; i < 4; i++) {
                View c = new View(this);
                c.setBackground(Px.round(0xFFEDEAE4, dp(18)));
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(i == 0 ? 96 : 76), dp(36));
                lp.rightMargin = dp(8);
                ch.addView(c, lp);
            }
            sk.addView(ch, m(0, 4, 0, 8));
        }
        for (int i = 0; i < 6; i++) sk.addView(boneRow());
        col.addView(sk);
        if (Px.ANIM) {
            android.animation.ObjectAnimator a = android.animation.ObjectAnimator.ofFloat(sk, "alpha", 1f, 0.45f);
            a.setDuration(750);
            a.setRepeatMode(android.animation.ValueAnimator.REVERSE);
            a.setRepeatCount(android.animation.ValueAnimator.INFINITE);
            a.start();
        }
    }

    // ---------------- version + update check ----------------

    String appVersion() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Throwable t) { return "1"; }
    }

    View versionRow() {
        LinearLayout r = U.col(this);
        r.setGravity(Gravity.CENTER);
        r.setPadding(0, dp(16), 0, dp(8));
        TextView a = tx("Version " + appVersion() + " · Update " + bundleVersion(), 12, Px.INK3, Px.MED);
        a.setGravity(Gravity.CENTER);
        r.addView(a, new LinearLayout.LayoutParams(-1, -2));
        TextView b = tx("Check for updates", 13, Px.OR_TXT, Px.SEMI);
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(16), dp(10), dp(16), dp(10));
        b.setBackground(U.ripple(Px.round(Px.OR_SOFT, dp(18)), 0x22EF7B10));
        LinearLayout.LayoutParams bl = new LinearLayout.LayoutParams(-2, -2);
        bl.gravity = Gravity.CENTER_HORIZONTAL;
        bl.topMargin = dp(8);
        r.addView(b, bl);
        b.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { checkUpdates(true); } });
        return r;
    }

    void checkUpdates(final boolean loud) {
        if (loud) toast("Checking for updates...");
        checkBundle(new Runnable() {
            public void run() {
                if (isFinishing()) return;
                new android.app.AlertDialog.Builder(getActivity()).setTitle("New update available")
                        .setMessage("The app will reopen with the new version in a second.")
                        .setPositiveButton("Open now", new android.content.DialogInterface.OnClickListener() {
                            public void onClick(android.content.DialogInterface d, int w) { restartApp(); }
                        }).setNegativeButton("Later", null).show();
            }
        }, loud ? new Runnable() { public void run() { toast("You are on the latest version (update " + bundleVersion() + ")"); } } : null);
    }
}
