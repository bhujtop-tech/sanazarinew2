package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;
import android.app.DatePickerDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.InputMethodManager;
import android.widget.ArrayAdapter;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.GridLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.List;

public class MainScreen extends Screen {
    static final String[] TAB_LABELS = {"Home", "Tours", "My Trip", "Contact"};
    static final int[] TAB_ICONS = {R.drawable.ic_home, R.drawable.ic_explore, R.drawable.ic_bag, R.drawable.ic_call};

    final Handler ui = new Handler(Looper.getMainLooper());
    FrameLayout content, root, drawer;
    FrameLayout bellBtn;
    LinearLayout topBar;
    View[] pages = new View[4];
    LinearLayout[] tabViews = new LinearLayout[4];
    int current = -1;
    long lastBack;

    // packages from Firestore, shared by Home and Tours
    List<Fire.Pkg> packages;
    boolean pkgLoading, pkgFailed;
    final List<Runnable> pkgListeners = new ArrayList<Runnable>();

    // hero slideshow + countdowns
    final List<Runnable> tickers = new ArrayList<Runnable>();
    final List<Runnable> tripTickers = new ArrayList<Runnable>();
    final Runnable tick = new Runnable() {
        public void run() {
            for (Runnable r : tickers) r.run();
            for (Runnable r : tripTickers) r.run();
            ui.postDelayed(this, 1000);
        }
    };

    SharedPreferences prefs;

    @Override
    public void onCreate(Bundle state) {
        getActivity().setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        prefs = getSharedPreferences("sanzari", MODE_PRIVATE);
        Live.applyCached(this);
        Ga.bundle = bundleVersion();
        Ga.event(this, "app_open", "has_trip", prefs.getString("trip_date", "").length() > 0 ? "yes" : "no");
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));

        root = new FrameLayout(this);
        root.setBackgroundColor(U.BG);
        content = new FrameLayout(this);
        root.addView(content, new FrameLayout.LayoutParams(-1, -1));
        // floating glass tab bar over the content
        FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(-1, dp(66));
        bp.gravity = Gravity.BOTTOM;
        bp.setMargins(dp(16), 0, dp(16), dp(14));
        root.addView(buildTabBar(), bp);
        setContentView(root);
        getWindow().setNavigationBarColor(U.BG);

        loadPackages();
        Plus.loadSeats(this, new Runnable() { public void run() { refreshDepartures(); } });
        Plus.loadNotes(this, new Runnable() { public void run() { refreshBell(); } });
        int start = state != null ? state.getInt("tab", 0) : 0;
        if (getIntent() != null && getIntent().getIntExtra("tab", -1) >= 0) start = getIntent().getIntExtra("tab", 0);
        show(start);

        // live content + update check
        adminChip = Live.prefs(this).getLong("admin_until", 0) > System.currentTimeMillis();
        Live.refresh(this, new Runnable() { public void run() { rebuildPages(); } });
        Live.checkForUpdate(this, false);
        checkBundle(new Runnable() { public void run() { askRestart(); } }, null);
    }

    /** A new app design/code bundle was downloaded: offer to open it now. */
    void askRestart() {
        if (isFinishing()) return;
        new android.app.AlertDialog.Builder(getActivity())
                .setTitle(L.t("App update ready ✨"))
                .setMessage(L.t("Naya update download ho gaya hai. Abhi dekhna hai?"))
                .setPositiveButton(L.t("Haan, abhi"), new android.content.DialogInterface.OnClickListener() {
                    public void onClick(android.content.DialogInterface d, int w) { restartApp(); }
                })
                .setNegativeButton(L.t("Baad me"), null)
                .show();
    }

    void checkUpdatesNow() {
        Toast.makeText(this, L.t("Update check ho raha hai…"), Toast.LENGTH_SHORT).show();
        checkBundle(new Runnable() { public void run() { askRestart(); } },
                new Runnable() { public void run() { Live.checkForUpdate(MainScreen.this, true); } });
    }

    /** New content arrived: rebuild screens in place, keep the open tab. */
    void rebuildPages() {
        tickers.clear();
        tripTickers.clear();
        pkgListeners.clear();
        for (int i = 0; i < pages.length; i++) {
            if (pages[i] != null) content.removeView(pages[i]);
            pages[i] = null;
        }
        int c = current;
        current = -1;
        show(c < 0 ? 0 : c);
    }

    @Override public void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); out.putInt("tab", current); }
    long lastRefresh = System.currentTimeMillis();
    boolean adminChip;

    @Override public void onResume() {
        super.onResume();
        ui.removeCallbacks(tick);
        ui.post(tick);
        if (current >= 0) Ga.screen(this, TAB_LABELS[current]);
        // back from the admin panel or the background: show admin edits and the Admin chip
        boolean admin = Live.prefs(this).getLong("admin_until", 0) > System.currentTimeMillis();
        if (admin != adminChip) { adminChip = admin; rebuildPages(); }
        refreshBell();
        if (U.play()) Live.checkForUpdate(this, false); // Play build: keep reminding old versions to update (throttled inside)
        if (System.currentTimeMillis() - lastRefresh > 60000) {
            lastRefresh = System.currentTimeMillis();
            Live.refresh(this, new Runnable() { public void run() { rebuildPages(); } });
        }
    }
    @Override public void onPause() { super.onPause(); ui.removeCallbacks(tick); Ga.flush(); }

    @Override
    public void onBackPressed() {
        if (drawer != null) { closeDrawer(); return; }
        if (current != 0) { show(0); return; }
        long now = System.currentTimeMillis();
        if (now - lastBack < 2000) { super.onBackPressed(); return; }
        lastBack = now;
        Toast.makeText(this, L.t("Bahar jaane ke liye dobara Back dabayein"), Toast.LENGTH_SHORT).show();
    }

    int dp(float v) { return U.dp(this, v); }

    // ---------------- tabs ----------------

    View buildTabBar() {
        LinearLayout bar = U.row(this);
        android.graphics.drawable.GradientDrawable glass = U.roundStroke(0xE8FFFFFF, dp(33), dp(1), 0x26035E43);
        bar.setBackground(glass);
        bar.setElevation(dp(14));
        bar.setPadding(dp(7), dp(7), dp(7), dp(7));
        android.animation.LayoutTransition lt = new android.animation.LayoutTransition();
        lt.enableTransitionType(android.animation.LayoutTransition.CHANGING);
        lt.setDuration(220);
        bar.setLayoutTransition(lt);
        for (int i = 0; i < 4; i++) {
            final int idx = i;
            LinearLayout t = U.row(this);
            t.setGravity(Gravity.CENTER);
            t.setPadding(dp(10), 0, dp(10), 0);
            android.animation.LayoutTransition tl = new android.animation.LayoutTransition();
            tl.enableTransitionType(android.animation.LayoutTransition.CHANGING);
            tl.setDuration(220);
            t.setLayoutTransition(tl);
            ImageView ic = U.icon(this, TAB_ICONS[i], U.MUTED, 23);
            t.addView(ic);
            TextView l = U.text(this, TAB_LABELS[i], 13.5f, Color.WHITE, U.BOLD);
            l.setPadding(dp(7), 0, 0, 0);
            l.setSingleLine(true);
            l.setVisibility(View.GONE);
            t.addView(l);
            t.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { show(idx); } });
            tabViews[i] = t;
            bar.addView(t, new LinearLayout.LayoutParams(0, -1, 1));
        }
        return bar;
    }

    void show(int idx) {
        if (idx == current) {
            View p = pages[idx];
            ScrollView sv = PullRefresh.scrollOf(p);
            if (sv != null) sv.smoothScrollTo(0, 0);
            return;
        }
        hideKeyboard();
        current = idx;
        Ga.screen(this, TAB_LABELS[idx]);
        for (int i = 0; i < 4; i++) {
            boolean on = i == idx;
            LinearLayout t = tabViews[i];
            ImageView ic = (ImageView) t.getChildAt(0);
            TextView l = (TextView) t.getChildAt(1);
            t.setBackground(on ? U.round(U.GREEN, dp(26)) : U.ripple(U.round(Color.TRANSPARENT, dp(26)), 0x22035E43));
            t.setElevation(on ? dp(3) : 0);
            ic.setImageTintList(ColorStateList.valueOf(on ? Color.WHITE : 0xFF8A9199));
            l.setVisibility(on ? View.VISIBLE : View.GONE);
            ((LinearLayout.LayoutParams) t.getLayoutParams()).weight = on ? 1.9f : 1f;
            t.requestLayout();
            if (pages[i] != null) pages[i].setVisibility(on ? View.VISIBLE : View.GONE);
        }
        if (pages[idx] == null) {
            View p;
            if (idx == 0) p = buildHome();
            else if (idx == 1) p = buildTours();
            else if (idx == 2) p = buildTrip();
            else p = buildContact();
            if (p instanceof ScrollView) p = new PullRefresh(this, (ScrollView) p, refresher(idx));
            pages[idx] = p;
            content.addView(p, new FrameLayout.LayoutParams(-1, -1));
        }
        View p = pages[idx];
        p.setAlpha(0f);
        p.setTranslationY(dp(8));
        p.animate().alpha(1f).translationY(0).setDuration(200).start();
    }

    /** Pull down on a page: fetch fresh content (My Trip: trip record + tickets/PDF list too). */
    PullRefresh.Listener refresher(final int idx) {
        return new PullRefresh.Listener() {
            public void onRefresh(final Runnable done) {
                Ga.event(MainScreen.this, "pull_refresh", "tab", TAB_LABELS[idx]);
                final String phone = prefs.getString("trip_phone", "");
                new Thread(new Runnable() {
                    public void run() {
                        boolean ok = true;
                        String trip = null, tickets = null;
                        if (idx == 2 && Fire.phone10(phone).length() == 10) {
                            try { trip = Fire.tripRaw(phone); } catch (Throwable t) { ok = false; }
                            try { tickets = Fire.ticketsRaw(phone); } catch (Throwable t) { ok = false; }
                        }
                        final String tr = trip, tk = tickets;
                        final boolean fine = ok;
                        ui.post(new Runnable() {
                            public void run() {
                                if (tk != null) prefs.edit().putString("tickets_cache", tk).apply();
                                if (tr != null) applyTrip(tr, Fire.phone10(phone));
                                if (idx == 2 && tripRoot != null) renderTrip();
                                Live.refresh(MainScreen.this, new Runnable() { public void run() { rebuildPages(); } });
                                refreshBell();
                                Toast.makeText(MainScreen.this, L.t(fine ? "Update ho gaya" : "Internet check karke dobara try karo."), Toast.LENGTH_SHORT).show();
                                done.run();
                            }
                        });
                    }
                }).start();
            }
        };
    }

    void hideKeyboard() {
        View f = getCurrentFocus();
        if (f != null) ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(f.getWindowToken(), 0);
    }

    ScrollView scroller(LinearLayout inner) {
        ScrollView s = new ScrollView(this);
        s.setFillViewport(true);
        s.setVerticalScrollBarEnabled(false);
        s.setClipToPadding(false);
        inner.setPadding(0, 0, 0, dp(110)); // room for the floating tab bar
        s.addView(inner);
        return s;
    }

    LinearLayout pageHeader(String title, String sub) {
        LinearLayout h = U.col(this);
        h.setPadding(dp(20), dp(24), dp(20), dp(4));
        TextView t = U.h1(this, title);
        t.setTextSize(28);
        h.addView(t);
        if (sub != null) {
            TextView s = U.small(this, sub);
            s.setTextSize(14);
            s.setPadding(0, dp(4), 0, 0);
            h.addView(s);
        }
        return h;
    }

    HorizontalScrollView hscroll(LinearLayout row) {
        HorizontalScrollView h = new HorizontalScrollView(this);
        h.setHorizontalScrollBarEnabled(false);
        h.setClipToPadding(false);
        row.setPadding(dp(20), dp(4), dp(8), dp(12));
        h.addView(row);
        return h;
    }

    // ---------------- HOME ----------------

    View buildHome() {
        LinearLayout c = U.col(this);

        // top bar: menu, logo, language, call, chat, notifications
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(12), dp(14), dp(12), dp(6));
        top.addView(Plus.iconButton(this, new Plus.Menu(U.INK), Color.WHITE, 0, new View.OnClickListener() {
            public void onClick(View v) { openDrawer(); }
        }));
        final ImageView logo = new ImageView(this);
        logo.setAdjustViewBounds(true);
        logo.setScaleType(ImageView.ScaleType.FIT_START);
        Img.load(logo, "asset:logo.png", 600);
        LinearLayout.LayoutParams lgp = new LinearLayout.LayoutParams(0, dp(34), 1);
        lgp.leftMargin = dp(8);
        lgp.rightMargin = dp(6);
        top.addView(logo, lgp);
        // hidden office entry: hold the logo for 5 seconds
        final Runnable openAdmin = new Runnable() {
            public void run() {
                logo.performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS);
                startActivity(screenIntent(AdminScreen.class));
            }
        };
        logo.setOnTouchListener(new View.OnTouchListener() {
            public boolean onTouch(View v, android.view.MotionEvent e) {
                int a = e.getActionMasked();
                if (a == android.view.MotionEvent.ACTION_DOWN) { ui.postDelayed(openAdmin, 5000); return true; }
                if (a == android.view.MotionEvent.ACTION_UP || a == android.view.MotionEvent.ACTION_CANCEL) ui.removeCallbacks(openAdmin);
                return true;
            }
        });
        top.addView(languageToggle());
        top.addView(new View(this), new LinearLayout.LayoutParams(dp(6), 1));
        top.addView(circleAction(R.drawable.ic_call, U.GREEN_LIGHT, U.GREEN, new View.OnClickListener() {
            public void onClick(View v) { U.call(MainScreen.this, U.PHONE_OFFICE); }
        }));
        top.addView(new View(this), new LinearLayout.LayoutParams(dp(6), 1));
        top.addView(circleAction(R.drawable.ic_chat, U.WA, Color.WHITE, new View.OnClickListener() {
            public void onClick(View v) { U.whatsapp(MainScreen.this, U.WA_OFFICE, "Hi Sanzari Tourism, mane tour ni details joiye che."); }
        }));
        top.addView(new View(this), new LinearLayout.LayoutParams(dp(6), 1));
        topBar = top;
        bellBtn = bell();
        top.addView(bellBtn);
        c.addView(top);
        if (Live.prefs(this).getLong("admin_until", 0) > System.currentTimeMillis()) {
            TextView adm = U.chip(this, "🛡  Admin panel  →", U.GOLD_LIGHT, 0xFF92400E);
            adm.setTypeface(U.BOLD);
            adm.setPadding(dp(14), dp(7), dp(14), dp(7));
            adm.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { startActivity(screenIntent(AdminScreen.class)); }
            });
            c.addView(adm, U.lpm(this, -2, -2, 20, 6, 0, 0));
        }
        TextView big = U.h1(this, "Kahan ghoomne chalein?");
        big.setTextSize(26);
        big.setPadding(dp(20), dp(10), dp(20), dp(14));
        c.addView(big);

        if (Data.BANNER_TEXT.length() > 0) c.addView(banner());
        c.addView(heroCard());
        c.addView(quickActions());
        c.addView(travelTiles());

        // departures
        c.addView(U.section(this, "Agle group departures", "Bhuj se Kashmir. Date chuno aur WhatsApp pe seat book karo."));
        LinearLayout deps = U.row(this);
        homeDeps = deps;
        List<String> up = Data.upcoming();
        if (up.isEmpty()) {
            TextView t = U.body(this, "Naye group dates jald aa rahe hain. WhatsApp karke pooch lo.");
            deps.addView(t);
        }
        for (final String iso : up) deps.addView(departureCard(iso));
        c.addView(hscroll(deps));

        // route
        c.addView(U.section(this, "9 din, 15 jagah", "Kashmir Group Tour ka poora route"));
        LinearLayout route = U.row(this);
        for (int i = 0; i < Data.ROUTE.length; i++) route.addView(routeCard(i));
        c.addView(hscroll(route));

        // packages from Firestore
        final LinearLayout pkSection = U.col(this);
        c.addView(pkSection);
        onPackages(new Runnable() {
            public void run() {
                pkSection.removeAllViews();
                if (packages == null || packages.isEmpty()) return;
                pkSection.addView(U.section(MainScreen.this, "Aur packages", "Private aur family tours"));
                LinearLayout row = U.row(MainScreen.this);
                int n = 0;
                for (Fire.Pkg p : packages) { if (n++ >= 8) break; row.addView(packageCardSmall(p)); }
                pkSection.addView(hscroll(row));
            }
        });

        // feedback videos
        c.addView(U.section(this, "Guests kya kehte hain", "Hamare Kashmir group ke asli guests"));
        LinearLayout vids = U.row(this);
        for (String[] f : Data.FEEDBACK) vids.addView(videoCard(f));
        c.addView(hscroll(vids));

        // trust
        c.addView(U.section(this, "Kyun Sanzari?", null));
        LinearLayout trust = U.row(this);
        trust.setPadding(dp(14), 0, dp(14), 0);
        trust.addView(trustCard(R.drawable.ic_star, "Since 1990", "35+ saal ka bharosa"), new LinearLayout.LayoutParams(0, -1, 1));
        trust.addView(trustCard(R.drawable.ic_shield, "Family safe", "Poora group saath"), new LinearLayout.LayoutParams(0, -1, 1));
        trust.addView(trustCard(R.drawable.ic_place, "Bhuj office", "Milne aa sakte ho"), new LinearLayout.LayoutParams(0, -1, 1));
        c.addView(trust);

        c.addView(brandFooter());
        return scroller(c);
    }

    View banner() {
        LinearLayout b = U.row(this);
        b.setBackground(U.ripple(U.round(U.GOLD_LIGHT, U.dp(this, 16)), 0x22E0A526));
        b.setPadding(dp(14), dp(12), dp(14), dp(12));
        b.addView(U.icon(this, R.drawable.ic_star, U.GOLD, 20));
        TextView t = U.text(this, Data.BANNER_TEXT, 14, 0xFF78350F, U.BOLD);
        t.setPadding(dp(10), 0, 0, 0);
        b.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        if (Data.BANNER_LINK.length() > 0) {
            b.addView(U.text(this, "→", 18, 0xFF78350F, U.BOLD));
            b.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { U.open(MainScreen.this, Data.BANNER_LINK); }
            });
        }
        b.setLayoutParams(U.lpm(this, -1, -2, 16, 0, 16, 14));
        return b;
    }

    /** Small EN / ગુ / Hi switch in the Home top bar, next to the call button. */
    View languageToggle() {
        LinearLayout bar = U.row(this);
        bar.setBackground(U.round(0xFFE9EDEB, dp(18)));
        bar.setPadding(dp(3), dp(3), dp(3), dp(3));
        String[] names = {"EN", "ગુ", "Hi"};
        for (int i = 0; i < 3; i++) {
            final int lang = i;
            boolean on = L.lang == i;
            TextView t = U.text(this, names[i], 12.5f, on ? Color.WHITE : 0xFF4B5563, U.BOLD);
            t.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 12.5f);
            t.setGravity(Gravity.CENTER);
            t.setSingleLine(true);
            t.setIncludeFontPadding(false);
            t.setBackground(on ? U.round(U.GREEN, dp(15)) : U.ripple(U.round(Color.TRANSPARENT, dp(15)), 0x22035E43));
            t.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { setLanguage(lang); }
            });
            bar.addView(t, new LinearLayout.LayoutParams(dp(28), dp(28)));
        }
        return bar;
    }

    void setLanguage(int lang) {
        if (lang == L.lang) return;
        L.set(this, lang);
        String code = lang == 1 ? "gu" : lang == 2 ? "hi" : "en";
        Ga.event(this, "language_change", "language", code);
        Ga.user(this, "app_language", code);
        for (int i = 0; i < tabViews.length; i++) {
            TextView l = (TextView) tabViews[i].getChildAt(1);
            String s = L.t(TAB_LABELS[i]);
            l.setText(s);
            l.setTypeface(L.face(this, s, U.BOLD));
        }
        rebuildPages();
    }

    View circleAction(int icon, int bg, int fg, View.OnClickListener l) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.ripple(U.round(bg, dp(22)), 0x33000000));
        ImageView iv = U.icon(this, icon, fg, 22);
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(22), dp(22));
        p.gravity = Gravity.CENTER;
        f.addView(iv, p);
        f.setOnClickListener(l);
        f.setLayoutParams(new LinearLayout.LayoutParams(dp(38), dp(38)));
        return f;
    }

    View heroCard() {
        FrameLayout f = new FrameLayout(this);
        LinearLayout.LayoutParams lp = U.lpm(this, -1, dp(470), 16, 0, 16, 0);
        f.setLayoutParams(lp);
        f.setBackground(U.round(U.GREEN_DARK, dp(28)));
        f.setElevation(dp(4));
        U.clip(f, dp(28));

        final ImageView a = new ImageView(this), b = new ImageView(this);
        a.setScaleType(ImageView.ScaleType.CENTER_CROP);
        b.setScaleType(ImageView.ScaleType.CENTER_CROP);
        final FrameLayout imgs = new FrameLayout(this);
        imgs.addView(a, new FrameLayout.LayoutParams(-1, -1));
        imgs.addView(b, new FrameLayout.LayoutParams(-1, -1));
        f.addView(imgs, new FrameLayout.LayoutParams(-1, -1));
        Img.load(a, Data.HERO[0], 1100);
        b.setAlpha(0f);
        f.addView(U.scrim(this));

        // top chips
        LinearLayout chips = U.row(this);
        chips.setPadding(dp(16), dp(16), dp(16), 0);
        chips.addView(U.chip(this, "❄  Winter 2026", 0xCCFFFFFF, U.INK));
        View s = new View(this);
        chips.addView(s, new LinearLayout.LayoutParams(0, 1, 1));
        final TextView place = U.chip(this, "📍 " + L.t(Data.HERO_CAPTION[0]), 0x66000000, Color.WHITE);
        chips.addView(place);
        FrameLayout.LayoutParams cp = new FrameLayout.LayoutParams(-1, -2);
        cp.gravity = Gravity.TOP;
        f.addView(chips, cp);

        LinearLayout bottom = U.col(this);
        bottom.setPadding(dp(20), dp(20), dp(20), dp(20));
        TextView kicker = U.text(this, Data.HERO_KICKER, 12, U.GOLD, U.BOLD);
        kicker.setLetterSpacing(0.08f);
        bottom.addView(kicker);
        TextView title = U.text(this, Data.HERO_TITLE, 28, Color.WHITE, U.BOLD);
        title.setPadding(0, dp(6), 0, 0);
        bottom.addView(title);
        TextView sub = U.text(this, Data.HERO_SUB, 14, 0xE6FFFFFF, U.REGULAR);
        sub.setPadding(0, dp(4), 0, dp(14));
        bottom.addView(sub);
        U.shadow(kicker); U.shadow(title); U.shadow(sub);

        // countdown
        final List<String> up = Data.upcoming();
        if (!up.isEmpty()) {
            final Date target = Data.parse(up.get(0));
            TextView next = U.text(this, L.f("Agla group: %s · bas itna time baaki", Data.pretty(up.get(0))), 12.5f, 0xCCFFFFFF, U.MEDIUM);
            bottom.addView(next);
            LinearLayout cd = countdownRow(target, true, tickers);
            cd.setPadding(0, dp(8), 0, dp(16));
            bottom.addView(cd);
        }

        LinearLayout btns = U.row(this);
        TextView book = U.button(this, "Seat book karo", U.WA, Color.WHITE, R.drawable.ic_chat);
        book.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                U.whatsapp(MainScreen.this, U.WA_OFFICE, Data.BOOK_MESSAGE);
            }
        });
        btns.addView(book, new LinearLayout.LayoutParams(0, -2, 1.2f));
        View g = new View(this);
        btns.addView(g, new LinearLayout.LayoutParams(dp(10), 1));
        TextView det = U.button(this, L.f("%s se", Data.PRICE_FROM), Color.WHITE, U.INK, 0);
        det.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { startActivity(screenIntent(KashmirScreen.class)); }
        });
        btns.addView(det, new LinearLayout.LayoutParams(0, -2, 1));
        bottom.addView(btns);

        FrameLayout.LayoutParams bpl = new FrameLayout.LayoutParams(-1, -2);
        bpl.gravity = Gravity.BOTTOM;
        f.addView(bottom, bpl);

        f.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { startActivity(screenIntent(KashmirScreen.class)); }
        });

        // crossfade slideshow every 4 s
        final int[] state = {0, 0}; // slide index, seconds
        tickers.add(new Runnable() {
            public void run() {
                if (++state[1] % 4 != 0) return;
                state[0] = (state[0] + 1) % Data.HERO.length;
                final ImageView front = b.getAlpha() > 0.5f ? b : a;
                final ImageView back = front == a ? b : a;
                Img.load(back, Data.HERO[state[0]], 1100);
                back.animate().cancel();
                back.setAlpha(0f);
                imgs.bringChildToFront(back);
                back.animate().alpha(1f).setDuration(900).withEndAction(new Runnable() {
                    public void run() { front.setAlpha(0f); }
                }).start();
                place.setText("📍 " + L.t(Data.HERO_CAPTION[state[0]]));
            }
        });
        return f;
    }

    static final String[][] SERVICES = {
            {BookingScreen.CUSTOM, "Custom Package"}, {BookingScreen.CAB, "Cab/Bus"},
            {BookingScreen.HOTEL, "Hotel Book"}, {BookingScreen.TICKET, "Train/Flight"}};

    /** Booking services row (same as the website app): each opens a booking form. */
    View quickActions() {
        LinearLayout row = U.row(this);
        row.setPadding(dp(12), dp(16), dp(12), 0);
        for (final String[] sv : SERVICES) {
            row.addView(serviceTile(sv[0], sv[1], 58), new LinearLayout.LayoutParams(0, -2, 1));
        }
        return row;
    }

    /** Compact service button for the side menu: icon + label in a soft tile. */
    View serviceChip(final String type, String label) {
        LinearLayout c = U.row(this);
        c.setGravity(Gravity.CENTER_VERTICAL);
        c.setBackground(U.ripple(U.round(0xFFF4F6F3, dp(14)), 0x22035E43));
        c.setPadding(dp(10), dp(10), dp(8), dp(10));
        FrameLayout box = new FrameLayout(this);
        box.setBackground(U.round(Color.WHITE, dp(10)));
        View iv = BookingScreen.serviceIcon(this, type, BRAND_GREEN);
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(18), dp(18));
        p.gravity = Gravity.CENTER;
        box.addView(iv, p);
        c.addView(box, new LinearLayout.LayoutParams(dp(32), dp(32)));
        TextView t = U.text(this, label, 12, U.INK, U.BOLD);
        t.setMaxLines(2);
        t.setLineSpacing(0, 1f);
        t.setPadding(dp(8), 0, 0, 0);
        c.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        c.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { closeDrawer(); startActivity(Cab.ENABLED && BookingScreen.CAB.equals(type) ? screenIntent(CabScreen.class) : screenIntent(BookingScreen.class).putExtra("type", type)); }
        });
        return c;
    }

    View serviceTile(final String type, String label, int size) {
        LinearLayout c = U.col(this);
        c.setGravity(Gravity.CENTER_HORIZONTAL);
        c.setPadding(0, dp(6), 0, dp(6));
        c.setBackground(U.ripple(U.round(Color.TRANSPARENT, dp(16)), 0x22000000));
        FrameLayout box = new FrameLayout(this);
        box.setBackground(U.round(Color.WHITE, dp(size * 0.34f)));
        U.soft(box);
        View iv = BookingScreen.serviceIcon(this, type, U.INK);
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(26), dp(26));
        p.gravity = Gravity.CENTER;
        box.addView(iv, p);
        c.addView(box, new LinearLayout.LayoutParams(dp(size), dp(size)));
        TextView t = U.text(this, label, 12, U.INK, U.MEDIUM);
        t.setGravity(Gravity.CENTER);
        t.setSingleLine(true);
        t.setPadding(0, dp(7), 0, 0);
        c.addView(t);
        c.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { closeDrawer(); startActivity(Cab.ENABLED && BookingScreen.CAB.equals(type) ? screenIntent(CabScreen.class) : screenIntent(BookingScreen.class).putExtra("type", type)); }
        });
        return c;
    }

    /** Home row of 3 bright tiles: Kutch bus timetable, Where is my train, PNR check (design A, 2026-12-15). */
    View travelTiles() {
        LinearLayout row = U.row(this);
        row.setPadding(dp(14), dp(18), dp(14), dp(2));
        row.addView(travelTile("🚌", "Kutch Bus Timetable", "Har ST bus ka time", null, new int[]{0xFF047857, 0xFF065F46}, new Runnable() {
            public void run() { startActivity(screenIntent(BusScreen.class)); }
        }), tileW(0));
        row.addView(travelTile("📍", "Where is my train", "Train kahan pahunchi", "LIVE", new int[]{0xFFF59E0B, 0xFFEF7B10}, new Runnable() {
            public void run() { startActivity(screenIntent(TrainScreen.class).putExtra("mode", TrainScreen.WHERE)); }
        }), tileW(10));
        row.addView(travelTile("🎫", "PNR Check", "Seat confirm hui?", null, new int[]{0xFF1E3A8A, 0xFF1D4ED8}, new Runnable() {
            public void run() { startActivity(screenIntent(TrainScreen.class).putExtra("mode", TrainScreen.PNR)); }
        }), tileW(10));
        return row;
    }

    LinearLayout.LayoutParams tileW(int leftDp) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -1, 1);
        lp.leftMargin = dp(leftDp);
        return lp;
    }

    View travelTile(String emoji, String title, String sub, String tag, int[] colors, final Runnable go) {
        FrameLayout f = new FrameLayout(this);
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TL_BR, colors);
        g.setCornerRadius(dp(20));
        f.setBackground(U.ripple(g, 0x33FFFFFF));
        f.setElevation(dp(3));
        f.setMinimumHeight(dp(132));
        LinearLayout c = U.col(this);
        c.setPadding(dp(12), dp(13), dp(10), dp(13));
        TextView e = U.text(this, emoji, 21, Color.WHITE, U.REGULAR);
        e.setGravity(Gravity.CENTER);
        e.setBackground(U.round(0x33FFFFFF, dp(14)));
        c.addView(e, new LinearLayout.LayoutParams(dp(44), dp(44)));
        TextView t = U.text(this, L.t(title), 14.5f, Color.WHITE, U.BOLD);
        t.setPadding(0, dp(11), 0, 0);
        t.setLineSpacing(0, 1.05f);
        c.addView(t);
        TextView s = U.text(this, L.t(sub), 11.5f, 0xDDFFFFFF, U.REGULAR);
        s.setPadding(0, dp(3), 0, 0);
        c.addView(s);
        f.addView(c, new FrameLayout.LayoutParams(-1, -2));
        if (tag != null) {
            TextView b = U.text(this, tag, 9.5f, 0xFFEF7B10, U.BOLD);
            b.setLetterSpacing(0.06f);
            b.setBackground(U.round(Color.WHITE, dp(10)));
            b.setPadding(dp(7), dp(2), dp(7), dp(2));
            FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.END);
            bp.topMargin = dp(9);
            bp.rightMargin = dp(9);
            f.addView(b, bp);
        }
        f.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go.run(); } });
        return f;
    }

    /** Entry to the Kutch ST bus timetable. */
    View busCard() {
        LinearLayout c = U.row(this);
        c.setGravity(Gravity.CENTER_VERTICAL);
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{0xFF047857, U.GREEN_DARK});
        g.setCornerRadius(dp(22));
        c.setBackground(U.ripple(g, 0x33FFFFFF));
        c.setElevation(dp(3));
        c.setPadding(dp(16), dp(16), dp(16), dp(16));
        TextView e = U.text(this, "🚌", 26, Color.WHITE, U.REGULAR);
        e.setGravity(Gravity.CENTER);
        e.setBackground(U.round(0x26FFFFFF, dp(24)));
        c.addView(e, new LinearLayout.LayoutParams(dp(52), dp(52)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(14), 0, dp(8), 0);
        t.addView(U.text(this, "Kutch bus timetable", 17, Color.WHITE, U.BOLD));
        TextView s = U.text(this, "Bhuj, Mandvi, Mundra, Naliya... har ST bus ka time", 13, 0xD9FFFFFF, U.REGULAR);
        s.setPadding(0, dp(2), 0, 0);
        t.addView(s);
        c.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        TextView go = U.text(this, "›", 28, Color.WHITE, U.BOLD);
        c.addView(go);
        c.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { startActivity(screenIntent(BusScreen.class)); }
        });
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 18, 16, 0));
        return c;
    }

    View quick(int icon, String label, int color, View.OnClickListener l) {
        LinearLayout c = U.col(this);
        c.setGravity(Gravity.CENTER_HORIZONTAL);
        c.setPadding(0, dp(6), 0, dp(6));
        c.setBackground(U.ripple(U.round(Color.TRANSPARENT, dp(16)), 0x22000000));
        FrameLayout circle = new FrameLayout(this);
        circle.setBackground(U.round(Color.WHITE, dp(20)));
        U.soft(circle);
        ImageView iv = U.icon(this, icon, color, 24);
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(24), dp(24));
        p.gravity = Gravity.CENTER;
        circle.addView(iv, p);
        c.addView(circle, new LinearLayout.LayoutParams(dp(58), dp(58)));
        TextView t = U.text(this, label, 12.5f, U.INK, U.MEDIUM);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, dp(6), 0, 0);
        c.addView(t);
        c.setOnClickListener(l);
        return c;
    }

    LinearLayout homeDeps;

    /** Seat counts arrived from the CRM: redraw the departure cards. */
    void refreshDepartures() {
        if (homeDeps == null) return;
        List<String> up = Data.upcoming();
        if (up.isEmpty()) return;
        homeDeps.removeAllViews();
        for (String iso : up) homeDeps.addView(departureCard(iso));
    }

    View departureCard(final String iso) {
        Date d = Data.parse(iso);
        int days = Math.max(0, Plus.daysTo(d));
        LinearLayout c = U.col(this);
        c.setBackground(U.ripple(U.round(Color.WHITE, dp(18)), 0x22035E43));
        U.soft(c);
        c.setPadding(dp(14), dp(14), dp(14), dp(14));
        TextView wd = U.text(this, new java.text.SimpleDateFormat("EEEE", java.util.Locale.ENGLISH).format(d), 12, U.MUTED, U.MEDIUM);
        c.addView(wd);
        TextView date = U.text(this, Data.pretty(iso), 22, U.GREEN, U.BOLD);
        date.setSingleLine(true);
        c.addView(date);
        String when = days == 0 ? "Aaj nikal raha" : days == 1 ? "Kal nikal raha" : L.f("%d din baaki", days);
        TextView left = U.chip(this, when, days < 10 ? U.GOLD_LIGHT : U.GREEN_LIGHT, days < 10 ? 0xFF92400E : U.GREEN);
        left.setSingleLine(true);
        left.setEllipsize(android.text.TextUtils.TruncateAt.END);
        c.addView(left, U.lpm(this, -2, -2, 0, 8, 0, 0));
        View seats = Plus.seatBar(this, iso, true);
        if (seats != null) c.addView(seats, U.lpm(this, -1, -2, 0, 12, 0, 0));
        TextView book = U.text(this, "Book karo →", 13, U.INK, U.BOLD);
        book.setPadding(0, dp(10), 0, 0);
        c.addView(book);
        c.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                U.whatsapp(MainScreen.this, U.WA_OFFICE, "Hi Sanzari Tourism, mane Kashmir Group Tour " + Data.pretty(iso) + " (Bhuj thi) ma seat book karvi che.");
            }
        });
        LinearLayout.LayoutParams p = U.lpm(this, dp(164), -2, 0, 0, 12, 0);
        c.setLayoutParams(p);
        return c;
    }

    // ---------------- notifications + side menu ----------------

    FrameLayout bell() {
        return Plus.iconButton(this, new Plus.Bell(U.INK), Color.WHITE, Plus.unread(this), new View.OnClickListener() {
            public void onClick(View v) { startActivity(screenIntent(NotificationsScreen.class)); }
        });
    }

    void refreshBell() {
        if (topBar == null || bellBtn == null) return;
        int i = topBar.indexOfChild(bellBtn);
        if (i < 0) return;
        topBar.removeViewAt(i);
        bellBtn = bell();
        topBar.addView(bellBtn, i);
    }

    void openDrawer() {
        if (drawer != null) return;
        drawer = new FrameLayout(this);
        drawer.setElevation(dp(40));
        final View scrim = new View(this);
        scrim.setBackgroundColor(0x66101814);
        scrim.setAlpha(0f);
        drawer.addView(scrim, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout panel = U.col(this);
        android.graphics.drawable.GradientDrawable pg = new android.graphics.drawable.GradientDrawable();
        pg.setColor(U.BG);
        pg.setCornerRadii(new float[]{0, 0, dp(28), dp(28), dp(28), dp(28), 0, 0});
        panel.setBackground(pg);
        panel.setClipToOutline(true);
        panel.setElevation(dp(20));
        ScrollView sc = new ScrollView(this);
        sc.setVerticalScrollBarEnabled(false);
        LinearLayout p = U.col(this);
        p.setPadding(0, 0, 0, dp(16));
        sc.addView(p);
        panel.addView(sc, new LinearLayout.LayoutParams(-1, 0, 1));

        // header: logo + close
        LinearLayout head = U.row(this);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.setPadding(dp(20), dp(22), dp(14), dp(6));
        ImageView logo = new ImageView(this);
        logo.setAdjustViewBounds(true);
        logo.setScaleType(ImageView.ScaleType.FIT_START);
        Img.load(logo, "asset:logo.png", 400);
        head.addView(logo, new LinearLayout.LayoutParams(0, dp(40), 1));
        FrameLayout x = new FrameLayout(this);
        x.setBackground(U.ripple(U.round(Color.WHITE, dp(18)), 0x22000000));
        FrameLayout.LayoutParams xp = new FrameLayout.LayoutParams(dp(18), dp(18));
        xp.gravity = Gravity.CENTER;
        x.addView(U.icon(this, R.drawable.ic_close, U.INK, 18), xp);
        x.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { closeDrawer(); } });
        head.addView(x, new LinearLayout.LayoutParams(dp(36), dp(36)));
        p.addView(head);
        TextView tag = U.text(this, "Bhuj · Since 1990 · 35 saal ka bharosa", 11.5f, U.MUTED, U.MEDIUM);
        tag.setPadding(dp(20), 0, dp(20), dp(14));
        p.addView(tag);

        // booking services card
        LinearLayout svc = U.col(this);
        svc.setBackground(U.round(Color.WHITE, dp(22)));
        U.soft(svc);
        svc.setPadding(dp(10), dp(14), dp(10), dp(10));
        TextView st = U.text(this, "BOOK", 10.5f, SAFFRON, U.BOLD);
        st.setLetterSpacing(0.12f);
        st.setPadding(dp(8), 0, 0, dp(6));
        svc.addView(st);
        LinearLayout sr = null;
        for (int i = 0; i < SERVICES.length; i++) {
            if (i % 2 == 0) { sr = U.row(this); svc.addView(sr, U.lpm(this, -1, -2, 0, i == 0 ? 0 : 8, 0, 0)); }
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i % 2 == 1) lp.leftMargin = dp(8);
            sr.addView(serviceChip(SERVICES[i][0], SERVICES[i][1]), lp);
        }
        p.addView(svc, U.lpm(this, -1, -2, 14, 0, 14, 8));

        p.addView(drawerGroup("Menu"));
        LinearLayout m1 = drawerCard();
        m1.addView(drawerItem(R.drawable.ic_home, null, "Home", 0, new Runnable() { public void run() { show(0); } }));
        m1.addView(drawerItem(R.drawable.ic_explore, null, "Tours", 0, new Runnable() { public void run() { show(1); } }));
        m1.addView(drawerItem(R.drawable.ic_bag, null, "My Trip", 0, new Runnable() { public void run() { show(2); } }));
        m1.addView(drawerItem(0, new Plus.Bell(0xFF374151), "Notifications", Plus.unread(this), new Runnable() { public void run() { startActivity(screenIntent(NotificationsScreen.class)); } }));
        p.addView(m1, U.lpm(this, -1, -2, 14, 0, 14, 0));

        p.addView(drawerGroup("Explore"));
        LinearLayout m2 = drawerCard();
        m2.addView(drawerItem(R.drawable.ic_star, null, "Kashmir Group Tour", 0, new Runnable() { public void run() { startActivity(screenIntent(KashmirScreen.class)); } }));
        m2.addView(drawerItem(R.drawable.ic_car, null, "Kutch bus timetable", 0, new Runnable() { public void run() { startActivity(screenIntent(BusScreen.class)); } }));
        m2.addView(drawerItem(R.drawable.ic_train, null, "Where is my train", 0, new Runnable() { public void run() { startActivity(screenIntent(TrainScreen.class).putExtra("mode", TrainScreen.WHERE)); } }));
        m2.addView(drawerItem(R.drawable.ic_train, null, "PNR Check", 0, new Runnable() { public void run() { startActivity(screenIntent(TrainScreen.class).putExtra("mode", TrainScreen.PNR)); } }));
        m2.addView(drawerItem(R.drawable.ic_send, null, "Enquiry", 0, new Runnable() { public void run() { show(3); } }));
        m2.addView(drawerItem(R.drawable.ic_check, null, "Update check karo", 0, new Runnable() { public void run() { checkUpdatesNow(); } }));
        p.addView(m2, U.lpm(this, -1, -2, 14, 0, 14, 0));

        // footer: contact buttons
        LinearLayout foot = U.row(this);
        foot.setPadding(dp(14), dp(10), dp(14), dp(14));
        TextView wa = U.button(this, "WhatsApp", U.WA, Color.WHITE, R.drawable.ic_chat);
        wa.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { closeDrawer(); U.whatsapp(MainScreen.this, U.WA_OFFICE, "Hi Sanzari Tourism!"); } });
        foot.addView(wa, new LinearLayout.LayoutParams(0, -2, 1));
        foot.addView(new View(this), new LinearLayout.LayoutParams(dp(10), 1));
        TextView call = U.outlineButton(this, "Call", U.GREEN, R.drawable.ic_call);
        call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { closeDrawer(); U.call(MainScreen.this, U.PHONE_OFFICE); } });
        foot.addView(call, new LinearLayout.LayoutParams(0, -2, 1));
        panel.addView(foot);
        TextView ver = U.text(this, L.f("App bundle %d", bundleVersion()), 10.5f, 0xFFAAB0B6, U.MEDIUM);
        ver.setGravity(Gravity.CENTER);
        ver.setPadding(0, 0, 0, dp(14));
        panel.addView(ver);

        final int w = Math.min(dp(320), (int) (getResources().getDisplayMetrics().widthPixels * 0.86f));
        drawer.addView(panel, new FrameLayout.LayoutParams(w, -1));
        panel.setTranslationX(-w);
        root.addView(drawer, new FrameLayout.LayoutParams(-1, -1));
        scrim.animate().alpha(1f).setDuration(220).start();
        panel.animate().translationX(0).setDuration(260).setInterpolator(new android.view.animation.DecelerateInterpolator(2f)).start();
        scrim.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { closeDrawer(); } });
    }

    TextView drawerGroup(String t) {
        TextView g = U.text(this, t, 10.5f, U.MUTED, U.BOLD);
        g.setText(L.t(this, t).toUpperCase());
        g.setLetterSpacing(0.12f);
        g.setPadding(dp(24), dp(14), 0, dp(6));
        return g;
    }

    LinearLayout drawerCard() {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(20)));
        U.soft(c);
        c.setPadding(dp(4), dp(4), dp(4), dp(4));
        return c;
    }

    void closeDrawer() {
        if (drawer == null) return;
        final FrameLayout d = drawer;
        drawer = null;
        View panel = d.getChildAt(1);
        d.getChildAt(0).animate().alpha(0f).setDuration(180).start();
        panel.animate().translationX(-panel.getWidth()).setDuration(200).withEndAction(new Runnable() {
            public void run() { root.removeView(d); }
        }).start();
    }


    View drawerItem(int icon, android.graphics.drawable.Drawable drawn, String label, int badge, final Runnable action) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setBackground(U.ripple(U.round(Color.TRANSPARENT, dp(16)), 0x14035E43));
        r.setPadding(dp(12), dp(11), dp(10), dp(11));
        View iv;
        if (drawn != null) { iv = new View(this); iv.setBackground(drawn); }
        else iv = U.icon(this, icon, 0xFF374151, 20);
        r.addView(iv, new LinearLayout.LayoutParams(dp(20), dp(20)));
        TextView t = U.text(this, label, 14.5f, U.INK, U.MEDIUM);
        t.setPadding(dp(14), 0, 0, 0);
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        if (badge > 0) {
            TextView b = U.text(this, String.valueOf(badge), 10.5f, Color.WHITE, U.BOLD);
            b.setBackground(U.round(0xFFDC2626, dp(10)));
            b.setPadding(dp(7), dp(1), dp(7), dp(1));
            r.addView(b, U.lpm(this, -2, -2, 0, 0, 6, 0));
        }
        TextView chev = U.text(this, "›", 20, 0xFFC0C5CA, U.BOLD);
        chev.setIncludeFontPadding(false);
        r.addView(chev);
        r.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { closeDrawer(); action.run(); }
        });
        return r;
    }

    View routeCard(int i) {
        String[] r = Data.ROUTE[i];
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.round(0xFF2F6B58, dp(20)));
        U.clip(f, dp(20));
        ImageView iv = new ImageView(this);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        Img.load(iv, r[2], 500);
        f.addView(iv, new FrameLayout.LayoutParams(-1, -1));
        f.addView(U.scrim(this));
        TextView num = U.chip(this, String.valueOf(i + 1), 0xE6FFFFFF, U.INK);
        num.setTypeface(U.BOLD);
        FrameLayout.LayoutParams np = new FrameLayout.LayoutParams(-2, -2);
        np.setMargins(dp(10), dp(10), 0, 0);
        f.addView(num, np);
        if (r[3].length() > 0) {
            TextView stay = U.chip(this, "🌙 " + r[3], U.GOLD, U.INK);
            FrameLayout.LayoutParams sp = new FrameLayout.LayoutParams(-2, -2);
            sp.gravity = Gravity.END | Gravity.TOP;
            sp.setMargins(0, dp(10), dp(10), 0);
            f.addView(stay, sp);
        }
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(12), dp(12));
        t.addView(U.text(this, r[0], 16, Color.WHITE, U.BOLD));
        TextView pl = U.text(this, r[1], 12, 0xDDFFFFFF, U.REGULAR);
        pl.setMaxLines(2);
        t.addView(pl);
        U.shadow(t);
        FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(-1, -2);
        tp.gravity = Gravity.BOTTOM;
        f.addView(t, tp);
        f.setForeground(U.ripple(U.round(Color.TRANSPARENT, dp(20)), 0x33FFFFFF));
        f.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { startActivity(screenIntent(KashmirScreen.class)); }
        });
        f.setLayoutParams(U.lpm(this, dp(160), dp(210), 0, 0, 12, 0));
        return f;
    }

    View packageCardSmall(final Fire.Pkg p) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.round(0xFF2F6B58, dp(24)));
        U.soft(f);
        U.clip(f, dp(24));
        ImageView iv = new ImageView(this);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        Img.load(iv, p.image, 700);
        f.addView(iv, new FrameLayout.LayoutParams(-1, -1));
        f.addView(U.scrim(this));
        if (p.duration.length() > 0) {
            TextView dur = U.chip(this, p.duration, 0x40000000, Color.WHITE);
            dur.setBackground(U.roundStroke(0x33000000, dp(20), dp(1), 0x66FFFFFF));
            FrameLayout.LayoutParams dp1 = new FrameLayout.LayoutParams(-2, -2);
            dp1.setMargins(dp(12), dp(12), 0, 0);
            f.addView(dur, dp1);
        }
        if (p.offer.length() > 0) {
            TextView o = U.chip(this, p.offer, U.GOLD, U.INK);
            o.setTypeface(U.BOLD);
            o.setMaxWidth(dp(120));
            o.setSingleLine(true);
            o.setEllipsize(android.text.TextUtils.TruncateAt.END);
            FrameLayout.LayoutParams op = new FrameLayout.LayoutParams(-2, -2);
            op.gravity = Gravity.END | Gravity.TOP;
            op.setMargins(0, dp(12), dp(12), 0);
            f.addView(o, op);
        }
        LinearLayout t = U.col(this);
        t.setPadding(dp(14), 0, dp(14), dp(14));
        TextView n = U.text(this, p.name, 17, Color.WHITE, U.BOLD);
        n.setMaxLines(2);
        n.setEllipsize(android.text.TextUtils.TruncateAt.END);
        t.addView(n);
        if (p.subtitle.length() > 0) {
            TextView d = U.text(this, p.subtitle, 12, 0xD9FFFFFF, U.REGULAR);
            d.setMaxLines(1);
            d.setEllipsize(android.text.TextUtils.TruncateAt.END);
            t.addView(d);
        }
        LinearLayout bottom = U.row(this);
        bottom.setGravity(Gravity.CENTER_VERTICAL);
        bottom.setPadding(0, dp(10), 0, 0);
        if (p.price.length() > 0) {
            TextView pr = U.text(this, price(p.price), 14, U.GREEN, U.BOLD);
            pr.setBackground(U.round(Color.WHITE, dp(20)));
            pr.setPadding(dp(12), dp(6), dp(12), dp(6));
            bottom.addView(pr);
        }
        bottom.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        TextView go = U.text(this, "→", 17, Color.WHITE, U.BOLD);
        go.setGravity(Gravity.CENTER);
        go.setIncludeFontPadding(false);
        go.setBackground(U.round(0xFFEF7B10, dp(17)));
        bottom.addView(go, new LinearLayout.LayoutParams(dp(34), dp(34)));
        t.addView(bottom);
        U.shadow(n);
        FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(-1, -2);
        tp.gravity = Gravity.BOTTOM;
        f.addView(t, tp);
        f.setForeground(U.ripple(U.round(Color.TRANSPARENT, dp(24)), 0x33FFFFFF));
        f.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { openPackage(p); }
        });
        f.setLayoutParams(U.lpm(this, dp(260), dp(240), 0, 4, 12, 8));
        return f;
    }

    View videoCard(final String[] f) {
        FrameLayout v = new FrameLayout(this);
        v.setBackground(U.round(0xFF111111, dp(20)));
        U.clip(v, dp(20));
        ImageView iv = new ImageView(this);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        Img.load(iv, "asset:" + f[0] + "-poster.jpg", 500);
        v.addView(iv, new FrameLayout.LayoutParams(-1, -1));
        v.addView(U.scrim(this));
        FrameLayout play = new FrameLayout(this);
        play.setBackground(U.round(0xE6FFFFFF, dp(26)));
        ImageView pi = U.icon(this, R.drawable.ic_play, U.INK, 26);
        FrameLayout.LayoutParams pp = new FrameLayout.LayoutParams(dp(26), dp(26));
        pp.gravity = Gravity.CENTER;
        play.addView(pi, pp);
        FrameLayout.LayoutParams plp = new FrameLayout.LayoutParams(dp(52), dp(52));
        plp.gravity = Gravity.CENTER;
        v.addView(play, plp);
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(12), dp(12));
        t.addView(U.text(this, f[2], 14, Color.WHITE, U.BOLD));
        t.addView(U.text(this, "▶ " + f[1], 12, 0xCCFFFFFF, U.MEDIUM));
        FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(-1, -2);
        tp.gravity = Gravity.BOTTOM;
        v.addView(t, tp);
        v.setOnClickListener(new View.OnClickListener() {
            public void onClick(View x) {
                Intent i = screenIntent(VideoScreen.class);
                i.putExtra("url", U.SITE + "/videos/feedback/" + f[0] + ".mp4");
                i.putExtra("title", f[2]);
                startActivity(i);
            }
        });
        v.setLayoutParams(U.lpm(this, dp(160), dp(280), 0, 0, 12, 0));
        return v;
    }

    View trustCard(int icon, String title, String sub) {
        LinearLayout c = U.card(this);
        c.setPadding(dp(12), dp(14), dp(12), dp(14));
        c.addView(U.icon(this, icon, U.GOLD, 26));
        TextView t = U.text(this, title, 14, U.INK, U.BOLD);
        t.setPadding(0, dp(8), 0, 0);
        c.addView(t);
        c.addView(U.small(this, sub));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, -1, 1);
        FrameLayout wrap = new FrameLayout(this);
        wrap.setPadding(dp(6), dp(2), dp(6), dp(6));
        wrap.addView(c, new FrameLayout.LayoutParams(-1, -1));
        return wrap;
    }

    // ---------------- TOURS ----------------

    View buildTours() {
        LinearLayout c = U.col(this);
        c.addView(pageHeader("Tours", "Group tours aur private packages"));

        // Kashmir big card
        FrameLayout k = new FrameLayout(this);
        k.setBackground(U.round(U.GREEN_DARK, dp(24)));
        k.setElevation(dp(3));
        U.clip(k, dp(24));
        ImageView iv = new ImageView(this);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        Img.load(iv, Data.HERO[0], 1000);
        k.addView(iv, new FrameLayout.LayoutParams(-1, -1));
        k.addView(U.scrim(this));
        TextView badge = U.chip(this, "⭐ Sabse popular", U.GOLD, U.INK);
        badge.setTypeface(U.BOLD);
        FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(-2, -2);
        bp.setMargins(dp(16), dp(16), 0, 0);
        k.addView(badge, bp);
        LinearLayout kt = U.col(this);
        kt.setPadding(dp(18), 0, dp(18), dp(18));
        kt.addView(U.text(this, "Kashmir Group Tour 2026", 22, Color.WHITE, U.BOLD));
        kt.addView(U.text(this, "Bhuj se · 9 din · 15 jagah · Train + private car", 13.5f, 0xE6FFFFFF, U.REGULAR));
        // next departure dates as glassy chips
        java.util.List<String> up = Data.upcoming();
        LinearLayout chips = U.row(this);
        chips.setPadding(0, dp(10), 0, 0);
        for (int i = 0; i < Math.min(3, up.size()); i++) chips.addView(glassChip(Data.pretty(up.get(i))), U.lpm(this, -2, -2, 0, 0, 6, 0));
        if (up.size() > 3) chips.addView(glassChip(L.f("+%d more", up.size() - 3)), U.lpm(this, -2, -2, 0, 0, 6, 0));
        if (up.size() > 0) kt.addView(chips);
        LinearLayout pr = U.row(this);
        pr.setGravity(Gravity.CENTER_VERTICAL);
        pr.setPadding(0, dp(12), 0, 0);
        pr.addView(U.text(this, Data.PRICE_FROM, 24, Color.WHITE, U.BOLD));
        pr.addView(U.text(this, "  per person se", 13, 0xCCFFFFFF, U.REGULAR), new LinearLayout.LayoutParams(0, -2, 1));
        kt.addView(pr);
        U.shadow(kt);
        TextView view = U.text(this, "Plan dekho", 13.5f, Color.WHITE, U.BOLD);
        view.setShadowLayer(0, 0, 0, 0);
        view.setBackground(U.round(0xFFEF7B10, dp(22)));
        view.setPadding(dp(16), dp(9), dp(16), dp(9));
        pr.addView(view);
        FrameLayout.LayoutParams ktp = new FrameLayout.LayoutParams(-1, -2);
        ktp.gravity = Gravity.BOTTOM;
        k.addView(kt, ktp);
        k.setForeground(U.ripple(U.round(Color.TRANSPARENT, dp(24)), 0x33FFFFFF));
        k.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { startActivity(screenIntent(KashmirScreen.class)); }
        });
        c.addView(k, U.lpm(this, -1, dp(320), 16, 16, 16, 0));

        c.addView(U.section(this, "Family packages", "Private tour, aapki dates par"));
        final LinearLayout list = U.col(this);
        final LinearLayout strip = U.row(this);
        c.addView(list);
        c.addView(hscroll(strip));
        onPackages(new Runnable() {
            public void run() {
                list.removeAllViews();
                strip.removeAllViews();
                list.setPadding(dp(16), 0, dp(16), 0);
                if (pkgLoading) {
                    ProgressBar pb = new ProgressBar(MainScreen.this);
                    pb.setIndeterminateTintList(ColorStateList.valueOf(U.GREEN));
                    list.addView(pb, U.lpm(MainScreen.this, -2, -2, 0, 20, 0, 20));
                    ((LinearLayout.LayoutParams) pb.getLayoutParams()).gravity = Gravity.CENTER_HORIZONTAL;
                    return;
                }
                if (pkgFailed || packages == null || packages.isEmpty()) {
                    LinearLayout e = U.card(MainScreen.this);
                    e.setGravity(Gravity.CENTER_HORIZONTAL);
                    TextView t = U.body(MainScreen.this, pkgFailed
                            ? "Packages load nahi hue. Internet check karke dobara try karo."
                            : "Aur packages jald aa rahe hain. Apni pasand ka tour WhatsApp pe poocho.");
                    t.setGravity(Gravity.CENTER);
                    e.addView(t);
                    TextView b = U.outlineButton(MainScreen.this, pkgFailed ? "Dobara try karo" : "WhatsApp karo", U.GREEN, 0);
                    b.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) {
                            if (pkgFailed) loadPackages();
                            else U.whatsapp(MainScreen.this, U.WA_OFFICE, "Hi Sanzari Tourism, mane tour package ni details joiye che.");
                        }
                    });
                    e.addView(b, U.lpm(MainScreen.this, -2, -2, 0, 14, 0, 0));
                    list.addView(e);
                    return;
                }
                for (Fire.Pkg p : packages) strip.addView(packageTall(p), U.lpm(MainScreen.this, dp(172), dp(240), 0, 0, 12, 0));
            }
        });
        return scroller(c);
    }

    TextView glassChip(String label) {
        TextView t = U.text(this, label, 11.5f, Color.WHITE, U.BOLD);
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable();
        g.setCornerRadius(dp(14));
        g.setColor(0x33FFFFFF);
        g.setStroke(dp(1), 0x59FFFFFF);
        t.setBackground(g);
        t.setPadding(dp(10), dp(5), dp(10), dp(5));
        return t;
    }

    /** Tall photo card for the horizontal package strip on Tours. */
    View packageTall(final Fire.Pkg p) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(U.round(0xFFE5E7EB, dp(22)));
        U.clip(f, dp(22));
        f.setElevation(dp(2));
        ImageView iv = new ImageView(this);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        Img.load(iv, p.image, 600);
        f.addView(iv, new FrameLayout.LayoutParams(-1, -1));
        f.addView(U.scrim(this));
        if (p.offer.length() > 0) {
            TextView o = U.chip(this, "Offer", U.GOLD_LIGHT, 0xFF92400E);
            o.setTypeface(U.BOLD);
            FrameLayout.LayoutParams op = new FrameLayout.LayoutParams(-2, -2);
            op.setMargins(dp(10), dp(10), 0, 0);
            f.addView(o, op);
        }
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(12), dp(12));
        TextView n = U.text(this, p.name, 15, Color.WHITE, U.BOLD);
        n.setMaxLines(2);
        t.addView(n);
        String meta = join(" · ", p.duration, p.groupSize);
        if (meta.length() > 0) t.addView(U.text(this, meta, 11.5f, 0xE6FFFFFF, U.REGULAR));
        U.shadow(t);
        if (p.price.length() > 0) {
            TextView pr = U.text(this, price(p.price), 13, U.GREEN, U.BOLD);
            pr.setBackground(U.round(Color.WHITE, dp(12)));
            pr.setPadding(dp(10), dp(4), dp(10), dp(4));
            t.addView(pr, U.lpm(this, -2, -2, 0, 8, 0, 0));
        }
        FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(-1, -2);
        tp.gravity = Gravity.BOTTOM;
        f.addView(t, tp);
        f.setForeground(U.ripple(U.round(Color.TRANSPARENT, dp(22)), 0x33FFFFFF));
        f.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openPackage(p); } });
        return f;
    }

    View packageRow(final Fire.Pkg p) {
        LinearLayout c = U.row(this);
        c.setBackground(U.round(Color.WHITE, dp(20)));
        U.soft(c);
        c.setPadding(dp(10), dp(10), dp(14), dp(10));
        ImageView iv = new ImageView(this);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        iv.setBackground(U.round(0xFFE5E7EB, dp(14)));
        U.clip(iv, dp(14));
        Img.load(iv, p.image, 400);
        c.addView(iv, new LinearLayout.LayoutParams(dp(104), dp(104)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(14), 0, 0, 0);
        if (p.offer.length() > 0) {
            TextView o = U.chip(this, p.offer, U.GOLD_LIGHT, 0xFF92400E);
            t.addView(o, U.lpm(this, -2, -2, 0, 0, 0, 6));
        }
        TextView n = U.h3(this, p.name);
        n.setMaxLines(2);
        t.addView(n);
        TextView d = U.small(this, join(" · ", p.duration, p.groupSize));
        t.addView(d);
        if (p.price.length() > 0) {
            TextView pr = U.text(this, price(p.price), 16, U.GREEN, U.BOLD);
            pr.setPadding(0, dp(6), 0, 0);
            t.addView(pr);
        }
        c.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        c.setForeground(U.ripple(U.round(Color.TRANSPARENT, dp(20)), 0x22035E43));
        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openPackage(p); } });
        c.setLayoutParams(U.lpm(this, -1, -2, 0, 0, 0, 12));
        return c;
    }

    void openPackage(Fire.Pkg p) {
        Intent i = screenIntent(PackageScreen.class);
        i.putExtra("json", p.json);
        startActivity(i);
    }

    static String price(String p) {
        p = p.trim();
        if (p.length() == 0) return p;
        if (Character.isDigit(p.charAt(0))) return "₹" + p;
        return p;
    }

    static String join(String sep, String... parts) {
        StringBuilder sb = new StringBuilder();
        for (String s : parts) if (s != null && s.trim().length() > 0) { if (sb.length() > 0) sb.append(sep); sb.append(s.trim()); }
        return sb.toString();
    }

    void onPackages(Runnable r) {
        pkgListeners.add(r);
        r.run();
    }

    void loadPackages() {
        pkgLoading = true;
        pkgFailed = false;
        for (Runnable r : pkgListeners) r.run();
        new Thread(new Runnable() {
            public void run() {
                List<Fire.Pkg> res = null;
                boolean failed = false;
                try { res = Fire.packages(); } catch (Throwable t) { failed = true; }
                final List<Fire.Pkg> fres = res;
                final boolean ff = failed;
                ui.post(new Runnable() {
                    public void run() {
                        packages = fres;
                        pkgFailed = ff;
                        pkgLoading = false;
                        for (Runnable r : pkgListeners) r.run();
                    }
                });
            }
        }).start();
    }

    // ---------------- MY TRIP ----------------

    LinearLayout tripRoot;

    View buildTrip() {
        tripRoot = U.col(this);
        renderTrip();
        return scroller(tripRoot);
    }

    void renderTrip() {
        tripTickers.clear();
        tripRoot.removeAllViews();
        String name = prefs.getString("trip_name", "");
        if (name.length() == 0) renderTripSetup();
        else if (Data.TRIP_STYLE == 3) renderTripDashboard3();
        else if (Data.TRIP_STYLE == 2) renderTripDashboard2();
        else renderTripDashboard();
    }

    /** Save the office's trip record into this phone. False when it has no usable name/date. */
    boolean applyTrip(String raw, String phone) {
        try {
            org.json.JSONObject t = new org.json.JSONObject(raw);
            String date = t.optString("tourDate").trim();
            if (date.length() >= 10) date = date.substring(0, 10);
            if (!date.matches("\\d{4}-\\d{2}-\\d{2}")) return false;
            String nm = t.optString("name").trim();
            if (nm.length() == 0) nm = "Guest";
            String pl = t.optString("plan").toLowerCase(java.util.Locale.US);
            int plan = pl.contains("3a") ? 1 : pl.contains("sleep") ? 0 : 2;
            prefs.edit().putString("trip_name", nm).putString("trip_phone", phone)
                    .putString("trip_people", t.optString("people").trim()).putString("trip_date", date)
                    .putInt("trip_plan", plan).putString("trip_group", t.optString("group").trim())
                    .putString("trip_seat", t.optString("seat").trim()).putString("trip_booking", t.optString("crmBooking").trim())
                    .putString("trip_crm", raw).apply();
            return true;
        } catch (Throwable e) { return false; }
    }

    static boolean tripSynced;

    /** Once per app start: pick up office changes (date, group, seat) for a trip found by number. */
    void syncTrip() {
        if (tripSynced) return;
        tripSynced = true;
        final String old = prefs.getString("trip_crm", "");
        final String phone = prefs.getString("trip_phone", "");
        if (old.length() == 0) return;
        new Thread(new Runnable() {
            public void run() {
                try {
                    final String raw = Fire.tripRaw(phone);
                    if (raw == null || raw.equals(old)) return;
                    ui.post(new Runnable() {
                        public void run() { if (applyTrip(raw, Fire.phone10(phone))) renderTrip(); }
                    });
                } catch (Throwable ignored) {}
            }
        }).start();
    }

    void renderTripSetup() {
        LinearLayout c = tripRoot;
        c.addView(pageHeader("My Trip", "Apni booking yahan add karo. Countdown, safar ka plan aur packing list milegi."));

        // find the trip by mobile number (office list: appTrips)
        LinearLayout find = U.col(this);
        android.graphics.drawable.GradientDrawable fg = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{U.GREEN, U.GREEN_DARK});
        fg.setCornerRadius(dp(24));
        find.setBackground(fg);
        U.soft(find);
        find.setPadding(dp(18), dp(18), dp(18), dp(18));
        find.addView(U.text(this, "Mobile number se trip dhoondo", 18, Color.WHITE, U.BOLD));
        TextView fh = U.text(this, "Booking wala number daalo. Aapka group, date aur ticket apne aap aa jayenge.", 13, 0xD9FFFFFF, U.REGULAR);
        fh.setPadding(0, dp(4), 0, dp(4));
        find.addView(fh);
        final EditText fphone = field(find, "Mobile number", InputType.TYPE_CLASS_PHONE);
        fphone.setBackground(U.round(Color.WHITE, dp(14)));
        final TextView fmsg = U.text(this, "", 13, U.GOLD, U.MEDIUM);
        fmsg.setVisibility(View.GONE);
        fmsg.setPadding(0, dp(10), 0, 0);
        final TextView fbtn = U.button(this, "Trip dhoondo", 0xFFEF7B10, Color.WHITE, R.drawable.ic_explore);
        fbtn.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                final String ph = Fire.phone10(fphone.getText().toString());
                if (ph.length() != 10) { fphone.setError(L.t("10 digit ka number daalo")); return; }
                hideKeyboard();
                fbtn.setEnabled(false);
                fbtn.setText(L.t("Dhoondh rahe hain…"));
                new Thread(new Runnable() {
                    public void run() {
                        String raw = null; boolean err = false;
                        try { raw = Fire.tripRaw(ph); } catch (Throwable t) { err = true; }
                        final String r = raw; final boolean e = err;
                        ui.post(new Runnable() {
                            public void run() {
                                fbtn.setEnabled(true);
                                fbtn.setText(L.t("Trip dhoondo"));
                                if (r != null && applyTrip(r, ph)) {
                                    Ga.event(MainScreen.this, "mytrip_search", "result", "found");
                                    Ga.event(MainScreen.this, "mytrip_found");
                                    Ga.user(MainScreen.this, "has_trip", "yes");
                                    renderTrip();
                                    return;
                                }
                                Ga.event(MainScreen.this, "mytrip_search", "result", e ? "error" : "not_found");
                                if (!e) Ga.event(MainScreen.this, "mytrip_not_found");
                                fmsg.setVisibility(View.VISIBLE);
                                fmsg.setText(L.t(e ? "Internet check karke dobara try karo." : "Ye number list me nahi mila. Neeche khud add karo ya WhatsApp karo."));
                            }
                        });
                    }
                }).start();
            }
        });
        find.addView(fbtn, U.lpm(this, -1, -2, 0, 14, 0, 0));
        find.addView(fmsg);
        c.addView(find, U.lpm(this, -1, -2, 16, 16, 16, 0));

        c.addView(U.section(this, "Ya khud add karo", null));
        LinearLayout card = U.card(this);
        card.addView(U.h3(this, "Booking details"));
        TextView hint = U.small(this, "Ye sirf aapke phone me save hota hai.");
        hint.setPadding(0, dp(2), 0, dp(10));
        card.addView(hint);
        final EditText name = field(card, "Aapka naam", InputType.TYPE_TEXT_VARIATION_PERSON_NAME | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        final EditText phone = field(card, "Mobile number", InputType.TYPE_CLASS_PHONE);
        final EditText people = field(card, "Kitne log (jaise 4)", InputType.TYPE_CLASS_NUMBER);

        card.addView(label("Departure date"));
        final List<String> opts = new ArrayList<String>();
        final List<String> isoList = new ArrayList<String>(Data.upcoming());
        for (String s : isoList) opts.add(L.f("%s · Kashmir Group Tour", Data.pretty(s)));
        opts.add(L.t("Doosri date chuno…"));
        final Spinner date = spinner(card, opts);

        card.addView(label("Safar kaise"));
        final int[] planCodes = {0, 1, 2};
        final Spinner plan = spinner(card, java.util.Arrays.asList(L.t("Train · Sleeper class (₹14,000)"), L.t("Train · 3AC (₹16,000)"), L.t("Private tour / other")));

        final String[] customDate = {null};
        date.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            public void onItemSelected(android.widget.AdapterView<?> p, View v, int pos, long id) {
                if (pos == opts.size() - 1) {
                    Calendar cal = Calendar.getInstance();
                    new DatePickerDialog(getActivity(), new DatePickerDialog.OnDateSetListener() {
                        public void onDateSet(android.widget.DatePicker dp, int y, int m, int d) {
                            customDate[0] = String.format(java.util.Locale.US, "%04d-%02d-%02d", y, m + 1, d);
                            Toast.makeText(MainScreen.this, L.f("Date: %s", Data.pretty(customDate[0])), Toast.LENGTH_SHORT).show();
                        }
                    }, cal.get(Calendar.YEAR), cal.get(Calendar.MONTH), cal.get(Calendar.DAY_OF_MONTH)).show();
                }
            }
            public void onNothingSelected(android.widget.AdapterView<?> p) {}
        });

        TextView save = U.button(this, "Save karo", U.GREEN, Color.WHITE, R.drawable.ic_check);
        save.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                String n = name.getText().toString().trim();
                if (n.length() < 2) { name.setError(L.t("Naam likho")); return; }
                int pos = date.getSelectedItemPosition();
                String iso = pos < isoList.size() ? isoList.get(pos) : customDate[0];
                if (iso == null) { Toast.makeText(MainScreen.this, L.t("Date chuno"), Toast.LENGTH_SHORT).show(); return; }
                prefs.edit().putString("trip_name", n).putString("trip_phone", phone.getText().toString().trim())
                        .putString("trip_people", people.getText().toString().trim()).putString("trip_date", iso)
                        .putInt("trip_plan", planCodes[plan.getSelectedItemPosition()]).apply();
                hideKeyboard();
                renderTrip();
            }
        });
        card.addView(save, U.lpm(this, -1, -2, 0, 18, 0, 0));
        c.addView(card, U.lpm(this, -1, -2, 16, 0, 16, 0));

        LinearLayout info = U.card(this);
        info.setBackground(U.round(U.GREEN_LIGHT, dp(20)));
        info.setElevation(0);
        info.addView(U.text(this, "Booking abhi nahi ki?", 15, U.GREEN, U.BOLD));
        TextView t = U.body(this, "WhatsApp pe date aur kitne log hain bata do, hum seat confirm karenge.");
        t.setPadding(0, dp(4), 0, dp(12));
        info.addView(t);
        TextView wa = U.button(this, "WhatsApp pe book karo", U.WA, Color.WHITE, R.drawable.ic_chat);
        wa.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { U.whatsapp(MainScreen.this, U.WA_OFFICE, "Hi Sanzari Tourism, mane Kashmir Group Tour ma seat book karvi che."); }
        });
        info.addView(wa);
        c.addView(info, U.lpm(this, -1, -2, 16, 16, 16, 0));
    }

    void renderTripDashboard() {
        LinearLayout c = tripRoot;
        final String name = prefs.getString("trip_name", "");
        final String iso = prefs.getString("trip_date", "");
        String people = prefs.getString("trip_people", "");
        final int plan = prefs.getInt("trip_plan", 0);
        final Date start = Data.parse(iso);
        final Date end = Data.addDays(start, Data.TRIP_DAYS - 1);
        long now = System.currentTimeMillis();
        long msLeft = start.getTime() - now;
        boolean onTrip = msLeft <= 0 && now < end.getTime() + 86400000L;
        boolean done = now >= end.getTime() + 86400000L;
        int today = onTrip ? (int) ((now - start.getTime()) / 86400000L) : -1;

        c.addView(pageHeader("My Trip", "Aapki Kashmir trip"));

        // ticket-style card
        LinearLayout t = U.col(this);
        android.graphics.drawable.GradientDrawable tg = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{0xFF047857, U.GREEN_DARK});
        tg.setCornerRadius(dp(24));
        t.setBackground(tg);
        t.setElevation(dp(4));
        t.setPadding(dp(20), dp(18), dp(20), dp(20));
        LinearLayout r1 = U.row(this);
        r1.addView(U.icon(this, R.drawable.ic_ticket, U.GOLD, 22));
        TextView tt = U.text(this, "KASHMIR GROUP TOUR", 12.5f, U.GOLD, U.BOLD);
        tt.setLetterSpacing(0.08f);
        tt.setPadding(dp(8), 0, 0, 0);
        r1.addView(tt, new LinearLayout.LayoutParams(0, -2, 1));
        TextView change = U.chip(this, "Date badlo", 0x26FFFFFF, Color.WHITE);
        change.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { pickTripDate(start); }
        });
        r1.addView(change);
        t.addView(r1);
        LinearLayout r2 = U.row(this);
        r2.setPadding(0, dp(14), 0, 0);
        r2.addView(stop("BHUJ", Data.prettyFull(start)), new LinearLayout.LayoutParams(0, -2, 1));
        ImageView tr = U.icon(this, R.drawable.ic_train, 0xCCFFFFFF, 26);
        r2.addView(tr);
        LinearLayout endStop = stop("BHUJ", L.f("Wapas %s", Data.prettyFull(end)));
        endStop.setGravity(Gravity.END);
        r2.addView(endStop, new LinearLayout.LayoutParams(0, -2, 1));
        t.addView(r2);
        TextView via = U.text(this, L.f("%d din · Jammu, Kashmir", Data.TRIP_DAYS), 12.5f, 0xCCFFFFFF, U.MEDIUM);
        via.setPadding(0, dp(10), 0, 0);
        t.addView(via);
        View dash = new View(this);
        dash.setBackgroundColor(0x33FFFFFF);
        t.addView(dash, U.lpm(this, -1, 1, 0, 14, 0, 14));
        LinearLayout r3 = U.row(this);
        r3.addView(kv("Guest", name), new LinearLayout.LayoutParams(0, -2, 1.4f));
        r3.addView(kv("Log", people.length() > 0 ? people : "-"), new LinearLayout.LayoutParams(0, -2, 0.8f));
        r3.addView(kv("Safar", planLabel(plan)), new LinearLayout.LayoutParams(0, -2, 1));
        t.addView(r3);
        c.addView(t, U.lpm(this, -1, -2, 16, 16, 16, 0));

        // countdown / today
        LinearLayout cdCard = U.card(this);
        if (done) {
            cdCard.addView(U.h3(this, "Trip poori ho gayi 🎉"));
            cdCard.addView(U.body(this, "Umeed hai maza aaya! Apna feedback WhatsApp pe bhejo."));
        } else if (onTrip) {
            String[] d = Data.DAYS[Math.min(today, Data.DAYS.length - 1)];
            cdCard.addView(U.text(this, L.f("Aaj · Day %d", today + 1), 13, U.MUTED, U.MEDIUM));
            TextView place = U.text(this, d[0], 24, U.GREEN, U.BOLD);
            cdCard.addView(place);
            cdCard.addView(U.body(this, d[1]));
            if (today + 1 < Data.DAYS.length) {
                TextView next = U.small(this, L.f("Kal: %s", L.t(Data.DAYS[today + 1][0])));
                next.setPadding(0, dp(8), 0, 0);
                cdCard.addView(next);
            }
        } else {
            cdCard.addView(U.text(this, "Safar shuru hone me", 13, U.MUTED, U.MEDIUM));
            cdCard.addView(countdownRow(start, false, tripTickers));
        }
        c.addView(cdCard, U.lpm(this, -1, -2, 16, 14, 16, 0));

        // tickets
        c.addView(U.section(this, "Tickets", "Ticket aate hi yahan PDF milegi, download kar lo"));
        final LinearLayout tk = U.col(this);
        c.addView(tk);
        renderTickets(tk, name, iso, plan);

        // date-wise plan
        c.addView(U.section(this, "Din ba din plan", L.f("%s se %s tak, kis din kahan honge", Data.pretty(iso), Data.pretty(isoOf(end)))));
        LinearLayout tl = U.col(this);
        tl.setPadding(dp(16), 0, dp(16), 0);
        for (int i = 0; i < Data.DAYS.length; i++) tl.addView(dayRow(i, Data.addDays(start, i), today, done, i == Data.DAYS.length - 1));
        c.addView(tl);

        addPacking(c);
        addTripTail(c);
    }

    void addPacking(LinearLayout c) {
        // packing checklist
        c.addView(U.section(this, "Packing checklist", "Tick karte jao, yaad rahega"));
        LinearLayout pk = U.card(this);
        pk.setPadding(dp(8), dp(6), dp(8), dp(6));
        final TextView progress = U.text(this, "", 13, U.GREEN, U.BOLD);
        progress.setPadding(dp(8), dp(8), dp(8), dp(4));
        pk.addView(progress);
        final View barFill = new View(this);
        FrameLayout bar = new FrameLayout(this);
        bar.setBackground(U.round(U.GREEN_LIGHT, dp(4)));
        barFill.setBackground(U.round(U.GREEN, dp(4)));
        bar.addView(barFill, new FrameLayout.LayoutParams(0, -1));
        pk.addView(bar, U.lpm(this, -1, dp(6), 8, 2, 8, 8));
        final int[] count = {0};
        // 2-column grid: whole photo (no crop) on a soft tile, label under it, tick badge in the corner
        LinearLayout gridRow = null;
        for (int idx = 0; idx < Data.PACKING.length; idx++) {
            final String[] item = Data.PACKING[idx];
            if (idx % 2 == 0) {
                gridRow = U.row(this);
                pk.addView(gridRow, U.lpm(this, -1, -2, 2, 0, 2, 0));
            }
            final String key = "pack_" + item[0];
            final boolean[] on = {prefs.getBoolean(key, false)};
            if (on[0]) count[0]++;
            final LinearLayout tile = U.col(this);
            tile.setPadding(dp(8), dp(8), dp(8), dp(10));
            FrameLayout pic = new FrameLayout(this);
            pic.setBackground(U.round(Color.WHITE, dp(12)));
            ImageView im = new ImageView(this);
            im.setScaleType(ImageView.ScaleType.FIT_CENTER);
            im.setAdjustViewBounds(false);
            Img.load(im, item.length > 2 && item[2] != null && item[2].length() > 0 ? Live.fix(item[2]) : "asset:packing/" + item[0] + ".jpg", 300);
            FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(-1, -1);
            ip.setMargins(dp(10), dp(8), dp(10), dp(8));
            pic.addView(im, ip);
            final TextView tick = U.text(this, "✓", 13, Color.WHITE, U.BOLD);
            tick.setGravity(Gravity.CENTER);
            FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(dp(24), dp(24), Gravity.TOP | Gravity.END);
            tp.setMargins(0, dp(6), dp(6), 0);
            pic.addView(tick, tp);
            tile.addView(pic, new LinearLayout.LayoutParams(-1, dp(96)));
            TextView label = U.text(this, L.t(item[1]), 13, U.INK, U.MEDIUM);
            label.setTypeface(L.face(this, label.getText().toString(), U.MEDIUM));
            label.setGravity(Gravity.CENTER);
            label.setMaxLines(2);
            label.setPadding(dp(2), dp(8), dp(2), 0);
            tile.addView(label, new LinearLayout.LayoutParams(-1, -2));
            final Runnable paint = new Runnable() {
                public void run() {
                    android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
                    bg.setCornerRadius(dp(16));
                    bg.setColor(on[0] ? 0xFFF0F8F3 : Color.WHITE);
                    bg.setStroke(dp(on[0] ? 2 : 1), on[0] ? U.GREEN : 0xFFE7E9E4);
                    tile.setBackground(bg);
                    android.graphics.drawable.GradientDrawable tb = new android.graphics.drawable.GradientDrawable();
                    tb.setShape(android.graphics.drawable.GradientDrawable.OVAL);
                    tb.setColor(on[0] ? U.GREEN : Color.WHITE);
                    tb.setStroke(dp(on[0] ? 0 : 2), 0xFFC9CDC6);
                    tick.setBackground(tb);
                    tick.setTextColor(on[0] ? Color.WHITE : Color.TRANSPARENT);
                }
            };
            paint.run();
            tile.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    on[0] = !on[0];
                    prefs.edit().putBoolean(key, on[0]).apply();
                    count[0] += on[0] ? 1 : -1;
                    paint.run();
                    packProgress(progress, barFill, count[0]);
                }
            });
            LinearLayout.LayoutParams tl = new LinearLayout.LayoutParams(0, -1, 1);
            tl.setMargins(dp(4), dp(4), dp(4), dp(4));
            gridRow.addView(tile, tl);
        }
        if (Data.PACKING.length % 2 == 1 && gridRow != null) gridRow.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        packProgress(progress, barFill, count[0]);
        c.addView(pk, U.lpm(this, -1, -2, 16, 0, 16, 0));

    }

    void addTripTail(LinearLayout c) {
        // contacts
        c.addView(helpCard());

        TextView edit = U.text(this, "Booking badlo / hatao", 14, U.MUTED, U.MEDIUM);
        edit.setGravity(Gravity.CENTER);
        edit.setPadding(0, dp(24), 0, dp(8));
        edit.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                new android.app.AlertDialog.Builder(getActivity())
                        .setTitle(L.t("Booking hatani hai?"))
                        .setMessage(L.t("Phone se ye booking details hat jayengi. Aap dobara add kar sakte ho."))
                        .setPositiveButton(L.t("Haan, hatao"), new android.content.DialogInterface.OnClickListener() {
                            public void onClick(android.content.DialogInterface d, int w) {
                                prefs.edit().remove("trip_name").remove("trip_date").remove("trip_phone").remove("trip_people").remove("trip_plan").remove("trip_group").remove("trip_seat").remove("trip_booking").remove("trip_crm").remove("tickets_cache").apply();
                                renderTrip();
                            }
                        })
                        .setNegativeButton(L.t("Rehne do"), null).show();
            }
        });
        c.addView(edit);
    }

    static String isoOf(Date d) { return new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(d); }

    /** Trip plan codes: 0 sleeper, 1 3AC, 2 private/other, 3 flight. */
    static String planLabel(int plan) {
        return plan == 0 ? "Sleeper" : plan == 1 ? "3AC" : plan == 3 ? "Flight" : "Other";
    }

    void packProgress(TextView progress, View fill, int n) {
        progress.setText(L.f("%d / %d packed", n, Data.PACKING.length));
        final float frac = n / (float) Data.PACKING.length;
        final View f = fill;
        f.post(new Runnable() {
            public void run() {
                View parent = (View) f.getParent();
                if (parent == null) return;
                ViewGroup.LayoutParams lp = f.getLayoutParams();
                lp.width = (int) (parent.getWidth() * frac);
                f.setLayoutParams(lp);
            }
        });
    }

    void pickTripDate(Date current) {
        Calendar cal = Calendar.getInstance();
        cal.setTime(current);
        new DatePickerDialog(getActivity(), new DatePickerDialog.OnDateSetListener() {
            public void onDateSet(android.widget.DatePicker dp, int y, int m, int d) {
                prefs.edit().putString("trip_date", String.format(java.util.Locale.US, "%04d-%02d-%02d", y, m + 1, d)).apply();
                renderTrip();
            }
        }, cal.get(Calendar.YEAR), cal.get(Calendar.MONTH), cal.get(Calendar.DAY_OF_MONTH)).show();
    }

    /**
     * Four countdown boxes. Sizes are in dp (not sp) and single line, so the numbers
     * stay inside the boxes even when the phone uses a large font size.
     */
    LinearLayout countdownRow(final Date target, boolean onDark, List<Runnable> into) {
        LinearLayout cd = U.row(this);
        cd.setPadding(0, dp(8), 0, 0);
        final TextView[] nums = new TextView[4];
        String[] labels = {"Din", "Ghante", "Min", "Sec"};
        for (int i = 0; i < 4; i++) {
            LinearLayout box = U.col(this);
            box.setGravity(Gravity.CENTER);
            box.setBackground(U.round(onDark ? 0x33FFFFFF : U.GREEN_LIGHT, dp(14)));
            box.setPadding(dp(2), dp(8), dp(2), dp(8));
            nums[i] = U.text(this, "00", 22, onDark ? Color.WHITE : U.GREEN, U.BOLD);
            nums[i].setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 22);
            nums[i].setGravity(Gravity.CENTER);
            nums[i].setSingleLine(true);
            nums[i].setIncludeFontPadding(false);
            nums[i].setLineSpacing(0, 1f);
            box.addView(nums[i], new LinearLayout.LayoutParams(-1, dp(30)));
            TextView l = U.text(this, labels[i], 11, onDark ? 0xCCFFFFFF : U.MUTED, U.MEDIUM);
            l.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 11);
            l.setGravity(Gravity.CENTER);
            l.setSingleLine(true);
            l.setEllipsize(android.text.TextUtils.TruncateAt.END);
            box.addView(l, new LinearLayout.LayoutParams(-1, -2));
            LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(0, dp(60), 1);
            bp.setMargins(i == 0 ? 0 : dp(4), 0, i == 3 ? 0 : dp(4), 0);
            cd.addView(box, bp);
        }
        Runnable r = new Runnable() {
            public void run() {
                String[] v = Data.countdown(target);
                for (int i = 0; i < 4; i++) {
                    nums[i].setText(v[i]);
                    nums[i].setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, v[i].length() > 2 ? 18 : 22);
                }
            }
        };
        r.run();
        into.add(r);
        return cd;
    }

    // ---------- tickets ----------

    void renderTickets(final LinearLayout box, final String name, final String iso, final int plan) {
        final String phone = prefs.getString("trip_phone", "");
        List<Fire.Ticket> cached = Fire.parseTickets(prefs.getString("tickets_cache", "[]"));
        fillTickets(box, cached, name, iso, plan);
        if (phone.replaceAll("[^0-9]", "").length() < 10) return;
        new Thread(new Runnable() {
            public void run() {
                try {
                    final String raw = Fire.ticketsRaw(phone);
                    if (raw.equals(prefs.getString("tickets_cache", ""))) return;
                    prefs.edit().putString("tickets_cache", raw).apply();
                    ui.post(new Runnable() {
                        public void run() { fillTickets(box, Fire.parseTickets(raw), name, iso, plan); }
                    });
                } catch (Throwable ignored) {}
            }
        }).start();
    }

    void fillTickets(LinearLayout box, List<Fire.Ticket> all, final String name, final String iso, int plan) {
        box.removeAllViews();
        fitSeat(all);
        all = TicketCard.byTime(all); // trains and flights together, in travel order
        boolean any = false;
        for (final Fire.Ticket tk : all) {
            if (!"train".equals(tk.type) && !"flight".equals(tk.type)) continue;
            any = true;
            box.addView(tk.auto ? TicketCard.card(this, tk) : ticketRow(tk));
        }
        if (!any) {
            LinearLayout empty = U.row(this);
            empty.setBackground(U.roundStroke(Color.WHITE, dp(18), dp(1), U.LINE));
            empty.setPadding(dp(14), dp(12), dp(12), dp(12));
            TextView t = U.small(this, "Ticket abhi upload nahi hui. Ticket bante hi yahan aa jayegi.");
            empty.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
            TextView ask = U.text(this, "Maango", 13.5f, U.GREEN, U.BOLD);
            ask.setPadding(dp(12), dp(6), dp(4), dp(6));
            ask.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    U.whatsapp(MainScreen.this, U.WA_OFFICE, "Hi Sanzari Tourism, hu " + name + ". Mari Kashmir trip (" + Data.pretty(iso) + ") ni ticket moklo.");
                }
            });
            empty.addView(ask);
            box.addView(empty, U.lpm(this, -1, -2, 16, 0, 16, 0));
        }
    }

    View ticketRow(final Fire.Ticket tk) {
        LinearLayout r = U.row(this);
        r.setBackground(U.round(Color.WHITE, dp(18)));
        U.soft(r);
        r.setPadding(dp(12), dp(12), dp(12), dp(12));
        TextView pdf = U.text(this, "PDF", 11, Color.WHITE, U.BOLD);
        pdf.setGravity(Gravity.CENTER);
        pdf.setBackground(U.round(0xFFDC2626, dp(10)));
        r.addView(pdf, new LinearLayout.LayoutParams(dp(40), dp(46)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        TextView h = U.text(this, tk.title.length() > 0 ? tk.title : ("flight".equals(tk.type) ? "Flight ticket" : "Train ticket"), 15, U.INK, U.BOLD);
        h.setMaxLines(2);
        t.addView(h);
        String sub = ("flight".equals(tk.type) ? "✈ " : "🚆 ") + (tk.date.length() > 0 ? Data.pretty(tk.date) : "");
        t.addView(U.small(this, sub));
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        TextView dl = U.text(this, "Download", 13, U.GREEN, U.BOLD);
        dl.setBackground(U.ripple(U.round(U.GREEN_LIGHT, dp(16)), 0x22035E43));
        dl.setPadding(dp(12), dp(8), dp(12), dp(8));
        dl.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { downloadPdf(tk); }
        });
        r.addView(dl);
        r.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { downloadPdf(tk); }
        });
        r.setLayoutParams(U.lpm(this, -1, -2, 16, 10, 16, 0));
        return r;
    }

    void downloadPdf(Fire.Ticket tk) {
        String url = Fire.directPdf(tk.url);
        if (url.length() == 0) return;
        Ga.event(this, "ticket_download", "ticket_type", tk.type, "ticket_source", "manual");
        try {
            android.app.DownloadManager dm = (android.app.DownloadManager) getSystemService(DOWNLOAD_SERVICE);
            android.app.DownloadManager.Request r = new android.app.DownloadManager.Request(android.net.Uri.parse(url));
            String file = ("Sanzari-" + tk.type + "-" + (tk.title.length() > 0 ? tk.title : "ticket")).replaceAll("[^A-Za-z0-9-]+", "-") + ".pdf";
            r.setTitle(tk.title.length() > 0 ? tk.title : "Sanzari ticket");
            r.setMimeType("application/pdf");
            r.setNotificationVisibility(android.app.DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            r.setDestinationInExternalPublicDir(android.os.Environment.DIRECTORY_DOWNLOADS, file);
            dm.enqueue(r);
            Toast.makeText(this, L.t("Download shuru. Notification se khol sakte ho."), Toast.LENGTH_LONG).show();
        } catch (Throwable e) {
            U.open(this, url); // older phones: let the browser download it
        }
    }

    // ---------- date-wise plan ----------

    View dayRow(int i, Date date, int today, boolean done, boolean last) {
        String[] d = Data.DAYS[i];
        boolean isToday = i == today;
        boolean past = done || (today >= 0 && i < today);
        LinearLayout row = U.row(this);
        row.setGravity(Gravity.TOP);

        // calendar leaf: weekday, big date, month
        LinearLayout cal = U.col(this);
        cal.setGravity(Gravity.CENTER_HORIZONTAL);
        LinearLayout leaf = U.col(this);
        leaf.setGravity(Gravity.CENTER);
        leaf.setBackground(isToday ? U.round(U.GOLD, dp(14)) : U.roundStroke(Color.WHITE, dp(14), dp(1), past ? U.LINE : 0xFFB7D6CB));
        java.util.Locale loc = L.locale();
        TextView wd = U.text(this, new java.text.SimpleDateFormat("EEE", loc).format(date), 10.5f, isToday ? Color.WHITE : U.MUTED, U.BOLD);
        wd.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 10.5f);
        wd.setSingleLine(true);
        wd.setGravity(Gravity.CENTER);
        leaf.addView(wd, new LinearLayout.LayoutParams(-1, -2));
        TextView dn = U.text(this, new java.text.SimpleDateFormat("d", java.util.Locale.US).format(date), 21, isToday ? Color.WHITE : past ? U.MUTED : U.GREEN, U.BOLD);
        dn.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 21);
        dn.setIncludeFontPadding(false);
        dn.setSingleLine(true);
        dn.setGravity(Gravity.CENTER);
        leaf.addView(dn, new LinearLayout.LayoutParams(-1, -2));
        TextView mo = U.text(this, new java.text.SimpleDateFormat("MMM", loc).format(date), 10.5f, isToday ? Color.WHITE : U.MUTED, U.BOLD);
        mo.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 10.5f);
        mo.setSingleLine(true);
        mo.setGravity(Gravity.CENTER);
        leaf.addView(mo, new LinearLayout.LayoutParams(-1, -2));
        cal.addView(leaf, new LinearLayout.LayoutParams(dp(50), dp(62)));
        if (!last) {
            View line = new View(this);
            line.setBackgroundColor(past ? U.GREEN : 0xFFCBD5D1);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(2), dp(34));
            cal.addView(line, lp);
        }
        row.addView(cal, new LinearLayout.LayoutParams(dp(52), -2));

        // the day
        LinearLayout box = U.row(this);
        box.setBackground(isToday ? U.roundStroke(Color.WHITE, dp(16), dp(2), U.GOLD) : U.round(Color.WHITE, dp(16)));
        box.setElevation(dp(isToday ? 3 : 1));
        box.setPadding(dp(8), dp(8), dp(12), dp(8));
        if (past) box.setAlpha(0.6f);
        if (d[2].length() > 0) {
            ImageView iv = new ImageView(this);
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            iv.setBackground(U.round(0xFFE5E7EB, dp(12)));
            U.clip(iv, dp(12));
            Img.load(iv, d[2], 300);
            box.addView(iv, new LinearLayout.LayoutParams(dp(58), dp(58)));
        } else {
            TextView em = U.text(this, d[4], 24, U.GREEN, U.REGULAR);
            em.setGravity(Gravity.CENTER);
            em.setBackground(U.round(U.GREEN_LIGHT, dp(12)));
            box.addView(em, new LinearLayout.LayoutParams(dp(58), dp(58)));
        }
        LinearLayout tx = U.col(this);
        tx.setPadding(dp(12), 0, 0, 0);
        LinearLayout head = U.row(this);
        TextView day = U.text(this, L.f("Day %d", i + 1), 11, isToday ? 0xFF92400E : U.GREEN, U.BOLD);
        day.setLetterSpacing(0.06f);
        head.addView(day);
        if (isToday) {
            TextView now = U.chip(this, "Aaj", U.GOLD, Color.WHITE);
            head.addView(now, U.lpm(this, -2, -2, 8, 0, 0, 0));
        } else if (past) {
            head.addView(U.text(this, "  ✓", 12, U.GREEN, U.BOLD));
        }
        tx.addView(head);
        tx.addView(U.h3(this, d[0]));
        tx.addView(U.small(this, d[1]));
        if (d[3].length() > 0) {
            TextView s = U.chip(this, "🌙 " + L.t(d[3]), U.GOLD_LIGHT, 0xFF92400E);
            tx.addView(s, U.lpm(this, -2, -2, 0, 6, 0, 0));
        }
        box.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(0, -2, 1);
        bp.setMargins(dp(10), 0, 0, dp(10));
        row.addView(box, bp);
        return row;
    }

    LinearLayout stop(String code, String sub) {
        LinearLayout l = U.col(this);
        l.addView(U.text(this, code, 22, Color.WHITE, U.BOLD));
        l.addView(U.text(this, sub, 12, 0xCCFFFFFF, U.REGULAR));
        return l;
    }

    LinearLayout kv(String k, String v) {
        LinearLayout l = U.col(this);
        TextView kt = U.text(this, k, 10.5f, 0x99FFFFFF, U.BOLD);
        kt.setAllCaps(true);
        l.addView(kt);
        TextView t = U.text(this, v, 14.5f, Color.WHITE, U.BOLD);
        t.setMaxLines(1);
        t.setEllipsize(android.text.TextUtils.TruncateAt.END);
        l.addView(t);
        return l;
    }

    /** Round avatar with the person's first letter. */
    /** Bottom of My Trip: green "help" card with the office and the tour manager side by side. */
    View helpCard() {
        LinearLayout card = U.col(this);
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{0xFF0B7A3E, 0xFF024A35});
        g.setCornerRadius(dp(24));
        card.setBackground(g);
        card.setElevation(dp(3));
        card.setPadding(dp(16), dp(18), dp(16), dp(16));
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout tt = U.col(this);
        tt.addView(U.text(this, "TRIP HELPLINE", 11, 0xFFFFC98F, U.BOLD));
        tt.addView(U.text(this, "Koi bhi sawal? Hum saath hain", 18, Color.WHITE, U.BOLD), U.lpm(this, -2, -2, 0, 4, 0, 0));
        tt.addView(U.text(this, "Call ya WhatsApp karo, turant jawab milega", 12.5f, 0xD9FFFFFF, U.REGULAR), U.lpm(this, -2, -2, 0, 3, 0, 0));
        top.addView(tt, new LinearLayout.LayoutParams(0, -2, 1));
        ImageView sh = new ImageView(this);
        sh.setImageResource(R.drawable.ic_shield);
        sh.setImageTintList(ColorStateList.valueOf(Color.WHITE));
        sh.setPadding(dp(11), dp(11), dp(11), dp(11));
        sh.setBackground(U.round(0x26FFFFFF, dp(24)));
        top.addView(sh, new LinearLayout.LayoutParams(dp(48), dp(48)));
        card.addView(top);
        LinearLayout row = U.row(this);
        row.addView(helpTile("Rizwan", "Tour manager", "78746 35992", U.PHONE_RIZWAN, "917874635992", 0xFFEF7B10), tileLp(0));
        row.addView(helpTile("Sanzari office", "Bhuj · since 1990", "63551 35992", U.PHONE_OFFICE, U.WA_OFFICE, 0xFF0B7A3E), tileLp(10));
        card.addView(row, U.lpm(this, -1, -2, 0, 16, 0, 0));
        TextView note = U.text(this, "Trip ke dauran emergency me pehle Rizwan ko call karo", 11.5f, 0xE6FFFFFF, U.MEDIUM);
        note.setGravity(Gravity.CENTER);
        note.setBackground(U.round(0x1FFFFFFF, dp(12)));
        note.setPadding(dp(10), dp(8), dp(10), dp(8));
        card.addView(note, U.lpm(this, -1, -2, 0, 12, 0, 0));
        card.setLayoutParams(U.lpm(this, -1, -2, 16, 28, 16, 0));
        return card;
    }

    LinearLayout.LayoutParams tileLp(int leftDp) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -1, 1);
        lp.setMargins(dp(leftDp), 0, 0, 0);
        return lp;
    }

    View helpTile(String name, String role, String display, final String tel, final String wa, int accent) {
        LinearLayout t = U.col(this);
        t.setBackground(U.round(Color.WHITE, dp(18)));
        t.setPadding(dp(12), dp(12), dp(12), dp(12));
        TextView av = U.text(this, name.substring(0, 1), 17, Color.WHITE, U.BOLD);
        av.setGravity(Gravity.CENTER);
        av.setBackground(U.round(accent, dp(20)));
        t.addView(av, new LinearLayout.LayoutParams(dp(40), dp(40)));
        TextView n = U.text(this, name, 14.5f, U.INK, U.BOLD);
        n.setMaxLines(1);
        t.addView(n, U.lpm(this, -2, -2, 0, 10, 0, 0));
        t.addView(U.text(this, role, 11.5f, U.MUTED, U.REGULAR));
        t.addView(U.text(this, display, 12.5f, accent, U.BOLD), U.lpm(this, -2, -2, 0, 6, 0, 0));
        LinearLayout b = U.row(this);
        TextView call = pillBtn("Call", R.drawable.ic_call, U.GREEN_LIGHT, U.GREEN);
        call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(MainScreen.this, tel); } });
        TextView w = pillBtn("Chat", R.drawable.ic_chat, U.WA, Color.WHITE);
        w.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.whatsapp(MainScreen.this, wa, "Hi Sanzari Tourism, "); } });
        b.addView(call, new LinearLayout.LayoutParams(0, dp(36), 1));
        LinearLayout.LayoutParams wl = new LinearLayout.LayoutParams(0, dp(36), 1);
        wl.setMargins(dp(6), 0, 0, 0);
        b.addView(w, wl);
        t.addView(b, U.lpm(this, -1, -2, 0, 10, 0, 0));
        return t;
    }

    TextView pillBtn(String label, int icon, int bg, int fg) {
        TextView t = U.text(this, label, 12.5f, fg, U.BOLD);
        t.setGravity(Gravity.CENTER);
        android.graphics.drawable.Drawable d = getResources().getDrawable(icon).mutate();
        d.setTint(fg);
        d.setBounds(0, 0, dp(15), dp(15));
        t.setCompoundDrawables(d, null, null, null);
        t.setCompoundDrawablePadding(dp(4));
        t.setPadding(dp(8), 0, dp(8), 0);
        t.setBackground(U.ripple(U.round(bg, dp(18)), 0x33000000));
        return t;
    }

    View avatar(String who, int bg, int fg) {
        TextView a = U.text(this, who.substring(0, 1).toUpperCase(), 18, fg, U.BOLD);
        a.setGravity(Gravity.CENTER);
        a.setBackground(U.round(bg, dp(22)));
        a.setLayoutParams(new LinearLayout.LayoutParams(dp(44), dp(44)));
        return a;
    }

    View personCard(String who, String display, final String tel, final String wa) {
        LinearLayout c = U.row(this);
        c.setBackground(U.round(Color.WHITE, dp(18)));
        U.soft(c);
        c.setPadding(dp(12), dp(12), dp(12), dp(12));
        c.addView(avatar(who, U.GOLD_LIGHT, 0xFF92400E));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(6), 0);
        t.addView(U.h3(this, who));
        t.addView(U.small(this, display));
        c.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(circleAction(R.drawable.ic_call, U.GREEN_LIGHT, U.GREEN, new View.OnClickListener() {
            public void onClick(View v) { U.call(MainScreen.this, tel); }
        }));
        View g = new View(this);
        c.addView(g, new LinearLayout.LayoutParams(dp(10), 1));
        c.addView(circleAction(R.drawable.ic_chat, U.WA, Color.WHITE, new View.OnClickListener() {
            public void onClick(View v) { U.whatsapp(MainScreen.this, wa, "Hi Sanzari Tourism, "); }
        }));
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 0, 16, 10));
        return c;
    }

    // ---------------- CONTACT ----------------

    View buildContact() {
        if (Data.CONTACT_STYLE == 2) return buildContact2();
        LinearLayout c = U.col(this);
        c.addView(pageHeader("Contact", "Hum Bhuj me hain. Call, WhatsApp ya office aao."));

        // green hero with the three main ways to reach us
        LinearLayout hero = U.col(this);
        android.graphics.drawable.GradientDrawable hg = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{0xFF047857, U.GREEN_DARK});
        hg.setCornerRadius(dp(24));
        hero.setBackground(hg);
        hero.setElevation(dp(4));
        hero.setPadding(dp(18), dp(18), dp(18), dp(18));
        LinearLayout hr = U.row(this);
        LinearLayout ht = U.col(this);
        ht.addView(U.text(this, "Kaise madad karein?", 17, Color.WHITE, U.BOLD));
        ht.addView(U.text(this, "Tour, ticket ya koi bhi sawal, seedha baat karo", 13, 0xD9FFFFFF, U.REGULAR));
        hr.addView(ht, new LinearLayout.LayoutParams(0, -2, 1));
        hero.addView(hr);
        LinearLayout ways = U.row(this);
        ways.setPadding(0, dp(16), 0, 0);
        ways.addView(heroAction(R.drawable.ic_call, "Call", new View.OnClickListener() {
            public void onClick(View v) { U.call(MainScreen.this, U.PHONE_OFFICE); }
        }), new LinearLayout.LayoutParams(0, -2, 1));
        ways.addView(heroAction(R.drawable.ic_chat, "WhatsApp", new View.OnClickListener() {
            public void onClick(View v) { U.whatsapp(MainScreen.this, U.WA_OFFICE, "Hi Sanzari Tourism!"); }
        }), new LinearLayout.LayoutParams(0, -2, 1));
        ways.addView(heroAction(R.drawable.ic_place, "Map", new View.OnClickListener() {
            public void onClick(View v) { openMap(); }
        }), new LinearLayout.LayoutParams(0, -2, 1));
        hero.addView(ways);
        c.addView(hero, U.lpm(this, -1, -2, 16, 16, 16, 0));

        // office
        c.addView(U.section(this, "Hamara office", null));
        LinearLayout office = U.card(this);
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.TOP);
        FrameLayout ic = new FrameLayout(this);
        ic.setBackground(U.round(U.GREEN_LIGHT, dp(14)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(24), dp(24));
        ip.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, R.drawable.ic_place, U.GREEN, 24), ip);
        r.addView(ic, new LinearLayout.LayoutParams(dp(48), dp(48)));
        LinearLayout ot = U.col(this);
        ot.setPadding(dp(14), 0, 0, 0);
        ot.addView(U.h3(this, "Sanzari Tourism office"));
        ot.addView(U.body(this, "Office 210, Laxmi Chambers,\nNew Station Road, Bhuj, Kutch"));
        r.addView(ot, new LinearLayout.LayoutParams(0, -2, 1));
        office.addView(r);
        LinearLayout badges = U.row(this);
        badges.setPadding(0, dp(12), 0, 0);
        badges.addView(U.chip(this, "⭐ Since 1990", U.GOLD_LIGHT, 0xFF92400E));
        badges.addView(U.chip(this, "🛡 Family safe", U.GREEN_LIGHT, U.GREEN), U.lpm(this, -2, -2, 8, 0, 0, 0));
        office.addView(badges);
        TextView map = U.outlineButton(this, "Map me raasta dekho", U.GREEN, R.drawable.ic_place);
        map.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { openMap(); }
        });
        office.addView(map, U.lpm(this, -1, -2, 0, 14, 0, 0));
        c.addView(office, U.lpm(this, -1, -2, 16, 0, 16, 0));

        // team
        c.addView(U.section(this, "Hamari team", "Seedha call ya WhatsApp karo"));
        c.addView(personCard("Office", "63551 35992", U.PHONE_OFFICE, U.WA_OFFICE));
        c.addView(personCard("Rizwan Khalifa", "78746 35992", U.PHONE_RIZWAN, "917874635992"));

        addEnquiry(c);

        // social
        c.addView(U.section(this, "Hamare videos dekho", "Kashmir trips ke asli videos"));
        LinearLayout soc = U.row(this);
        soc.setPadding(dp(16), 0, dp(16), 0);
        soc.addView(socialTile("▶", "YouTube", "@RizwanKhalifavlog", 0xFFDC2626, "https://www.youtube.com/@RizwanKhalifavlog"), new LinearLayout.LayoutParams(0, -2, 1));
        View g = new View(this);
        soc.addView(g, new LinearLayout.LayoutParams(dp(10), 1));
        soc.addView(socialTile("◎", "Instagram", "@rizvan_khalifa", 0xFFC026D3, "https://www.instagram.com/rizvan_khalifa"), new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(soc);

        addFooter(c);
        return scroller(c);
    }

    void addEnquiry(LinearLayout c) {
        c.addView(U.section(this, "Enquiry bhejo", "Form bharo, hum WhatsApp pe price aur details bhejenge"));
        LinearLayout f = U.card(this);
        final EditText name = field(f, "Aapka naam", InputType.TYPE_TEXT_VARIATION_PERSON_NAME | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        final EditText phone = field(f, "WhatsApp number", InputType.TYPE_CLASS_PHONE);
        final EditText city = field(f, "Aapka shahar (jaise Bhuj)", InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        final EditText people = field(f, "Kitne log", InputType.TYPE_CLASS_NUMBER);
        f.addView(label("Kaunsa tour?"));
        final Spinner tour = spinner(f, java.util.Arrays.asList(Data.TOURS_FOR_ENQUIRY));
        final EditText msg = field(f, "Kuch aur batana hai? (date, budget…)", InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        msg.setMinLines(2);
        name.setText(prefs.getString("trip_name", ""));
        phone.setText(prefs.getString("trip_phone", ""));

        final TextView send = U.button(this, "Enquiry bhejo", U.GREEN, Color.WHITE, R.drawable.ic_send);
        send.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                final String n = name.getText().toString().trim();
                final String p = phone.getText().toString().trim().replaceAll("[^0-9+]", "");
                if (n.length() < 2) { name.setError(L.t("Naam likho")); name.requestFocus(); return; }
                if (p.replace("+", "").length() < 10) { phone.setError(L.t("10 digit number likho")); phone.requestFocus(); return; }
                final String ct = city.getText().toString().trim();
                final String pp = people.getText().toString().trim();
                final String t = Data.TOURS_FOR_ENQUIRY[tour.getSelectedItemPosition()];
                final String m = msg.getText().toString().trim();
                send.setEnabled(false);
                send.setText(L.t("Bhej rahe hain…"));
                hideKeyboard();
                new Thread(new Runnable() {
                    public void run() {
                        boolean ok = true;
                        try { Fire.saveEnquiry(n, p, ct, t, pp, m); } catch (Throwable e) { ok = false; }
                        final boolean fok = ok;
                        ui.post(new Runnable() {
                            public void run() {
                                send.setEnabled(true);
                                send.setText(L.t("Enquiry bhejo"));
                                Toast.makeText(MainScreen.this, L.t(fok ? "Enquiry mil gayi! WhatsApp pe bhi bhej do." : "WhatsApp pe bhej rahe hain"), Toast.LENGTH_LONG).show();
                                String text = "Hi Sanzari Tourism, mari enquiry:\nNaam: " + n + "\nShahar: " + ct + "\nTour: " + t
                                        + "\nLog: " + pp + (m.length() > 0 ? "\n" + m : "");
                                U.whatsapp(MainScreen.this, U.WA_OFFICE, text);
                            }
                        });
                    }
                }).start();
            }
        });
        f.addView(send, U.lpm(this, -1, -2, 0, 18, 0, 0));
        c.addView(f, U.lpm(this, -1, -2, 16, 0, 16, 0));

    }

    /** Minimal brand footer: two colour dashes, logo, one line, three small round actions. */
    View brandFooter() {
        LinearLayout f = U.col(this);
        f.setGravity(Gravity.CENTER_HORIZONTAL);
        f.setPadding(dp(24), dp(40), dp(24), dp(8));
        LinearLayout dash = U.row(this);
        dash.setGravity(Gravity.CENTER);
        View d1 = new View(this); d1.setBackground(U.round(0xFFEF7B10, dp(2)));
        View d2 = new View(this); d2.setBackground(U.round(U.GREEN, dp(2)));
        dash.addView(d1, U.lpm(this, dp(18), dp(4), 0, 0, 4, 0));
        dash.addView(d2, U.lpm(this, dp(18), dp(4), 0, 0, 0, 0));
        f.addView(dash);
        ImageView logo = new ImageView(this);
        logo.setAdjustViewBounds(true);
        Img.load(logo, "asset:logo.png", 600);
        f.addView(logo, U.lpm(this, -2, dp(40), 0, 18, 0, 0));
        TextView line = U.text(this, "Since 1990 · Bhuj, Kutch", 12.5f, U.MUTED, U.MEDIUM);
        line.setLetterSpacing(0.04f);
        line.setGravity(Gravity.CENTER);
        line.setPadding(0, dp(8), 0, 0);
        f.addView(line);
        LinearLayout acts = U.row(this);
        acts.setGravity(Gravity.CENTER);
        acts.addView(footAction(R.drawable.ic_call, new View.OnClickListener() {
            public void onClick(View v) { U.call(MainScreen.this, U.PHONE_OFFICE); } }));
        acts.addView(footAction(R.drawable.ic_chat, new View.OnClickListener() {
            public void onClick(View v) { U.whatsapp(MainScreen.this, U.WA_OFFICE, "Hi Sanzari Tourism!"); } }));
        acts.addView(footAction(R.drawable.ic_place, new View.OnClickListener() {
            public void onClick(View v) { openMap(); } }));
        acts.addView(footAction(R.drawable.ic_explore, new View.OnClickListener() {
            public void onClick(View v) { U.open(MainScreen.this, U.SITE); } }));
        f.addView(acts, U.lpm(this, -2, -2, 0, 16, 0, 0));
        TextView made = U.text(this, "Made with ♥ in Kutch", 11.5f, 0xFF9CA3AF, U.REGULAR);
        made.setGravity(Gravity.CENTER);
        made.setPadding(0, dp(18), 0, 0);
        f.addView(made);
        return f;
    }

    View footAction(int icon, View.OnClickListener l) {
        FrameLayout b = new FrameLayout(this);
        b.setBackground(U.ripple(U.roundStroke(Color.WHITE, dp(21), dp(1), U.LINE), 0x22035E43));
        ImageView iv = U.icon(this, icon, U.GREEN, 18);
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(18), dp(18));
        p.gravity = Gravity.CENTER;
        b.addView(iv, p);
        b.setOnClickListener(l);
        b.setLayoutParams(U.lpm(this, dp(42), dp(42), 6, 0, 6, 0));
        return b;
    }

    void addFooter(LinearLayout c) {
        c.addView(brandFooter());
        String vn = "";
        try { vn = getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception ignored) {}
        TextView ver = U.small(this, L.f("App %s · Update %s · Update check karo", vn, String.valueOf(bundleVersion())));
        ver.setGravity(Gravity.CENTER);
        ver.setPadding(0, dp(6), 0, dp(6));
        ver.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { checkUpdatesNow(); }
        });
        c.addView(ver);
    }

    void openMap() {
        U.open(this, "https://www.google.com/maps/search/?api=1&query=" + android.net.Uri.encode("Sanzari Tourism, Laxmi Chambers, New Station Road, Bhuj"));
    }

    View heroAction(int icon, String label, View.OnClickListener l) {
        LinearLayout c = U.col(this);
        c.setGravity(Gravity.CENTER_HORIZONTAL);
        c.setPadding(0, dp(4), 0, dp(4));
        c.setBackground(U.ripple(U.round(Color.TRANSPARENT, dp(16)), 0x33FFFFFF));
        FrameLayout circle = new FrameLayout(this);
        circle.setBackground(U.round(Color.WHITE, dp(24)));
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(22), dp(22));
        p.gravity = Gravity.CENTER;
        circle.addView(U.icon(this, icon, U.GREEN, 22), p);
        c.addView(circle, new LinearLayout.LayoutParams(dp(48), dp(48)));
        TextView t = U.text(this, label, 12.5f, Color.WHITE, U.BOLD);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, dp(6), 0, 0);
        c.addView(t);
        c.setOnClickListener(l);
        return c;
    }

    View socialTile(String glyph, String name, String handle, int color, final String url) {
        LinearLayout c = U.col(this);
        c.setBackground(U.ripple(U.round(Color.WHITE, dp(18)), 0x22000000));
        U.soft(c);
        c.setPadding(dp(14), dp(14), dp(14), dp(14));
        TextView g = U.text(this, glyph, 18, Color.WHITE, U.BOLD);
        g.setGravity(Gravity.CENTER);
        g.setBackground(U.round(color, dp(18)));
        c.addView(g, new LinearLayout.LayoutParams(dp(36), dp(36)));
        TextView n = U.text(this, name, 15, U.INK, U.BOLD);
        n.setPadding(0, dp(10), 0, 0);
        c.addView(n);
        TextView h = U.small(this, handle);
        h.setSingleLine(true);
        h.setEllipsize(android.text.TextUtils.TruncateAt.END);
        c.addView(h);
        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.open(MainScreen.this, url); } });
        return c;
    }

    // ---------------- MY TRIP, version 2: date strip + one day at a time ----------------

    int tripDaySel = -1;

    void renderTripDashboard2() {
        final LinearLayout c = tripRoot;
        final String name = prefs.getString("trip_name", "");
        final String iso = prefs.getString("trip_date", "");
        String people = prefs.getString("trip_people", "");
        final int plan = prefs.getInt("trip_plan", 0);
        final Date start = Data.parse(iso);
        final Date end = Data.addDays(start, Data.TRIP_DAYS - 1);
        long now = System.currentTimeMillis();
        boolean onTrip = start.getTime() <= now && now < end.getTime() + 86400000L;
        boolean done = now >= end.getTime() + 86400000L;
        final int today = onTrip ? (int) ((now - start.getTime()) / 86400000L) : -1;
        if (tripDaySel < 0 || tripDaySel >= Data.DAYS.length) tripDaySel = Math.max(today, 0);

        c.addView(pageHeader("My Trip", "Aapki Kashmir trip"));
        syncTrip();

        // summary: photo card with green wash, dates left, days-to-go right, 10-day journey bar
        FrameLayout sumCard = new FrameLayout(this);
        sumCard.setBackground(U.round(U.GREEN, dp(24)));
        U.soft(sumCard);
        U.clip(sumCard, dp(24));
        ImageView sumImg = new ImageView(this) {
            // photo fills the card but never decides its height; the text does
            @Override protected void onMeasure(int w, int h) {
                setMeasuredDimension(MeasureSpec.getSize(w), MeasureSpec.getMode(h) == MeasureSpec.EXACTLY ? MeasureSpec.getSize(h) : 0);
            }
        };
        sumImg.setScaleType(ImageView.ScaleType.CENTER_CROP);
        Img.load(sumImg, Data.HERO[0], 900);
        sumCard.addView(sumImg, new FrameLayout.LayoutParams(-1, -1));
        View wash = new View(this);
        wash.setBackground(new android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{0xF7024E38, 0xE6035E43, 0x99035E43}));
        sumCard.addView(wash, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout sumCol = U.col(this);
        sumCol.setPadding(dp(18), dp(18), dp(16), dp(16));
        LinearLayout sum = U.row(this);
        LinearLayout left = U.col(this);
        String group = prefs.getString("trip_group", "");
        TextView k = U.text(this, group.length() > 0 ? group.toUpperCase(java.util.Locale.US) : L.t("KASHMIR GROUP TOUR"), 11.5f, U.GOLD, U.BOLD);
        k.setLetterSpacing(0.08f);
        k.setSingleLine(true);
        k.setEllipsize(android.text.TextUtils.TruncateAt.END);
        left.addView(k);
        TextView range = U.text(this, Data.pretty(iso) + "  →  " + Data.pretty(isoOf(end)), 22, Color.WHITE, U.BOLD);
        range.setPadding(0, dp(6), 0, dp(2));
        left.addView(range);
        left.addView(U.text(this, L.f("%d din", Data.TRIP_DAYS) + " · " + L.t(planLabel(plan)) + (people.length() > 0 ? " · " + L.f("%s log", people) : ""), 13, 0xD9FFFFFF, U.MEDIUM));
        String seat = prefs.getString("trip_seat", "");
        if (seat.length() > 0) {
            TextView st = U.text(this, "💺 " + seat, 13, Color.WHITE, U.BOLD);
            st.setPadding(0, dp(4), 0, 0);
            left.addView(st);
        }
        TextView change = U.chip(this, "Date badlo", 0x26FFFFFF, Color.WHITE);
        change.setBackground(U.roundStroke(0x1AFFFFFF, dp(20), dp(1), 0x55FFFFFF));
        change.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { tripDaySel = -1; pickTripDate(start); }
        });
        left.addView(change, U.lpm(this, -2, -2, 0, 12, 0, 0));
        sum.addView(left, new LinearLayout.LayoutParams(0, -2, 1));
        // days-to-go bubble
        LinearLayout bub = U.col(this);
        bub.setGravity(Gravity.CENTER);
        bub.setBackground(U.round(Color.WHITE, dp(40)));
        bub.setElevation(dp(4));
        final TextView big = U.text(this, "", 26, U.GREEN, U.BOLD);
        big.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 26);
        big.setSingleLine(true);
        big.setIncludeFontPadding(false);
        TextView small = U.text(this, done ? "Poori" : onTrip ? "Aaj din" : "din baaki", 10.5f, U.MUTED, U.BOLD);
        small.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 10.5f);
        small.setSingleLine(true);
        if (done) big.setText("✓");
        else if (onTrip) big.setText(String.valueOf(today + 1));
        else big.setText(Data.countdown(start)[0]);
        big.setGravity(Gravity.CENTER);
        small.setGravity(Gravity.CENTER);
        bub.addView(big, new LinearLayout.LayoutParams(-1, -2));
        bub.addView(small, new LinearLayout.LayoutParams(-1, -2));
        sum.addView(bub, new LinearLayout.LayoutParams(dp(80), dp(80)));
        sumCol.addView(sum);
        // journey bar: one segment per day, gold for days done, white for today
        LinearLayout segs = U.row(this);
        int doneDays = done ? Data.TRIP_DAYS : onTrip ? today : 0;
        for (int i = 0; i < Data.TRIP_DAYS; i++) {
            View sg = new View(this);
            int col = i < doneDays ? U.GOLD : (onTrip && i == today) ? Color.WHITE : 0x40FFFFFF;
            sg.setBackground(U.round(col, dp(3)));
            LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(0, dp(5), 1);
            sp.setMargins(i == 0 ? 0 : dp(2), 0, i == Data.TRIP_DAYS - 1 ? 0 : dp(2), 0);
            segs.addView(sg, sp);
        }
        sumCol.addView(segs, U.lpm(this, -1, dp(5), 0, 16, 0, 0));
        LinearLayout ends = U.row(this);
        TextView e1 = U.text(this, "Bhuj", 11, 0xCCFFFFFF, U.MEDIUM);
        TextView e2 = U.text(this, "Kashmir", 11, 0xCCFFFFFF, U.MEDIUM);
        TextView e3 = U.text(this, "Bhuj", 11, 0xCCFFFFFF, U.MEDIUM);
        e2.setGravity(Gravity.CENTER);
        e3.setGravity(Gravity.END);
        ends.addView(e1, new LinearLayout.LayoutParams(0, -2, 1));
        ends.addView(e2, new LinearLayout.LayoutParams(0, -2, 1));
        ends.addView(e3, new LinearLayout.LayoutParams(0, -2, 1));
        sumCol.addView(ends, U.lpm(this, -1, -2, 0, 6, 0, 0));
        sumCard.addView(sumCol, new FrameLayout.LayoutParams(-1, -2));
        c.addView(sumCard, U.lpm(this, -1, -2, 16, 16, 16, 0));

        // date strip
        c.addView(U.section(this, "Kis din kahan", "Date pe tap karo"));
        LinearLayout strip = U.row(this);
        final LinearLayout dayBox = U.col(this);
        final List<TextView[]> chips = new ArrayList<TextView[]>();
        final List<LinearLayout> chipViews = new ArrayList<LinearLayout>();
        java.util.Locale loc = L.locale();
        for (int i = 0; i < Data.DAYS.length; i++) {
            final int idx = i;
            Date d = Data.addDays(start, i);
            LinearLayout ch = U.col(this);
            ch.setGravity(Gravity.CENTER);
            TextView a = U.text(this, new java.text.SimpleDateFormat("EEE", loc).format(d), 11, U.MUTED, U.BOLD);
            a.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 11);
            TextView b = U.text(this, new java.text.SimpleDateFormat("d", java.util.Locale.US).format(d), 20, U.INK, U.BOLD);
            b.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 20);
            b.setIncludeFontPadding(false);
            TextView m = U.text(this, new java.text.SimpleDateFormat("MMM", loc).format(d), 11, U.MUTED, U.BOLD);
            m.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 11);
            for (TextView tv : new TextView[]{a, b, m}) { tv.setGravity(Gravity.CENTER); tv.setSingleLine(true); ch.addView(tv, new LinearLayout.LayoutParams(-1, -2)); }
            chips.add(new TextView[]{a, b, m});
            chipViews.add(ch);
            ch.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { selectTripDay(idx); }
            });
            strip.addView(ch, U.lpm(this, dp(56), dp(72), 0, 0, 8, 0));
        }
        tripSelect = new Runnable() {
            public void run() {
                styleChips(chipViews, chips, today);
                showDay(dayBox, start, today);
            }
        };
        tripSelect.run();
        c.addView(hscroll(strip));
        c.addView(dayBox, U.lpm(this, -1, -2, 16, 0, 16, 0));

        // tickets: simple rows
        c.addView(U.section(this, "Tickets", "Ticket aate hi yahan PDF milegi, download kar lo"));
        LinearLayout tk = U.col(this);
        c.addView(tk);
        renderTickets(tk, name, iso, plan);

        if (!done && !onTrip) {
            LinearLayout cdCard = U.col(this);
            cdCard.setPadding(dp(16), dp(16), dp(16), dp(16));
            android.graphics.drawable.GradientDrawable cg = new android.graphics.drawable.GradientDrawable(
                    android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{U.GREEN, U.GREEN_DARK});
            cg.setCornerRadius(dp(22));
            cdCard.setBackground(cg);
            U.soft(cdCard);
            TextView ct = U.text(this, "Safar shuru hone me", 13, 0xD9FFFFFF, U.MEDIUM);
            cdCard.addView(ct);
            cdCard.addView(countdownRow(start, true, tripTickers));
            c.addView(cdCard, U.lpm(this, -1, -2, 16, 18, 16, 0));
        }

        addPacking(c);
        addTripTail(c);
    }

    Runnable tripSelect;

    void selectTripDay(int idx) {
        tripDaySel = idx;
        if (tripSelect != null) tripSelect.run();
    }

    void styleChips(List<LinearLayout> views, List<TextView[]> chips, int today) {
        for (int i = 0; i < views.size(); i++) {
            boolean sel = i == tripDaySel;
            boolean isToday = i == today;
            views.get(i).setBackground(sel ? U.round(U.GREEN, dp(16))
                    : U.ripple(U.roundStroke(Color.WHITE, dp(16), dp(isToday ? 2 : 1), isToday ? U.GOLD : U.LINE), 0x22035E43));
            TextView[] t = chips.get(i);
            t[0].setTextColor(sel ? 0xCCFFFFFF : U.MUTED);
            t[1].setTextColor(sel ? Color.WHITE : U.INK);
            t[2].setTextColor(sel ? 0xCCFFFFFF : U.MUTED);
        }
    }

    void showDay(LinearLayout box, Date start, int today) {
        box.removeAllViews();
        final int i = tripDaySel;
        String[] d = Data.DAYS[i];
        LinearLayout card = U.col(this);
        card.setBackground(U.round(Color.WHITE, dp(24)));
        U.soft(card);
        U.clip(card, dp(24));
        FrameLayout top = new FrameLayout(this);
        boolean bus = d[4].equals("🚌");
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TL_BR,
                bus ? new int[]{0xFFEF7B10, 0xFFE0A526} : new int[]{U.GREEN, U.GREEN_DARK});
        top.setBackground(g);
        if (d[2].length() > 0) {
            ImageView iv = new ImageView(this);
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            Img.load(iv, d[2], 900);
            top.addView(iv, new FrameLayout.LayoutParams(-1, -1));
            top.addView(U.scrim(this));
        } else {
            TextView em = U.text(this, d[4], 64, Color.WHITE, U.REGULAR);
            em.setAlpha(0.9f);
            FrameLayout.LayoutParams ep = new FrameLayout.LayoutParams(-2, -2);
            ep.gravity = Gravity.END | Gravity.CENTER_VERTICAL;
            ep.setMargins(0, 0, dp(22), dp(10));
            top.addView(em, ep);
        }
        TextView chip = U.chip(this, (i == today ? L.t("Aaj") + " · " : "") + L.f("Day %d", i + 1) + " · " + Data.prettyFull(Data.addDays(start, i)), 0xF2FFFFFF, U.INK);
        chip.setTypeface(U.BOLD);
        FrameLayout.LayoutParams cp = new FrameLayout.LayoutParams(-2, -2);
        cp.gravity = Gravity.TOP | Gravity.START;
        cp.setMargins(dp(14), dp(14), 0, 0);
        top.addView(chip, cp);
        LinearLayout over = U.col(this);
        over.setPadding(dp(16), 0, dp(16), dp(16));
        over.addView(U.text(this, d[0], 26, Color.WHITE, U.BOLD));
        TextView what = U.text(this, d[1], 13.5f, 0xE6FFFFFF, U.REGULAR);
        what.setMaxLines(2);
        over.addView(what);
        U.shadow(over);
        FrameLayout.LayoutParams op = new FrameLayout.LayoutParams(-1, -2);
        op.gravity = Gravity.BOTTOM;
        top.addView(over, op);
        card.addView(top, new LinearLayout.LayoutParams(-1, dp(200)));

        LinearLayout foot = U.row(this);
        foot.setGravity(Gravity.CENTER_VERTICAL);
        foot.setPadding(dp(14), dp(12), dp(10), dp(12));
        if (d[3].length() > 0) {
            foot.addView(U.chip(this, "🌙 " + L.t(d[3]), U.GOLD_LIGHT, 0xFF92400E));
        } else {
            foot.addView(U.chip(this, (bus ? "🚌 " : "🚆 ") + L.t("Safar ka din"), U.GREEN_LIGHT, U.GREEN));
        }
        foot.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        if (i + 1 < Data.DAYS.length) {
            TextView next = U.text(this, L.f("Agle din: %s", L.t(Data.DAYS[i + 1][0])) + "  →", 13, U.GREEN, U.BOLD);
            next.setPadding(dp(10), dp(8), dp(6), dp(8));
            next.setBackground(U.ripple(U.round(Color.TRANSPARENT, dp(16)), 0x22035E43));
            next.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { selectTripDay(i + 1); }
            });
            foot.addView(next);
        }
        card.addView(foot);
        box.addView(card);
    }


    // ---------------- MY TRIP, version 3: boarding pass + hotels + day timeline ----------------

    static final int BRAND_GREEN = 0xFF0B7A3E, SAFFRON = 0xFFEF7B10;

    TextView lbl(String s) {
        TextView t = U.text(this, s, 9.5f, 0xFF9CA3AF, U.BOLD);
        t.setLetterSpacing(0.12f);
        return t;
    }

    /** Boarding pass "COACH · SEAT" value; filled from the auto train tickets when they arrive. */
    TextView seatCell;

    void fitSeat(List<Fire.Ticket> all) {
        if (seatCell == null) return;
        String v = TicketCard.seatSummary(all);
        if (v.length() == 0) return;
        seatCell.setSingleLine(false);
        seatCell.setMaxLines(2);
        seatCell.setText(v);
        seatCell.setTextSize(v.length() <= 12 ? 14 : v.length() <= 18 ? 12.5f : 11.5f);
    }

    View passCell(String label, String value) {
        LinearLayout c = U.col(this);
        c.addView(lbl(label));
        TextView v = U.text(this, value, 14, U.INK, U.BOLD);
        v.setPadding(0, dp(2), 0, 0);
        v.setSingleLine(true);
        c.addView(v);
        return c;
    }

    void renderTripDashboard3() {
        final LinearLayout c = tripRoot;
        final String name = prefs.getString("trip_name", "");
        final String iso = prefs.getString("trip_date", "");
        String people = prefs.getString("trip_people", "");
        final int plan = prefs.getInt("trip_plan", 0);
        String seat = prefs.getString("trip_seat", "");
        String booking = prefs.getString("trip_booking", "");
        final Date start = Data.parse(iso);
        final int days = Data.TIMELINE.length;
        final Date end = Data.addDays(start, days - 1);
        long now = System.currentTimeMillis();
        final boolean onTrip = start.getTime() <= now && now < end.getTime() + 86400000L;
        final boolean done = now >= end.getTime() + 86400000L;
        final int today = onTrip ? (int) ((now - start.getTime()) / 86400000L) : -1;
        syncTrip();

        // photo header with logo, language switch and call
        FrameLayout head = new FrameLayout(this);
        head.setBackgroundColor(BRAND_GREEN);
        ImageView hi = new ImageView(this);
        hi.setScaleType(ImageView.ScaleType.CENTER_CROP);
        Img.load(hi, "asset:hero/kashmir-winter.jpg", 900);
        head.addView(hi, new FrameLayout.LayoutParams(-1, -1));
        View wash = new View(this);
        wash.setBackground(new android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{0x0D000000, 0x8C06462B}));
        head.addView(wash, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout bar = U.row(this);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(dp(14), dp(14), dp(14), 0);
        FrameLayout logo = new FrameLayout(this);
        logo.setBackground(U.round(Color.WHITE, dp(12)));
        logo.setPadding(dp(9), dp(5), dp(9), dp(5));
        ImageView lg = new ImageView(this);
        lg.setAdjustViewBounds(true);
        Img.load(lg, "asset:logo.png", 300);
        logo.addView(lg, new FrameLayout.LayoutParams(-2, dp(24)));
        bar.addView(logo);
        bar.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        bar.addView(languageToggle());
        View call = circleAction(R.drawable.ic_call, Color.WHITE, BRAND_GREEN, new View.OnClickListener() {
            public void onClick(View v) { U.call(MainScreen.this, U.PHONE_OFFICE); }
        });
        bar.addView(call, U.lpm(this, dp(36), dp(36), 6, 0, 0, 0));
        head.addView(bar, new FrameLayout.LayoutParams(-1, -2));
        c.addView(head, new LinearLayout.LayoutParams(-1, dp(170)));

        // boarding pass
        LinearLayout pass = U.col(this);
        pass.setBackground(U.round(Color.WHITE, dp(22)));
        pass.setElevation(dp(8));
        U.clip(pass, dp(22));
        LinearLayout ph = U.row(this);
        ph.setBackgroundColor(BRAND_GREEN);
        ph.setPadding(dp(16), dp(10), dp(16), dp(10));
        TextView bp = U.text(this, "BOARDING PASS", 10.5f, Color.WHITE, U.BOLD);
        bp.setLetterSpacing(0.14f);
        ph.addView(bp, new LinearLayout.LayoutParams(0, -2, 1));
        TextView kg = U.text(this, "KASHMIR GROUP TOUR 2026", 10.5f, 0xFFFFC98F, U.BOLD);
        kg.setLetterSpacing(0.1f);
        ph.addView(kg);
        pass.addView(ph);
        LinearLayout pb = U.col(this);
        pb.setPadding(dp(16), dp(14), dp(16), dp(10));
        pb.addView(lbl("PASSENGER"));
        TextView pn = U.text(this, name.toUpperCase(java.util.Locale.US), 26, U.INK, U.BOLD);
        pn.setTypeface(android.graphics.Typeface.create(U.BOLD, android.graphics.Typeface.BOLD));
        pn.setMaxLines(2);
        pb.addView(pn);
        // route BHJ ---- train ---- SXR
        LinearLayout route = U.row(this);
        route.setGravity(Gravity.CENTER_VERTICAL);
        route.setPadding(0, dp(10), 0, 0);
        LinearLayout from = U.col(this);
        TextView fc = U.text(this, "BHJ", 30, BRAND_GREEN, U.BOLD);
        fc.setTypeface(android.graphics.Typeface.create(android.graphics.Typeface.MONOSPACE, android.graphics.Typeface.BOLD));
        from.addView(fc);
        from.addView(U.text(this, L.t("Bhuj") + " · " + Data.pretty(iso), 11, U.MUTED, U.MEDIUM));
        route.addView(from);
        LinearLayout mid = U.row(this);
        mid.setGravity(Gravity.CENTER);
        View d1 = new View(this); d1.setBackground(dash());
        View d2 = new View(this); d2.setBackground(dash());
        mid.addView(d1, new LinearLayout.LayoutParams(0, dp(2), 1));
        mid.addView(U.icon(this, R.drawable.ic_train, SAFFRON, 18), U.lpm(this, dp(18), dp(18), 6, 0, 6, 0));
        mid.addView(d2, new LinearLayout.LayoutParams(0, dp(2), 1));
        route.addView(mid, U.lpm(this, 0, -2, 10, 0, 10, 0));
        ((LinearLayout.LayoutParams) mid.getLayoutParams()).weight = 1;
        LinearLayout to = U.col(this);
        to.setGravity(Gravity.END);
        TextView tc = U.text(this, "SXR", 30, BRAND_GREEN, U.BOLD);
        tc.setTypeface(fc.getTypeface());
        tc.setGravity(Gravity.END);
        to.addView(tc);
        to.addView(U.text(this, L.t("Srinagar") + " · " + L.t("Kashmir"), 11, U.MUTED, U.MEDIUM));
        route.addView(to);
        pb.addView(route);
        // details grid 3 x 2
        GridLayout g = new GridLayout(this);
        g.setColumnCount(3);
        String pax = people.length() > 0 ? L.f("%s people", people) : "—";
        String[][] cells = {
                {"PAX", pax}, {"DURATION", L.f("%d days", days)}, {"RETURN", Data.pretty(isoOf(end))},
                {"CLASS", plan == 1 ? "3AC" : plan == 0 ? L.t("Sleeper") : "—"},
                {"COACH · SEAT", seat.length() > 0 ? seat : L.t("Coming soon")},
                {"BOOKING", booking.length() > 0 ? booking : "—"}};
        for (int i = 0; i < cells.length; i++) {
            GridLayout.LayoutParams gp = new GridLayout.LayoutParams(GridLayout.spec(i / 3), GridLayout.spec(i % 3, 1f));
            gp.width = 0;
            gp.setMargins(0, dp(10), dp(6), 0);
            View cell = passCell(cells[i][0], cells[i][1]);
            if (i == 4) {
                seatCell = (TextView) ((LinearLayout) cell).getChildAt(1);
                fitSeat(Fire.parseTickets(prefs.getString("tickets_cache", "[]")));
            }
            g.addView(cell, gp);
        }
        pb.addView(g);
        pass.addView(pb);
        // tear line with notches
        FrameLayout tear = new FrameLayout(this);
        View tl = new View(this);
        tl.setBackground(dash());
        FrameLayout.LayoutParams tlp = new FrameLayout.LayoutParams(-1, dp(2));
        tlp.gravity = Gravity.CENTER_VERTICAL;
        tlp.setMargins(dp(16), 0, dp(16), 0);
        tear.addView(tl, tlp);
        for (int side = 0; side < 2; side++) {
            View n = new View(this);
            n.setBackground(U.round(U.BG, dp(9)));
            FrameLayout.LayoutParams np = new FrameLayout.LayoutParams(dp(18), dp(18));
            np.gravity = (side == 0 ? Gravity.START : Gravity.END) | Gravity.CENTER_VERTICAL;
            np.setMargins(side == 0 ? -dp(9) : 0, 0, side == 1 ? -dp(9) : 0, 0);
            tear.addView(n, np);
        }
        pass.addView(tear, new LinearLayout.LayoutParams(-1, dp(18)));
        // stub: countdown / trip progress + barcode
        LinearLayout stub = U.row(this);
        stub.setGravity(Gravity.CENTER_VERTICAL);
        stub.setPadding(dp(16), dp(4), dp(16), dp(14));
        LinearLayout sl = U.col(this);
        if (!onTrip && !done) {
            sl.addView(lbl("DEPARTS IN"));
            LinearLayout cd = U.row(this);
            final TextView[] nums = new TextView[4];
            String[] units = {"days", "hrs", "min", "sec"};
            for (int i = 0; i < 4; i++) {
                LinearLayout b = U.col(this);
                b.setGravity(Gravity.CENTER);
                b.setBackground(U.round(0xFFFFF4E8, dp(10)));
                b.setPadding(dp(6), dp(5), dp(6), dp(5));
                nums[i] = U.text(this, "", 17, 0xFFB85A06, U.BOLD);
                nums[i].setTypeface(fc.getTypeface());
                nums[i].setGravity(Gravity.CENTER);
                b.addView(nums[i]);
                TextView u = U.text(this, units[i], 9.5f, 0xFF9A4A04, U.BOLD);
                u.setGravity(Gravity.CENTER);
                b.addView(u);
                cd.addView(b, U.lpm(this, dp(46), -2, 0, 5, 5, 0));
            }
            Runnable r = new Runnable() {
                public void run() {
                    String[] v = Data.countdown(start);
                    for (int i = 0; i < 4; i++) nums[i].setText(i == 0 ? v[0] : v[i]);
                }
            };
            r.run();
            tripTickers.add(r);
            sl.addView(cd);
        } else {
            sl.addView(lbl(done ? "TRIP COMPLETE" : "ON TRIP"));
            TextView big = U.text(this, done ? L.t("Welcome home") : L.f("Day %d of %d", today + 1, days), 18, SAFFRON, U.BOLD);
            big.setPadding(0, dp(4), 0, dp(6));
            sl.addView(big);
            LinearLayout segs = U.row(this);
            for (int i = 0; i < days; i++) {
                View sg = new View(this);
                int col = done || i < today ? BRAND_GREEN : i == today ? SAFFRON : 0xFFE5E7EB;
                sg.setBackground(U.round(col, dp(3)));
                segs.addView(sg, U.lpm(this, 0, dp(6), 0, 0, 3, 0));
                ((LinearLayout.LayoutParams) sg.getLayoutParams()).weight = 1;
            }
            sl.addView(segs, new LinearLayout.LayoutParams(dp(200), dp(6)));
        }
        stub.addView(sl, new LinearLayout.LayoutParams(0, -2, 1));
        stub.addView(barcode(booking.length() > 0 ? booking : name), new LinearLayout.LayoutParams(dp(84), dp(40)));
        pass.addView(stub);
        LinearLayout.LayoutParams passLp = U.lpm(this, -1, -2, 14, 0, 14, 0);
        passLp.topMargin = -dp(92);
        c.addView(pass, passLp);

        // quick actions
        final View[] ticketsAnchor = new View[1], packAnchor = new View[1];
        LinearLayout quick = U.row(this);
        String[] ql = {"Ticket", "Packing", "Rizwan"};
        int[] qi = {R.drawable.ic_ticket, R.drawable.ic_bag, R.drawable.ic_call};
        for (int i = 0; i < 3; i++) {
            final int k = i;
            LinearLayout q = U.row(this);
            q.setGravity(Gravity.CENTER_VERTICAL);
            q.setBackground(U.ripple(U.round(Color.WHITE, dp(14)), 0x22035E43));
            q.setPadding(dp(8), dp(9), dp(8), dp(9));
            FrameLayout ib = new FrameLayout(this);
            ib.setBackground(U.round(i == 1 ? 0xFFFFF4E8 : 0xFFE8F3EC, dp(8)));
            FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(15), dp(15));
            ip.gravity = Gravity.CENTER;
            ib.addView(U.icon(this, qi[i], i == 1 ? SAFFRON : BRAND_GREEN, 15), ip);
            q.addView(ib, new LinearLayout.LayoutParams(dp(26), dp(26)));
            TextView qt = U.text(this, ql[i], 12.5f, U.INK, U.BOLD);
            qt.setPadding(dp(7), 0, 0, 0);
            qt.setSingleLine(true);
            q.addView(qt);
            q.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    if (k == 2) { U.call(MainScreen.this, U.PHONE_RIZWAN); return; }
                    View a = k == 0 ? ticketsAnchor[0] : packAnchor[0];
                    if (a != null && tripRoot.getParent() instanceof ScrollView)
                        ((ScrollView) tripRoot.getParent()).smoothScrollTo(0, a.getTop());
                }
            });
            quick.addView(q, U.lpm(this, 0, -2, i == 0 ? 0 : 3, 0, i == 2 ? 0 : 3, 0));
            ((LinearLayout.LayoutParams) q.getLayoutParams()).weight = 1;
        }
        c.addView(quick, U.lpm(this, -1, -2, 14, 12, 14, 0));

        // tour updates: the office's group updates + automatic reminders (Notifier)
        c.addView(TripUpdates.section(this, new View.OnClickListener() {
            public void onClick(View v) { startActivity(screenIntent(TourUpdatesScreen.class)); }
        }), U.lpm(this, -1, -2, 14, 0, 14, 0));
        Notifier.askPermission(getActivity());

        // hotels: compact list
        c.addView(miniHead("Your hotels", L.t("5 nights · 2 star")));
        LinearLayout hl = U.col(this);
        hl.setBackground(U.round(Color.WHITE, dp(16)));
        hl.setPadding(dp(10), dp(4), dp(10), 0);
        for (String[] h : Data.HOTELS) {
            LinearLayout r = U.row(this);
            r.setGravity(Gravity.CENTER_VERTICAL);
            r.setPadding(0, dp(7), 0, dp(7));
            ImageView th = new ImageView(this);
            th.setScaleType(ImageView.ScaleType.CENTER_CROP);
            th.setBackground(U.round(0xFFE8F3EC, dp(10)));
            U.clip(th, dp(10));
            if (h[3].length() > 0) Img.load(th, h[3], 200);
            else { th.setImageResource(R.drawable.ic_hotel); th.setImageTintList(ColorStateList.valueOf(BRAND_GREEN)); th.setScaleType(ImageView.ScaleType.CENTER_INSIDE); th.setPadding(dp(9), dp(9), dp(9), dp(9)); }
            r.addView(th, new LinearLayout.LayoutParams(dp(36), dp(36)));
            LinearLayout mid2 = U.col(this);
            mid2.setPadding(dp(10), 0, 0, 0);
            mid2.addView(U.text(this, h[0], 13.5f, U.INK, U.BOLD));
            LinearLayout sub = U.row(this);
            sub.addView(U.text(this, "★★ ", 10.5f, SAFFRON, U.BOLD));
            sub.addView(U.text(this, "Hotel · Deluxe 4-bed", 10.5f, U.MUTED, U.MEDIUM));
            mid2.addView(sub);
            r.addView(mid2, new LinearLayout.LayoutParams(0, -2, 1));
            LinearLayout rt = U.col(this);
            rt.setGravity(Gravity.END);
            TextView nb = U.text(this, h[1] + "N", 10.5f, Color.WHITE, U.BOLD);
            nb.setBackground(U.round(BRAND_GREEN, dp(6)));
            nb.setPadding(dp(7), dp(2), dp(7), dp(2));
            rt.addView(nb, new LinearLayout.LayoutParams(-2, -2));
            int in = Integer.parseInt(h[2]), nights = Integer.parseInt(h[1]);
            java.util.Date hIn = Data.addDays(start, in), hOut = Data.addDays(start, in + nights);
            java.text.SimpleDateFormat fm = new java.text.SimpleDateFormat("MMM", java.util.Locale.US), fd = new java.text.SimpleDateFormat("d", java.util.Locale.US);
            String range = fm.format(hIn).equals(fm.format(hOut))
                    ? fd.format(hIn) + "–" + fd.format(hOut) + " " + fm.format(hOut)
                    : fd.format(hIn) + " " + fm.format(hIn) + "–" + fd.format(hOut) + " " + fm.format(hOut);
            TextView dt = U.text(this, range, 10, U.MUTED, U.MEDIUM);
            dt.setSingleLine(true);
            dt.setPadding(0, dp(3), 0, 0);
            dt.setGravity(Gravity.END);
            rt.addView(dt, new LinearLayout.LayoutParams(-2, -2));
            rt.setMinimumWidth(dp(78));
            r.addView(rt, new LinearLayout.LayoutParams(-2, -2));
            hl.addView(r);
            View ln = new View(this);
            ln.setBackgroundColor(0xFFF0F1EC);
            hl.addView(ln, new LinearLayout.LayoutParams(-1, 1));
        }
        LinearLayout hf = U.row(this);
        hf.setGravity(Gravity.CENTER_VERTICAL);
        hf.setPadding(0, dp(8), 0, dp(9));
        hf.addView(U.icon(this, R.drawable.ic_food, BRAND_GREEN, 12));
        TextView f1 = U.text(this, "Breakfast + dinner daily", 10.5f, 0xFF075A2D, U.BOLD);
        f1.setPadding(dp(4), 0, 0, 0);
        hf.addView(f1, new LinearLayout.LayoutParams(0, -2, 1));
        hf.addView(U.icon(this, R.drawable.ic_car, BRAND_GREEN, 12));
        TextView f2 = U.text(this, "Private car · 6 days", 10.5f, 0xFF075A2D, U.BOLD);
        f2.setPadding(dp(4), 0, 0, 0);
        hf.addView(f2);
        hl.addView(hf);
        c.addView(hl, U.lpm(this, -1, -2, 14, 0, 14, 0));

        // day by day timeline
        c.addView(miniHead("Day by day", L.f("%d days · 15 places", days)));
        FrameLayout tlw = new FrameLayout(this);
        View rail = new View(this);
        rail.setBackgroundColor(0xFFE2E4DE);
        FrameLayout.LayoutParams rp = new FrameLayout.LayoutParams(dp(2), -1);
        rp.setMargins(dp(27), dp(14), 0, dp(30));
        tlw.addView(rail, rp);
        LinearLayout list = U.col(this);
        list.setPadding(dp(14), 0, dp(14), 0);
        for (int i = 0; i < days; i++) list.addView(timelineRow(i, start, today, done));
        tlw.addView(list, new FrameLayout.LayoutParams(-1, -2));
        c.addView(tlw);

        LinearLayout ni = U.row(this);
        ni.setGravity(Gravity.CENTER_VERTICAL);
        ni.setBackground(U.round(Color.WHITE, dp(16)));
        ni.setPadding(dp(12), dp(10), dp(12), dp(10));
        TextView nt = U.text(this, L.t("Not included:") + " " + L.t("Shikara, gondola, horse ride, union cab"), 12, 0xFF4B5563, U.MEDIUM);
        ni.addView(nt, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(ni, U.lpm(this, -1, -2, 14, 6, 14, 0));

        // tickets, packing, contacts (existing blocks)
        LinearLayout tAnchor = U.section(this, "Tickets", "Ticket aate hi yahan PDF milegi, download kar lo");
        ticketsAnchor[0] = tAnchor;
        c.addView(tAnchor);
        LinearLayout tk = U.col(this);
        c.addView(tk);
        renderTickets(tk, name, iso, plan);
        int before = c.getChildCount();
        addPacking(c);
        if (c.getChildCount() > before) packAnchor[0] = c.getChildAt(before);
        addTripTail(c);
    }

    android.graphics.drawable.Drawable dash() {
        android.graphics.drawable.ShapeDrawable sd = new android.graphics.drawable.ShapeDrawable(new android.graphics.drawable.shapes.RectShape());
        sd.getPaint().setColor(0xFFF2C49A);
        sd.getPaint().setStyle(android.graphics.Paint.Style.STROKE);
        sd.getPaint().setStrokeWidth(dp(2));
        sd.getPaint().setPathEffect(new android.graphics.DashPathEffect(new float[]{dp(5), dp(4)}, 0));
        return new android.graphics.drawable.LayerDrawable(new android.graphics.drawable.Drawable[]{sd});
    }

    /** Decorative barcode drawn from the booking number, so each pass looks its own. */
    View barcode(final String seed) {
        return new View(this) {
            final android.graphics.Paint pt = new android.graphics.Paint();
            @Override protected void onDraw(android.graphics.Canvas cv) {
                pt.setColor(U.INK);
                int h = seed.hashCode(), x = 0, w = getWidth();
                java.util.Random r = new java.util.Random(h);
                while (x < w) {
                    int bw = 1 + r.nextInt(3);
                    cv.drawRect(x, 0, Math.min(w, x + bw * dp(1)), getHeight(), pt);
                    x += (bw + 1 + r.nextInt(2)) * dp(1);
                }
            }
        };
    }

    View miniHead(String title, String right) {
        LinearLayout h = U.row(this);
        h.setGravity(Gravity.BOTTOM);
        h.setPadding(dp(16), dp(20), dp(16), dp(8));
        h.addView(U.text(this, title, 17, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        h.addView(U.text(this, right, 11.5f, U.MUTED, U.MEDIUM));
        return h;
    }

    View timelineRow(int i, Date start, int today, boolean done) {
        String[] d = Data.TIMELINE[i];
        boolean isToday = i == today;
        boolean first = today < 0 && !done && i == 0;
        boolean past = done || (today >= 0 && i < today);
        LinearLayout row = U.row(this);
        row.setPadding(0, 0, 0, dp(8));
        // dot
        TextView dot = U.text(this, past ? "✓" : String.valueOf(i + 1), 12, past || isToday || first ? Color.WHITE : U.MUTED, U.BOLD);
        dot.setGravity(Gravity.CENTER);
        dot.setIncludeFontPadding(false);
        if (isToday || first) dot.setBackground(U.roundStroke(SAFFRON, dp(14), dp(2), Color.WHITE));
        else if (past) dot.setBackground(U.round(BRAND_GREEN, dp(14)));
        else dot.setBackground(U.roundStroke(Color.WHITE, dp(14), dp(2), 0xFFDADDD5));
        row.addView(dot, U.lpm(this, dp(28), dp(28), 0, 10, 10, 0));
        // card
        LinearLayout card = U.col(this);
        card.setBackground(isToday || first ? U.roundStroke(Color.WHITE, dp(16), dp(2), SAFFRON) : U.round(Color.WHITE, dp(16)));
        card.setPadding(dp(8), dp(8), dp(8), dp(8));
        if (past) card.setAlpha(0.6f);
        LinearLayout top = U.row(this);
        ImageView pic = new ImageView(this);
        pic.setScaleType(ImageView.ScaleType.CENTER_CROP);
        pic.setBackground(U.round(0xFFE8F3EC, dp(12)));
        U.clip(pic, dp(12));
        int modeIcon = d[2].equals("car") ? R.drawable.ic_car : d[2].equals("home") ? R.drawable.ic_home : d[2].equals("bus") ? R.drawable.ic_car : R.drawable.ic_train;
        if (d[5].length() > 0) Img.load(pic, d[5], 200);
        else { pic.setImageResource(d[2].equals("bus") ? R.drawable.ic_train : modeIcon); pic.setImageTintList(ColorStateList.valueOf(BRAND_GREEN)); pic.setScaleType(ImageView.ScaleType.CENTER_INSIDE); pic.setPadding(dp(14), dp(14), dp(14), dp(14)); }
        top.addView(pic, new LinearLayout.LayoutParams(dp(52), dp(52)));
        LinearLayout tx = U.col(this);
        tx.setPadding(dp(10), 0, 0, 0);
        LinearLayout dd = U.row(this);
        dd.setGravity(Gravity.CENTER_VERTICAL);
        if (isToday || first || (today >= 0 && i == today + 1)) {
            TextView tag = U.text(this, isToday ? "TODAY" : first ? "DAY 1 · START" : "TOMORROW", 9.5f, 0xFF9A4A04, U.BOLD);
            tag.setLetterSpacing(0.08f);
            tag.setBackground(U.round(0xFFFDEBD8, dp(6)));
            tag.setPadding(dp(6), dp(1), dp(6), dp(1));
            dd.addView(tag, U.lpm(this, -2, -2, 0, 0, 6, 0));
        } else {
            dd.addView(U.text(this, L.f("Day %d", i + 1), 10.5f, U.INK, U.BOLD), U.lpm(this, -2, -2, 0, 0, 6, 0));
        }
        dd.addView(U.text(this, new java.text.SimpleDateFormat("EEE d MMM", L.locale()).format(Data.addDays(start, i)), 10.5f, U.MUTED, U.MEDIUM));
        tx.addView(dd);
        TextView tt = U.text(this, d[0], 14.5f, U.INK, U.BOLD);
        tt.setPadding(0, dp(1), 0, 0);
        tx.addView(tt);
        // place tags, wrapped two per row
        String[] tags = d[1].split("\\|");
        LinearLayout tr = null;
        for (int k = 0; k < tags.length; k++) {
            if (k % 2 == 0) { tr = U.row(this); tx.addView(tr, U.lpm(this, -2, -2, 0, 4, 0, 0)); }
            TextView tg = U.text(this, tags[k], 10.5f, 0xFF374151, U.MEDIUM);
            tg.setBackground(U.round(0xFFF3F4F1, dp(6)));
            tg.setPadding(dp(6), dp(2), dp(6), dp(2));
            tr.addView(tg, U.lpm(this, -2, -2, 0, 0, 4, 0));
        }
        top.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        card.addView(top);
        // meta line: mode · night · meals
        View sep = new View(this);
        sep.setBackground(dash());
        sep.setAlpha(0.5f);
        card.addView(sep, U.lpm(this, -1, dp(1), 0, 7, 0, 0));
        LinearLayout meta = U.row(this);
        meta.setGravity(Gravity.CENTER_VERTICAL);
        meta.setPadding(0, dp(6), 0, 0);
        String mode = d[2].equals("car") ? "Private car" : d[2].equals("bus") ? "Bus" : d[2].equals("home") ? "Bus" : "Train";
        metaItem(meta, d[2].equals("car") ? R.drawable.ic_car : R.drawable.ic_train, mode);
        metaItem(meta, R.drawable.ic_moon, d[3]);
        if (d[4].equals("1")) metaItem(meta, R.drawable.ic_food, "B + D");
        card.addView(meta);
        if (first) {
            TextView note = U.text(this, "Office will send the reporting time on WhatsApp. Train ticket appears here", 11, 0xFF7A3C03, U.MEDIUM);
            note.setBackground(U.round(0xFFFFF4E8, dp(10)));
            note.setPadding(dp(8), dp(6), dp(8), dp(6));
            card.addView(note, U.lpm(this, -1, -2, 0, 7, 0, 0));
        }
        row.addView(card, new LinearLayout.LayoutParams(0, -2, 1));
        return row;
    }

    void metaItem(LinearLayout meta, int icon, String text) {
        meta.addView(U.icon(this, icon, U.MUTED, 12));
        TextView t = U.text(this, text, 10.5f, U.MUTED, U.BOLD);
        t.setPadding(dp(4), 0, dp(10), 0);
        meta.addView(t);
    }

    // ---------------- CONTACT, version 2: simple list ----------------

    View buildContact2() {
        LinearLayout c = U.col(this);
        c.addView(pageHeader("Contact", "Hum Bhuj me hain. Call, WhatsApp ya office aao."));

        LinearLayout btns = U.row(this);
        btns.setPadding(dp(16), dp(16), dp(16), 0);
        TextView call = U.button(this, "Call", U.GREEN, Color.WHITE, R.drawable.ic_call);
        call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(MainScreen.this, U.PHONE_OFFICE); } });
        btns.addView(call, new LinearLayout.LayoutParams(0, -2, 1));
        btns.addView(new View(this), new LinearLayout.LayoutParams(dp(10), 1));
        TextView wa = U.button(this, "WhatsApp", U.WA, Color.WHITE, R.drawable.ic_chat);
        wa.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.whatsapp(MainScreen.this, U.WA_OFFICE, "Hi Sanzari Tourism!"); } });
        btns.addView(wa, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(btns);

        LinearLayout list = U.card(this);
        list.setPadding(0, dp(6), 0, dp(6));
        list.addView(listRow(R.drawable.ic_place, U.GREEN, "Sanzari Tourism office", L.t("Office 210, Laxmi Chambers,\nNew Station Road, Bhuj, Kutch").replace("\n", " "), new View.OnClickListener() {
            public void onClick(View v) { openMap(); }
        }));
        list.addView(listDivider());
        list.addView(listRow(R.drawable.ic_call, U.GREEN, "Office", "63551 35992", new View.OnClickListener() {
            public void onClick(View v) { U.call(MainScreen.this, U.PHONE_OFFICE); }
        }));
        list.addView(listDivider());
        list.addView(listRow(R.drawable.ic_call, U.GREEN, "Rizwan Khalifa", "78746 35992", new View.OnClickListener() {
            public void onClick(View v) { U.call(MainScreen.this, U.PHONE_RIZWAN); }
        }));
        list.addView(listDivider());
        list.addView(listRow(R.drawable.ic_play, 0xFFDC2626, "YouTube", "@RizwanKhalifavlog", new View.OnClickListener() {
            public void onClick(View v) { U.open(MainScreen.this, "https://www.youtube.com/@RizwanKhalifavlog"); }
        }));
        list.addView(listDivider());
        list.addView(listRow(R.drawable.ic_star, 0xFFC026D3, "Instagram", "@rizvan_khalifa", new View.OnClickListener() {
            public void onClick(View v) { U.open(MainScreen.this, "https://www.instagram.com/rizvan_khalifa"); }
        }));
        list.addView(listDivider());
        list.addView(listRow(R.drawable.ic_explore, U.GREEN, "Website", "sanzaritourism.com", new View.OnClickListener() {
            public void onClick(View v) { U.open(MainScreen.this, U.SITE); }
        }));
        U.clip(list, dp(20));
        c.addView(list, U.lpm(this, -1, -2, 16, 16, 16, 0));

        addEnquiry(c);
        addFooter(c);
        return scroller(c);
    }

    View listRow(int icon, int color, String title, String sub, View.OnClickListener l) {
        LinearLayout r = U.row(this);
        r.setPadding(dp(16), dp(12), dp(14), dp(12));
        r.setBackground(U.ripple(U.round(Color.TRANSPARENT, 0), 0x14000000));
        FrameLayout ic = new FrameLayout(this);
        ic.setBackground(U.round((color & 0x00FFFFFF) | 0x1F000000, dp(20)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(20), dp(20));
        ip.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, icon, color, 20), ip);
        r.addView(ic, new LinearLayout.LayoutParams(dp(40), dp(40)));
        LinearLayout t = U.col(this);
        t.setPadding(dp(14), 0, dp(8), 0);
        t.addView(U.text(this, title, 15, U.INK, U.BOLD));
        TextView s = U.small(this, sub);
        s.setMaxLines(2);
        t.addView(s);
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(U.text(this, "›", 22, 0xFF9CA3AF, U.BOLD));
        r.setOnClickListener(l);
        return r;
    }

    View listDivider() {
        View v = new View(this);
        v.setBackgroundColor(U.LINE);
        v.setLayoutParams(U.lpm(this, -1, 1, 70, 0, 0, 0));
        return v;
    }

    // ---------------- form helpers ----------------

    TextView label(String s) {
        TextView t = U.text(this, s, 13, U.MUTED, U.MEDIUM);
        t.setPadding(dp(4), dp(12), 0, dp(6));
        return t;
    }

    EditText field(LinearLayout parent, String hint, int type) {
        EditText e = new EditText(this);
        e.setHint(L.t(hint));
        e.setInputType(type == InputType.TYPE_CLASS_PHONE || type == InputType.TYPE_CLASS_NUMBER ? type : (InputType.TYPE_CLASS_TEXT | type));
        e.setTextSize(15.5f);
        e.setTextColor(U.INK);
        e.setHintTextColor(0xFF9CA3AF);
        e.setBackground(U.roundStroke(0xFFF9FAFB, dp(14), dp(1), U.LINE));
        e.setPadding(dp(14), dp(12), dp(14), dp(12));
        parent.addView(e, U.lpm(this, -1, -2, 0, 10, 0, 0));
        return e;
    }

    Spinner spinner(LinearLayout parent, List<String> items) {
        Spinner s = new Spinner(this, Spinner.MODE_DROPDOWN);
        List<String> shown = new ArrayList<String>();
        for (String it : items) shown.add(L.t(it));
        ArrayAdapter<String> a = new ArrayAdapter<String>(this, android.R.layout.simple_spinner_item, shown);
        a.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        s.setAdapter(a);
        s.setBackground(U.roundStroke(0xFFF9FAFB, dp(14), dp(1), U.LINE));
        s.setPadding(dp(6), dp(6), dp(6), dp(6));
        parent.addView(s, U.lpm(this, -1, dp(50), 0, 0, 0, 0));
        return s;
    }
}
