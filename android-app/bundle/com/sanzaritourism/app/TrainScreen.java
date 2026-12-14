package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputFilter;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

/**
 * Two free train helpers opened from the Home row:
 *  - "where": Where is my train. Type a train number, the live running status page (ixigo, free) opens inside the app.
 *  - "pnr":   PNR Check. Type a 10 digit PNR, the app asks ConfirmTkt (same free service as the RAC/WL auto check)
 *             and shows every passenger's CNF / RAC / WL, coach and berth right here.
 */
public class TrainScreen extends Screen {
    public static final String WHERE = "where", PNR = "pnr";
    static final int ORANGE = 0xFFEF7B10, ORANGE_DARK = 0xFFD9650A, BLUE = 0xFF1D4ED8, BLUE_DARK = 0xFF1E3A8A;
    static final String PNR_API = "https://cttrainsapi.confirmtkt.com/api/v2/ctpro/mweb/";
    static final String LIVE_URL = "https://www.ixigo.com/trains/%s/running-status";
    /** railradar.in free JSON (NTES live data). Fields: data.trainName, status, lastUpdatedAt, currentLocation, nextHalt, route[]. */
    static final String RR_URL = "https://railradar.in/app/v1/trains/%s/live?haltsOnly=true";
    String liveNo = null;
    final Runnable refresh = new Runnable() { public void run() { if (liveNo != null && web == null && !isFinishing()) liveStatus(liveNo, false); } };

    String mode = WHERE;
    LinearLayout content, result;
    EditText input;
    SharedPreferences prefs;
    WebView web;
    final Handler ui = new Handler(Looper.getMainLooper());

    int dp(float v) { return U.dp(this, v); }
    boolean pnr() { return PNR.equals(mode); }

    @Override
    public void onCreate(Bundle state) {
        String m = getIntent().getStringExtra("mode");
        if (PNR.equals(m)) mode = PNR;
        Ga.screen(this, pnr() ? "PNR check" : "Where is my train");
        Fonts.init(this);
        L.ensure(this);
        prefs = getSharedPreferences("sanzari", MODE_PRIVATE);
        getActivity().setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));
        getWindow().setStatusBarColor(pnr() ? BLUE_DARK : ORANGE_DARK);
        getWindow().setNavigationBarColor(U.BG);
        showForm();
        String pre = getIntent().getStringExtra("value");
        if (pre != null && pre.length() > 0) { input.setText(pre); go(); }
    }

    @Override public void onBackPressed() {
        if (web == null && livePage != null) {
            stopLoops();
            ui.removeCallbacks(refresh);
            livePage = null; liveScroll = null; liveNo = null; passedOpen = false; lastPct = 0f;
            getWindow().setStatusBarColor(pnr() ? BLUE_DARK : ORANGE_DARK);
            showForm();
            return;
        }
        if (web != null) {
            if (web.canGoBack()) { web.goBack(); return; }
            web.destroy();
            web = null;
            showForm();
            return;
        }
        super.onBackPressed();
    }

    @Override public void onDestroy() { stopLoops(); ui.removeCallbacks(refresh); if (web != null) web.destroy(); }
    @Override public void onPause() { ui.removeCallbacks(refresh); ui.removeCallbacks(tick); }
    @Override public void onResume() { if (liveNo != null && web == null) { ui.removeCallbacks(refresh); ui.postDelayed(refresh, 1500); if (livePage != null) { ui.removeCallbacks(tick); updateCountdown(); ui.postDelayed(tick, 20000); } } }

    // ---------------- form ----------------

    void showForm() {
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        sv.setBackgroundColor(U.BG);
        content = U.col(this);
        content.setPadding(0, 0, 0, dp(32));
        sv.addView(content);
        setContentView(sv);

        content.addView(header());
        content.addView(formCard());
        result = U.col(this);
        content.addView(result);
        TextView note = U.small(this, L.t(pnr()
                ? "Status ConfirmTkt ki free service se aata hai. Final status IRCTC ka hi maana jayega."
                : "Live status Indian Railways (NTES) ke free data se aata hai. Kabhi kabhi 5-10 min purana ho sakta hai."));
        note.setGravity(Gravity.CENTER);
        note.setPadding(dp(28), dp(14), dp(28), 0);
        content.addView(note);
    }

    View header() {
        LinearLayout h = U.col(this);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                pnr() ? new int[]{BLUE_DARK, BLUE} : new int[]{0xFFF59E0B, ORANGE});
        float r = dp(30);
        g.setCornerRadii(new float[]{0, 0, 0, 0, r, r, r, r});
        h.setBackground(g);
        h.setPadding(dp(20), dp(14), dp(20), dp(26));
        h.addView(backButton());
        TextView title = U.text(this, (pnr() ? "🎫  " : "📍  ") + L.t(pnr() ? "PNR Check" : "Where is my train"), 25, Color.WHITE, U.BOLD);
        title.setPadding(0, dp(14), 0, 0);
        h.addView(title);
        TextView sub = U.text(this, L.t(pnr()
                ? "10 digit PNR daalo, seat aur WL status turant"
                : "Train number daalo, live jagah aur late time dekho"), 14, 0xE6FFFFFF, U.REGULAR);
        sub.setPadding(0, dp(6), 0, 0);
        h.addView(sub);
        return h;
    }

    View backButton() {
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(0x26FFFFFF, dp(21)), 0x33FFFFFF));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, Color.WHITE, 22), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { onBackPressed(); } });
        back.setLayoutParams(new LinearLayout.LayoutParams(dp(42), dp(42)));
        return back;
    }

    View formCard() {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(20)));
        c.setElevation(dp(2));
        c.setPadding(dp(16), dp(16), dp(16), dp(16));
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 16, 16, 0));

        c.addView(U.text(this, L.t(pnr() ? "PNR number" : "Train number"), 12.5f, U.MUTED, U.MEDIUM));
        input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_NUMBER);
        input.setFilters(new InputFilter[]{new InputFilter.LengthFilter(pnr() ? 10 : 5)});
        input.setHint(pnr() ? "10 digit PNR" : "e.g. 19116");
        input.setTextSize(20);
        input.setTypeface(U.BOLD);
        input.setTextColor(U.INK);
        input.setLetterSpacing(0.08f);
        input.setSingleLine(true);
        input.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
        input.setBackground(U.roundStroke(Color.WHITE, dp(12), dp(1.5f), 0xFFD1D5DB));
        input.setPadding(dp(14), dp(12), dp(14), dp(12));
        input.setOnEditorActionListener(new TextView.OnEditorActionListener() {
            public boolean onEditorAction(TextView v, int a, android.view.KeyEvent e) { go(); return true; }
        });
        c.addView(input, U.lpm(this, -1, -2, 0, 6, 0, 0));

        // quick picks: this customer's own tickets first, then recent searches
        List<String[]> picks = picks();
        if (!picks.isEmpty()) {
            android.widget.HorizontalScrollView hs = new android.widget.HorizontalScrollView(this);
            hs.setHorizontalScrollBarEnabled(false);
            LinearLayout row = U.row(this);
            for (final String[] p : picks) {
                TextView chip = U.chip(this, p[1], 0xFFFFF1E3, ORANGE);
                chip.setTypeface(U.BOLD);
                chip.setPadding(dp(12), dp(7), dp(12), dp(7));
                chip.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) { input.setText(p[0]); go(); }
                });
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
                lp.rightMargin = dp(8);
                row.addView(chip, lp);
            }
            hs.addView(row);
            c.addView(hs, U.lpm(this, -1, -2, 0, 10, 0, 0));
        }

        TextView btn = U.button(this, L.t(pnr() ? "Status check karo" : "Live status dekho"), U.GREEN, Color.WHITE, 0);
        btn.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(); } });
        c.addView(btn, U.lpm(this, -1, -2, 0, 14, 0, 0));
        return c;
    }

    /** {value, label} quick picks. */
    List<String[]> picks() {
        List<String[]> out = new ArrayList<String[]>();
        LinkedHashSet<String> seen = new LinkedHashSet<String>();
        try {
            for (Fire.Ticket t : Fire.parseTickets(prefs.getString("tickets_cache", "[]"))) {
                if (!"train".equals(t.type)) continue;
                String v = pnr() ? t.pnr.replaceAll("\\D", "") : t.trainNo.replaceAll("\\D", "");
                if (v.length() == 0 || !seen.add(v)) continue;
                out.add(new String[]{v, (pnr() ? L.t("Mera PNR") : L.t("Meri train")) + ": " + v});
            }
        } catch (Exception ignored) { }
        for (String v : prefs.getString(pnr() ? "recent_pnr" : "recent_train", "").split(",")) {
            if (v.length() == 0 || !seen.add(v)) continue;
            out.add(new String[]{v, "↺ " + v});
            if (out.size() >= 6) break;
        }
        return out;
    }

    void remember(String v) {
        String key = pnr() ? "recent_pnr" : "recent_train";
        StringBuilder sb = new StringBuilder(v);
        int n = 1;
        for (String o : prefs.getString(key, "").split(",")) {
            if (o.length() == 0 || o.equals(v) || n >= 4) continue;
            sb.append(',').append(o);
            n++;
        }
        prefs.edit().putString(key, sb.toString()).apply();
    }

    void hideKeyboard() {
        try {
            InputMethodManager im = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
            im.hideSoftInputFromWindow(input.getWindowToken(), 0);
        } catch (Exception ignored) { }
    }

    void go() {
        String v = input.getText().toString().replaceAll("\\D", "");
        if (pnr() && v.length() != 10) { message(L.t("PNR 10 digit ka hota hai. Ticket ke upar dekho."), true); return; }
        if (!pnr() && (v.length() < 4 || v.length() > 5)) { message(L.t("Train number 5 digit ka hota hai, jaise 19116."), true); return; }
        hideKeyboard();
        remember(v);
        Ga.event(this, pnr() ? "pnr_check" : "train_live_status");
        if (pnr()) checkPnr(v); else liveStatus(v, true);
    }

    void message(String s, boolean warn) {
        result.removeAllViews();
        TextView t = U.body(this, s);
        t.setTextColor(warn ? 0xFFB45309 : U.INK);
        t.setPadding(dp(4), 0, dp(4), 0);
        LinearLayout c = card();
        c.addView(t);
        result.addView(c);
    }

    LinearLayout card() {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(20)));
        c.setElevation(dp(2));
        c.setPadding(dp(16), dp(16), dp(16), dp(16));
        c.setLayoutParams(U.lpm(this, -1, -2, 16, 14, 16, 0));
        return c;
    }

    // ---------------- where is my train ----------------

    /** Our own live status screen from railradar's free JSON; falls back to the ixigo page. Refreshes every minute. */
    void liveStatus(final String no, boolean showLoading) {
        ui.removeCallbacks(refresh);
        liveNo = no;
        if (showLoading) {
            result.removeAllViews();
            LinearLayout c = card();
            c.setGravity(Gravity.CENTER);
            c.addView(new ProgressBar(this));
            TextView w = U.small(this, L.t("Train ki live jagah la rahe hain..."));
            w.setPadding(0, dp(8), 0, 0);
            c.addView(w);
            result.addView(c);
        }
        new Thread(new Runnable() {
            public void run() {
                JSONObject d = null;
                String err = null;
                try { d = fetchLive(no); } catch (Exception e) { err = e.getMessage(); }
                final JSONObject fd = d;
                final String fe = err;
                ui.post(new Runnable() {
                    public void run() {
                        if (isFinishing() || web != null || !no.equals(liveNo)) return;
                        if (fd != null) showLive(no, fd);
                        else if (livePage != null) { ui.removeCallbacks(refresh); ui.postDelayed(refresh, 60000); }
                        else showLiveError(no, fe);
                    }
                });
            }
        }).start();
    }

    static JSONObject fetchLive(String no) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(String.format(RR_URL, no)).openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(20000);
        c.setRequestProperty("Accept", "application/json");
        c.setRequestProperty("User-Agent", "Mozilla/5.0");
        int code = c.getResponseCode();
        java.io.InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
        JSONObject r = new JSONObject(new String(Img.readAll(in), "UTF-8"));
        if (!r.optBoolean("success")) {
            JSONObject e = r.optJSONObject("error");
            throw new Exception(e != null ? e.optString("message", "") : "");
        }
        JSONObject d = r.getJSONObject("data");
        if (d.optJSONArray("route") == null || d.optJSONArray("route").length() == 0) throw new Exception("");
        return d;
    }

    void showLiveError(final String no, String err) {
        result.removeAllViews();
        LinearLayout c = card();
        String msg = err != null && err.toLowerCase().contains("not")
                ? L.t("Is train ka live status abhi nahi mila. Number sahi hai na?")
                : L.t("Abhi live status nahi mil paya. ixigo pe dekh lo.");
        c.addView(U.body(this, msg));
        TextView open = U.button(this, L.t("ixigo pe live dekho"), ORANGE, Color.WHITE, 0);
        open.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openLive(no); } });
        c.addView(open, U.lpm(this, -1, -2, 0, 12, 0, 0));
        result.addView(c);
    }

    static String hhmm(String iso) {
        if (iso == null || iso.length() < 16 || "null".equals(iso)) return "";
        return iso.substring(11, 16);
    }

    static String lateText(int m) {
        if (m <= 0) return L.t("Time pe");
        return (m >= 60 ? (m / 60) + " " + L.t("ghanta") + " " + (m % 60) + " min" : m + " min") + " " + L.t("late");
    }

    // ---------------- live page (My Trip style, design D) ----------------

    static final int G = 0xFF0B7A3E, G_LIGHT = 0xFFE7F5EC, O_LIGHT = 0xFFFFF1E3, LINE = 0xFFE5E7EB, GREY = 0xFF9CA3AF;
    LinearLayout livePage;
    ScrollView liveScroll;
    float lastPct = 0f;
    boolean passedOpen = false;
    JSONObject liveData;
    String nextArrIso = null;
    final java.util.List<TextView[]> countdowns = new java.util.ArrayList<TextView[]>();
    final java.util.List<android.animation.Animator> loops = new java.util.ArrayList<android.animation.Animator>();
    final Runnable tick = new Runnable() { public void run() { updateCountdown(); ui.postDelayed(this, 20000); } };

    void stopLoops() {
        for (android.animation.Animator a : loops) a.cancel();
        loops.clear();
        ui.removeCallbacks(tick);
    }

    android.animation.ObjectAnimator loop(View v, String prop, float... vals) {
        android.animation.ObjectAnimator a = android.animation.ObjectAnimator.ofFloat(v, prop, vals);
        a.setRepeatCount(android.animation.ValueAnimator.INFINITE);
        a.setRepeatMode(android.animation.ValueAnimator.REVERSE);
        a.setInterpolator(new android.view.animation.AccelerateDecelerateInterpolator());
        loops.add(a);
        return a;
    }

    /** Fade + rise in, one after another. */
    void enter(View v, int i, boolean first) {
        if (!first) return;
        v.setAlpha(0f);
        v.setTranslationY(dp(14));
        v.animate().alpha(1f).translationY(0).setStartDelay(60L * Math.min(i, 8)).setDuration(380)
                .setInterpolator(new android.view.animation.DecelerateInterpolator()).start();
    }

    TextView lbl(String s) {
        TextView t = U.text(this, s.toUpperCase(), 10.5f, GREY, U.BOLD);
        t.setLetterSpacing(0.08f);
        return t;
    }

    static java.util.Date iso(String s) {
        if (s == null || s.length() < 19 || "null".equals(s)) return null;
        try {
            String x = s.length() >= 25 ? s.substring(0, 22) + s.substring(23) : s; // +05:30 -> +0530
            return new java.text.SimpleDateFormat(x.length() > 19 ? "yyyy-MM-dd'T'HH:mm:ssZ" : "yyyy-MM-dd'T'HH:mm:ss", java.util.Locale.US).parse(x);
        } catch (Exception e) { return null; }
    }

    static String city(String name) {
        String n = name.replaceAll("(?i)\\s+(jn|junction|central|cantt|terminus|bg|mg)\\b.*$", "").trim();
        return n.length() == 0 ? name : n;
    }

    void showLive(final String no, JSONObject d) {
        boolean first = livePage == null;
        liveData = d;
        stopLoops();
        countdowns.clear();
        JSONArray route = d.optJSONArray("route");
        if (route == null) route = new JSONArray();
        int n = route.length();
        JSONObject where = d.optJSONObject("currentLocation");
        JSONObject next = d.optJSONObject("nextHalt");
        String nextCode = next == null ? "" : next.optString("stationCode", "");

        // state per halt: 0 passed, 1 at it, 2 ahead; nx = next stop index
        int[] states = new int[n];
        boolean hasStatus = false;
        for (int i = 0; i < n; i++) {
            String st = route.optJSONObject(i).optString("status", "");
            if (st.length() > 0) hasStatus = true;
            states[i] = "departed".equals(st) ? 0 : ("at-station".equals(st) || "arrived".equals(st)) ? 1 : 2;
        }
        int nx = -1;
        for (int i = 0; i < n; i++) if (nextCode.length() > 0 && nextCode.equals(route.optJSONObject(i).optString("stationCode"))) nx = i;
        if (!hasStatus) for (int i = 0; i < n; i++) states[i] = nx < 0 ? 2 : i < nx ? 0 : 2;
        if (nx < 0) for (int i = 0; i < n; i++) if (states[i] != 0) { nx = i; break; }
        int passed = 0;
        for (int i = 0; i < n; i++) if (states[i] == 0) passed++;

        JSONObject o = route.optJSONObject(0), z = route.optJSONObject(n - 1);
        double total = z.optDouble("distance", 0);
        double done = where != null ? where.optDouble("distanceFromOriginKm", -1) : -1;
        if (done < 0 && nx > 0) done = route.optJSONObject(nx - 1).optDouble("distance", 0);
        if (done < 0) done = 0;
        float pct = total > 0 ? (float) Math.max(0, Math.min(1, done / total)) : 0f;
        int delay = d.optInt("delayMinutes", -1);
        if (delay < 0 && nx >= 0) delay = route.optJSONObject(nx).optInt("delayArrival", 0);
        String status = d.optString("status", "").toLowerCase();
        boolean notStarted = status.contains("not") || status.contains("sched") || (passed == 0 && done <= 0 && !"running".equals(status));
        boolean ended = nx < 0 || status.contains("complet") || status.contains("end");

        LinearLayout page = U.col(this);
        page.setPadding(0, 0, 0, dp(28));

        // ---- dark green head
        LinearLayout head = U.col(this);
        head.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0xFF1E3A2F, 0xFF2D5A45}));
        head.setPadding(dp(16), dp(14), dp(16), dp(86));
        LinearLayout hr = U.row(this);
        hr.setGravity(Gravity.CENTER_VERTICAL);
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(Color.WHITE, dp(20)), 0x22000000));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER);
        back.addView(U.icon(this, R.drawable.ic_back, U.INK, 20), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { onBackPressed(); } });
        hr.addView(back, new LinearLayout.LayoutParams(dp(40), dp(40)));
        TextView ttl = U.text(this, L.t("Where is my train"), 17, Color.WHITE, U.BOLD);
        ttl.setPadding(dp(12), 0, 0, 0);
        hr.addView(ttl, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout live = U.row(this);
        live.setGravity(Gravity.CENTER_VERTICAL);
        live.setBackground(U.round(Color.WHITE, dp(14)));
        live.setPadding(dp(10), dp(5), dp(11), dp(5));
        View dot = new View(this);
        dot.setBackground(U.round(0xFF22C55E, dp(4)));
        live.addView(dot, new LinearLayout.LayoutParams(dp(8), dp(8)));
        loop(dot, "alpha", 1f, 0.25f).setDuration(800);
        String upd = hhmm(d.optString("lastUpdatedAt", null));
        TextView lt = U.text(this, "  LIVE" + (upd.length() > 0 ? " " + upd : ""), 11, G, U.BOLD);
        live.addView(lt);
        hr.addView(live);
        head.addView(hr);
        page.addView(head);

        // ---- boarding-pass card
        LinearLayout pass = U.col(this);
        pass.setBackground(U.round(Color.WHITE, dp(22)));
        pass.setElevation(dp(4));
        U.clip(pass, dp(22));
        LinearLayout.LayoutParams plp = U.lpm(this, -1, -2, 14, 0, 14, 0);
        plp.topMargin = -dp(72);
        LinearLayout strip = U.row(this);
        android.graphics.drawable.GradientDrawable sbg = new android.graphics.drawable.GradientDrawable();
        sbg.setColor(G); float sr = dp(18);
        sbg.setCornerRadii(new float[]{sr, sr, sr, sr, 0, 0, 0, 0});
        strip.setBackground(sbg);
        strip.setPadding(dp(16), dp(9), dp(16), dp(9));
        TextView s1 = U.text(this, L.t("LIVE TRAIN"), 11, Color.WHITE, U.BOLD);
        s1.setLetterSpacing(0.08f);
        strip.addView(s1, new LinearLayout.LayoutParams(0, -2, 1));
        TextView s2 = U.text(this, (notStarted ? L.t("Abhi chali nahi") : ended ? L.t("Safar poora") : lateText(delay)).toUpperCase(), 11,
                delay > 0 && !notStarted && !ended ? 0xFFFDBA74 : 0xFFBBF7D0, U.BOLD);
        s2.setLetterSpacing(0.06f);
        strip.addView(s2);
        pass.addView(strip);

        LinearLayout pb = U.col(this);
        pb.setPadding(dp(18), dp(14), dp(18), dp(16));
        pb.addView(lbl(L.t("Train")));
        String tn = d.optString("trainName", "");
        TextView tname = U.text(this, no + " · " + (tn.equals(tn.toUpperCase()) ? titleCase(tn) : tn), 18, U.INK, U.BOLD);
        tname.setPadding(0, dp(2), 0, 0);
        pb.addView(tname);

        // codes + progress
        LinearLayout codes = U.row(this);
        codes.setGravity(Gravity.CENTER_VERTICAL);
        codes.setPadding(0, dp(12), 0, 0);
        LinearLayout lc = U.col(this);
        lc.addView(U.text(this, o.optString("stationCode"), 28, G, U.BOLD));
        String od = hhmm(o.optString("actualDeparture", o.optString("scheduledDeparture", null)));
        lc.addView(U.small(this, city(stn(o.optString("stationName"))) + (od.length() > 0 ? " · " + od : "")));
        codes.addView(lc);
        final FrameLayout track = new FrameLayout(this);
        View dash = new View(this) {
            final android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
            { p.setColor(0xFFD1D5DB); p.setStrokeWidth(U.dp(getContext(), 2)); p.setPathEffect(new android.graphics.DashPathEffect(new float[]{U.dp(getContext(), 5), U.dp(getContext(), 4)}, 0)); }
            @Override protected void onDraw(android.graphics.Canvas c) { c.drawLine(0, getHeight() / 2f, getWidth(), getHeight() / 2f, p); }
        };
        track.addView(dash, new FrameLayout.LayoutParams(-1, dp(4), Gravity.CENTER_VERTICAL));
        final View fill = new View(this);
        fill.setBackground(U.round(ORANGE, dp(2)));
        fill.setPivotX(0);
        track.addView(fill, new FrameLayout.LayoutParams(-1, dp(3), Gravity.CENTER_VERTICAL));
        final FrameLayout engine = new FrameLayout(this);
        engine.setBackground(U.round(Color.WHITE, dp(14)));
        engine.addView(U.icon(this, R.drawable.ic_train, ORANGE, 20), new FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER));
        track.addView(engine, new FrameLayout.LayoutParams(dp(28), dp(28), Gravity.CENTER_VERTICAL));
        LinearLayout.LayoutParams tlp = new LinearLayout.LayoutParams(0, dp(30), 1);
        tlp.leftMargin = dp(10);
        tlp.rightMargin = dp(10);
        codes.addView(track, tlp);
        LinearLayout rc = U.col(this);
        rc.setGravity(Gravity.END);
        TextView zc = U.text(this, z.optString("stationCode"), 28, G, U.BOLD);
        zc.setGravity(Gravity.END);
        rc.addView(zc);
        String za = hhmm(z.optString("actualArrival", z.optString("scheduledArrival", null)));
        TextView zs = U.small(this, city(stn(z.optString("stationName"))) + (za.length() > 0 ? " · " + za : ""));
        zs.setGravity(Gravity.END);
        rc.addView(zs);
        codes.addView(rc);
        pb.addView(codes);
        final float from = first ? 0f : lastPct, to = pct;
        lastPct = pct;
        track.post(new Runnable() {
            public void run() {
                final int w = track.getWidth(), ew = dp(28);
                android.animation.ValueAnimator va = android.animation.ValueAnimator.ofFloat(from, to);
                va.setDuration(1200);
                va.setInterpolator(new android.view.animation.DecelerateInterpolator(1.6f));
                va.addUpdateListener(new android.animation.ValueAnimator.AnimatorUpdateListener() {
                    public void onAnimationUpdate(android.animation.ValueAnimator a) {
                        float f = (Float) a.getAnimatedValue();
                        fill.setScaleX(f);
                        engine.setTranslationX(Math.max(0, f * w - ew / 2f));
                    }
                });
                va.start();
            }
        });
        if (!notStarted && !ended) loop(engine, "translationY", -dp(1.5f), dp(1.5f)).setDuration(600);

        // facts grid
        LinearLayout g1 = U.row(this), g2 = U.row(this);
        g1.setPadding(0, dp(14), 0, 0);
        g2.setPadding(0, dp(12), 0, 0);
        String nowAt = where != null ? stn(where.optString("stationName", "")) : "";
        if (nowAt.length() == 0 && nx > 0) nowAt = stn(route.optJSONObject(nx - 1).optString("stationName"));
        int spd = where != null ? where.optInt("speedKmh", -1) : -1;
        g1.addView(fact(L.t("Abhi yahan"), notStarted ? city(stn(o.optString("stationName"))) : nowAt), new LinearLayout.LayoutParams(0, -2, 1));
        g1.addView(fact(L.t("Speed"), spd > 0 ? spd + " km/h" : notStarted || ended ? "–" : L.t("Ruki hai")), new LinearLayout.LayoutParams(0, -2, 1));
        g2.addView(fact(L.t("Chal li"), Math.round(done) + " km · " + Math.round(pct * 100) + "%"), new LinearLayout.LayoutParams(0, -2, 1));
        g2.addView(fact(L.t("Baaki"), Math.max(0, Math.round(total - done)) + " km"), new LinearLayout.LayoutParams(0, -2, 1));
        pb.addView(g1);
        pb.addView(g2);

        // next stop countdown
        if (nx >= 0 && !ended) {
            JSONObject ns = route.optJSONObject(nx);
            View dv = dashed();
            pb.addView(dv, U.lpm(this, -1, dp(2), 0, 14, 0, 12));
            pb.addView(lbl(city(stn(ns.optString("stationName"))) + " " + L.t("pahunchegi")));
            nextArrIso = ns.optString("actualArrival", ns.optString("scheduledArrival", ns.optString("actualDeparture", null)));
            LinearLayout boxes = U.row(this);
            boxes.setPadding(0, dp(8), 0, 0);
            TextView[] h = box(boxes, "00", L.t("hrs"), 0);
            TextView[] m = box(boxes, "00", L.t("min"), 8);
            String pf = ns.optString("platform", "");
            box(boxes, pf.length() > 0 && !"null".equals(pf) ? "PF " + pf : "–", L.t("platform"), 8);
            box(boxes, hhmm(nextArrIso), L.t("time"), 8);
            countdowns.add(new TextView[]{h[0], m[0]});
            pb.addView(boxes);
            updateCountdown();
            ui.postDelayed(tick, 20000);
        }
        pass.addView(pb);
        page.addView(pass, plp);
        enter(pass, 0, first);

        // coach order
        String rake = o.optString("coachPosition", "");
        if (rake.length() == 0 || "null".equals(rake)) for (int i = 0; i < n && rake.length() == 0; i++) rake = route.optJSONObject(i).optString("coachPosition", "");
        if (rake.length() > 0 && !"null".equals(rake)) {
            View cc = coachCard(no, rake.split("-"), null);
            page.addView(cc);
            enter(cc, 1, first);
        }

        // station by station
        LinearLayout sh = U.row(this);
        sh.setGravity(Gravity.BOTTOM);
        sh.setPadding(dp(16), dp(20), dp(16), dp(6));
        sh.addView(U.text(this, L.t("Station by station"), 19, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        sh.addView(U.small(this, n + " " + L.t("stops") + " · " + Math.round(total) + " km"));
        page.addView(sh);

        final LinearLayout list = U.col(this);
        list.setPadding(dp(14), 0, dp(14), 0);
        int hideUpTo = passedOpen || passed <= 3 ? 0 : passed - 1; // keep the last passed one visible
        if (hideUpTo > 0) {
            LinearLayout more = U.row(this);
            more.setGravity(Gravity.CENTER_VERTICAL);
            more.setBackground(U.ripple(U.round(G_LIGHT, dp(14)), 0x220B7A3E));
            more.setPadding(dp(14), dp(11), dp(14), dp(11));
            more.addView(U.icon(this, R.drawable.ic_check, G, 18));
            TextView mt = U.text(this, "  " + hideUpTo + " " + L.t("stations nikal gayi"), 13.5f, G, U.BOLD);
            more.addView(mt, new LinearLayout.LayoutParams(0, -2, 1));
            more.addView(U.text(this, L.t("Dekho") + "  ›", 13, G, U.BOLD));
            more.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { passedOpen = true; if (liveData != null) showLive(no, liveData); }
            });
            list.addView(more, U.lpm(this, -1, -2, 0, 6, 0, 4));
        }
        int k = 2;
        for (int i = hideUpTo; i < n; i++) {
            View r = stopRow(route.optJSONObject(i), i, i == nx ? 3 : states[i], i == hideUpTo, i == n - 1, where, nowAt);
            list.addView(r);
            enter(r, k++, first);
        }
        page.addView(list);

        TextView foot = U.text(this, "↻  " + L.t("Har 1 minute me apne aap update hota hai") + "\n" + L.t("Live status Indian Railways (NTES) ke free data se aata hai. Kabhi kabhi 5-10 min purana ho sakta hai."), 11.5f, GREY, U.REGULAR);
        foot.setGravity(Gravity.CENTER);
        foot.setPadding(dp(24), dp(16), dp(24), 0);
        page.addView(foot);

        int keepY = liveScroll != null ? liveScroll.getScrollY() : 0;
        liveScroll = new ScrollView(this);
        liveScroll.setVerticalScrollBarEnabled(false);
        liveScroll.setBackgroundColor(0xFFF3F4F1);
        liveScroll.addView(page);
        livePage = page;
        setContentView(liveScroll);
        getWindow().setStatusBarColor(0xFF1E3A2F);
        if (!first) { final int y = keepY; liveScroll.post(new Runnable() { public void run() { liveScroll.scrollTo(0, y); } }); }
        for (android.animation.Animator a : loops) a.start();

        ui.removeCallbacks(refresh);
        ui.postDelayed(refresh, 60000);
    }

    View fact(String label, String value) {
        LinearLayout c = U.col(this);
        c.addView(lbl(label));
        TextView v = U.text(this, value, 15, U.INK, U.BOLD);
        v.setPadding(0, dp(3), dp(6), 0);
        c.addView(v);
        return c;
    }

    View dashed() {
        return new View(this) {
            final android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
            { p.setColor(0xFFE5E7EB); p.setStrokeWidth(U.dp(getContext(), 1.5f)); p.setPathEffect(new android.graphics.DashPathEffect(new float[]{U.dp(getContext(), 5), U.dp(getContext(), 4)}, 0)); }
            @Override protected void onDraw(android.graphics.Canvas c) { c.drawLine(0, getHeight() / 2f, getWidth(), getHeight() / 2f, p); }
        };
    }

    TextView[] box(LinearLayout row, String big, String small, int left) {
        LinearLayout b = U.col(this);
        b.setGravity(Gravity.CENTER);
        b.setBackground(U.round(O_LIGHT, dp(12)));
        b.setPadding(0, dp(8), 0, dp(8));
        TextView v = U.text(this, big, 20, ORANGE, U.BOLD);
        v.setGravity(Gravity.CENTER);
        b.addView(v);
        TextView l = U.text(this, small, 10.5f, ORANGE, U.MEDIUM);
        l.setGravity(Gravity.CENTER);
        b.addView(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
        lp.leftMargin = dp(left);
        row.addView(b, lp);
        return new TextView[]{v, l};
    }

    /** Hours/minutes to the next stop; the minute digit flips with a small fade when it changes. */
    void updateCountdown() {
        java.util.Date t = iso(nextArrIso);
        if (t == null) return;
        long mins = Math.max(0, (t.getTime() - System.currentTimeMillis()) / 60000L);
        String hh = String.format(java.util.Locale.US, "%02d", mins / 60), mm = String.format(java.util.Locale.US, "%02d", mins % 60);
        for (TextView[] c : countdowns) {
            flip(c[0], hh);
            flip(c[1], mm);
        }
    }

    void flip(final TextView v, final String s) {
        if (s.contentEquals(v.getText())) return;
        if ("00".contentEquals(v.getText())) { v.setText(s); return; }
        v.animate().alpha(0f).translationY(-dp(4)).setDuration(150).withEndAction(new Runnable() {
            public void run() { v.setText(s); v.setTranslationY(dp(4)); v.animate().alpha(1f).translationY(0).setDuration(180).start(); }
        }).start();
    }

    /** Coaches from the engine; the customer's own coach (from their ticket on this train) glows saffron. */
    View coachCard(String no, String[] rake, String forced) {
        String mine = forced != null ? forced : "";
        if (forced == null) try {
            for (Fire.Ticket t : Fire.parseTickets(prefs.getString("tickets_cache", "[]"))) {
                if (!no.equals(t.trainNo.replaceAll("\\D", ""))) continue;
                for (String[] p : t.pax) if (p.length > 4 && p[4] != null && p[4].length() > 0) { mine = p[4].trim().toUpperCase(); break; }
                if (mine.length() > 0) break;
            }
        } catch (Exception ignored) { }
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(18)));
        c.setElevation(dp(1));
        c.setPadding(dp(14), dp(12), dp(14), dp(14));
        LinearLayout t = U.row(this);
        t.addView(U.text(this, L.t("Coach kahan lagega"), 14.5f, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        t.addView(U.small(this, L.t("Engine ← aage")));
        c.addView(t);
        final android.widget.HorizontalScrollView hs = new android.widget.HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        LinearLayout row = U.row(this);
        int mineIdx = -1;
        View mineView = null;
        for (int i = 0; i < rake.length; i++) {
            String k = rake[i].trim().toUpperCase();
            if (k.length() == 0) continue;
            boolean eng = k.startsWith("ENG") || k.equals("L");
            boolean me = k.equals(mine);
            TextView v = U.text(this, eng ? "ENG" : k, 10.5f, me || eng ? Color.WHITE : k.matches("^(A|H|HA|B|M|C|E)\\d*.*") ? (k.startsWith("A") || k.startsWith("H") ? 0xFF9A3412 : G) : 0xFF374151, U.BOLD);
            v.setGravity(Gravity.CENTER);
            v.setBackground(U.round(me ? ORANGE : eng ? U.INK : (k.startsWith("A") || k.startsWith("H")) ? O_LIGHT : k.matches("^(B|M|C|E)\\d+$") ? G_LIGHT : 0xFFF3F4F6, dp(7)));
            v.setPadding(dp(7), 0, dp(7), 0);
            v.setMinWidth(dp(eng ? 40 : 30));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, dp(28));
            lp.rightMargin = dp(4);
            row.addView(v, lp);
            if (me) { mineIdx = i; mineView = v; loop(v, "alpha", 1f, 0.7f).setDuration(900); }
        }
        hs.addView(row);
        c.addView(hs, U.lpm(this, -1, -2, 0, 10, 0, 0));
        if (mineView != null) {
            TextView y = U.text(this, String.format(L.t("Aapka coach %s · engine se %d number"), mine, mineIdx), 11.5f, ORANGE, U.MEDIUM);
            y.setPadding(0, dp(8), 0, 0);
            c.addView(y);
            final View mv = mineView;
            hs.post(new Runnable() { public void run() { hs.smoothScrollTo(Math.max(0, mv.getLeft() - dp(80)), 0); } });
        }
        c.setLayoutParams(U.lpm(this, -1, -2, 14, 12, 14, 0));
        return c;
    }

    /** One halt: number bubble on the line + a My Trip style card. state 0 passed, 1 at it, 2 ahead, 3 next stop. */
    View stopRow(JSONObject s, int idx, int state, boolean first, boolean last, JSONObject where, String nowAt) {
        boolean done = state == 0 || state == 1, nx = state == 3;
        LinearLayout row = U.row(this);

        // left rail
        LinearLayout rail = U.col(this);
        rail.setGravity(Gravity.CENTER_HORIZONTAL);
        View up = new View(this);
        up.setBackgroundColor(first ? Color.TRANSPARENT : done || nx ? G : LINE);
        rail.addView(up, new LinearLayout.LayoutParams(dp(2), dp(18)));
        FrameLayout bub = new FrameLayout(this);
        if (nx) {
            View ring = new View(this);
            ring.setBackground(U.round(0x55EF7B10, dp(17)));
            bub.addView(ring, new FrameLayout.LayoutParams(dp(34), dp(34), Gravity.CENTER));
            android.animation.ObjectAnimator a1 = loop(ring, "scaleX", 0.75f, 1.15f), a2 = loop(ring, "scaleY", 0.75f, 1.15f), a3 = loop(ring, "alpha", 0.9f, 0.2f);
            a1.setDuration(900); a2.setDuration(900); a3.setDuration(900);
        }
        View circle;
        if (done) {
            FrameLayout ck = new FrameLayout(this);
            ck.setBackground(U.round(G, dp(14)));
            ck.addView(U.icon(this, R.drawable.ic_check, Color.WHITE, 15), new FrameLayout.LayoutParams(dp(15), dp(15), Gravity.CENTER));
            circle = ck;
        } else {
            TextView num = U.text(this, String.valueOf(idx + 1), 12, nx ? Color.WHITE : GREY, U.BOLD);
            num.setGravity(Gravity.CENTER);
            num.setBackground(nx ? U.round(ORANGE, dp(14)) : U.roundStroke(Color.WHITE, dp(14), dp(2), LINE));
            circle = num;
        }
        bub.addView(circle, new FrameLayout.LayoutParams(dp(28), dp(28), Gravity.CENTER));
        rail.addView(bub, new LinearLayout.LayoutParams(dp(34), dp(34)));
        View down = new View(this);
        down.setBackgroundColor(last ? Color.TRANSPARENT : done ? G : LINE);
        rail.addView(down, new LinearLayout.LayoutParams(dp(2), 0, 1));
        row.addView(rail, new LinearLayout.LayoutParams(dp(34), -1));

        // card
        LinearLayout card = U.col(this);
        card.setBackground(nx ? U.roundStroke(Color.WHITE, dp(18), dp(2), ORANGE) : U.round(Color.WHITE, dp(18)));
        card.setElevation(dp(1));
        card.setPadding(dp(12), dp(12), dp(12), dp(10));
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        FrameLayout tile = new FrameLayout(this);
        tile.setBackground(U.round(done ? G_LIGHT : nx ? O_LIGHT : 0xFFF3F4F6, dp(14)));
        int icon = last ? R.drawable.ic_home : nx ? R.drawable.ic_place : R.drawable.ic_train;
        tile.addView(U.icon(this, icon, done ? G : nx ? ORANGE : GREY, 20), new FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER));
        top.addView(tile, new LinearLayout.LayoutParams(dp(44), dp(44)));
        LinearLayout mid = U.col(this);
        mid.setPadding(dp(12), 0, 0, 0);
        String tag = state == 1 ? L.t("Abhi yahan") : done ? L.t("Nikal gayi") : nx ? L.t("Agla stop") : L.t("Aage");
        LinearLayout tr = U.row(this);
        TextView tg = U.text(this, tag.toUpperCase(), 10.5f, done ? G : nx ? ORANGE : GREY, U.BOLD);
        tg.setLetterSpacing(0.06f);
        tr.addView(tg);
        double km = s.optDouble("distance", -1);
        if (km >= 0) tr.addView(U.text(this, "  ·  " + Math.round(km) + " km", 10.5f, GREY, U.MEDIUM));
        mid.addView(tr);
        TextView nm = U.text(this, stn(s.optString("stationName", s.optString("stationCode", ""))), 16, state == 2 ? 0xFF4B5563 : U.INK, U.BOLD);
        nm.setPadding(0, dp(2), 0, 0);
        mid.addView(nm);
        LinearLayout chips = U.row(this);
        chips.setPadding(0, dp(6), 0, 0);
        chips.addView(chip(s.optString("stationCode", "")));
        String pf = s.optString("platform", "");
        if (pf.length() > 0 && !"null".equals(pf)) chips.addView(chip("PF " + pf));
        mid.addView(chips);
        top.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));
        card.addView(top);

        // footer times
        card.addView(dashed(), U.lpm(this, -1, dp(2), 0, 10, 0, 8));
        LinearLayout ft = U.row(this);
        ft.setGravity(Gravity.CENTER_VERTICAL);
        boolean pred = state >= 2 && "predicted".equals(s.optString("provenance"));
        String arr = hhmm(s.optString("actualArrival", null)), dep = hhmm(s.optString("actualDeparture", null));
        if (arr.length() == 0) arr = hhmm(s.optString("scheduledArrival", null));
        if (dep.length() == 0) dep = hhmm(s.optString("scheduledDeparture", null));
        if (arr.length() > 0) ft.addView(timeText(L.t("Arr"), arr + (pred ? "*" : "")));
        if (dep.length() > 0 && !last) ft.addView(timeText(L.t("Dep"), dep + (pred ? "*" : "")));
        ft.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        int dl = last ? s.optInt("delayArrival", 0) : s.optInt("delayDeparture", s.optInt("delayArrival", 0));
        ft.addView(U.text(this, dl > 0 ? "+" + dl + " min" : L.t("Time pe"), 12, dl > 0 ? 0xFFB45309 : G, U.BOLD));
        card.addView(ft);

        if (nx && nowAt.length() > 0) {
            String sch = hhmm(s.optString("scheduledArrival", s.optString("scheduledDeparture", null)));
            TextView note = U.text(this, String.format(L.t("Train abhi %s pe hai. %s %s tak pahunchegi."), nowAt, city(stn(s.optString("stationName"))), arr)
                    + (sch.length() > 0 && !sch.equals(arr) ? " " + String.format(L.t("(Time %s tha)"), sch) : ""), 12, 0xFF9A3412, U.REGULAR);
            note.setBackground(U.round(0xFFFFF7ED, dp(10)));
            note.setPadding(dp(10), dp(8), dp(10), dp(8));
            card.addView(note, U.lpm(this, -1, -2, 0, 10, 0, 0));
        }
        LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(0, -2, 1);
        clp.leftMargin = dp(8);
        clp.topMargin = dp(6);
        clp.bottomMargin = dp(6);
        row.addView(card, clp);
        return row;
    }

    TextView chip(String s) {
        TextView c = U.text(this, s, 11.5f, 0xFF374151, U.MEDIUM);
        c.setBackground(U.round(0xFFF3F4F6, dp(9)));
        c.setPadding(dp(9), dp(4), dp(9), dp(4));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.rightMargin = dp(6);
        c.setLayoutParams(lp);
        return c;
    }

    View timeText(String l, String t) {
        TextView v = new TextView(this);
        v.setText(android.text.Html.fromHtml(l + " <b>" + t + "</b>"));
        v.setTextSize(12);
        v.setTextColor(0xFF6B7280);
        v.setPadding(0, 0, dp(14), 0);
        return v;
    }

    /** ixigo's free live running status page, inside the app under our own header. */
    void openLive(final String no) {
        ui.removeCallbacks(refresh);
        stopLoops();
        livePage = null; liveScroll = null;
        final String url = String.format(LIVE_URL, no);
        LinearLayout page = U.col(this);
        page.setBackgroundColor(Color.WHITE);
        LinearLayout bar = U.row(this);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{0xFFF59E0B, ORANGE}));
        bar.setPadding(dp(14), dp(10), dp(14), dp(10));
        bar.addView(backButton());
        TextView t = U.text(this, L.t("Train") + " " + no + " · " + L.t("Live status"), 17, Color.WHITE, U.BOLD);
        t.setPadding(dp(12), 0, 0, 0);
        bar.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        TextView ext = U.chip(this, L.t("Browser"), 0x26FFFFFF, Color.WHITE);
        ext.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.open(TrainScreen.this, url); } });
        bar.addView(ext);
        page.addView(bar);

        final ProgressBar pb = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        pb.setIndeterminate(true);
        page.addView(pb, new LinearLayout.LayoutParams(-1, dp(4)));

        try {
            web = new WebView(getActivity());
        } catch (Throwable e) {
            web = null;
            U.open(this, url);
            return;
        }
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String u) {
                // stay on the running status pages; anything else (app installs, ads, bookings) opens outside
                if (u.startsWith("https://www.ixigo.com/trains/") || u.startsWith("https://www.ixigo.com/search/result/train/")) return false;
                if (u.startsWith("http")) { U.open(TrainScreen.this, u); return true; }
                return true;
            }
            @Override public void onPageFinished(WebView v, String u) { pb.setVisibility(View.GONE); }
        });
        page.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(page);
        web.loadUrl(url);
    }

    // ---------------- PNR ----------------

    void checkPnr(final String pnr) {
        result.removeAllViews();
        LinearLayout c = card();
        c.setGravity(Gravity.CENTER);
        c.addView(new ProgressBar(this));
        TextView w = U.small(this, L.t("PNR status la rahe hain..."));
        w.setPadding(0, dp(8), 0, 0);
        c.addView(w);
        result.addView(c);
        new Thread(new Runnable() {
            public void run() {
                JSONObject d = null;
                String err = null;
                try {
                    d = fetchPnr(pnr);
                    if (d.optJSONArray("passengerStatus") == null || d.optJSONArray("passengerStatus").length() == 0) {
                        err = d.optString("error", "");
                        d = null;
                    }
                } catch (Exception e) { err = ""; }
                final JSONObject fd = d;
                final String fe = err;
                ui.post(new Runnable() {
                    public void run() {
                        if (isFinishing()) return;
                        if (fd != null) showPnr(pnr, fd); else showPnrError(pnr, fe);
                    }
                });
            }
        }).start();
    }

    static JSONObject fetchPnr(String pnr) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(PNR_API + pnr).openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(25000);
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json");
        OutputStream o = c.getOutputStream();
        o.write("{\"proPlanName\":\"CP7\"}".getBytes("UTF-8"));
        o.close();
        if (c.getResponseCode() >= 400) throw new Exception("HTTP " + c.getResponseCode());
        String raw = new String(Img.readAll(c.getInputStream()), "UTF-8");
        return new JSONObject(raw).getJSONObject("data").getJSONObject("pnrResponse");
    }

    void showPnrError(final String pnr, String err) {
        result.removeAllViews();
        LinearLayout c = card();
        String msg = err != null && err.toLowerCase().contains("flushed")
                ? L.t("Ye PNR purana ho gaya hai (safar khatam), ab status nahi milta.")
                : err != null && err.toLowerCase().contains("invalid")
                ? L.t("Ye PNR galat lag raha hai. Ticket pe 10 digit PNR dobara dekho.")
                : L.t("Abhi status nahi mil paya. Thodi der baad try karo ya ConfirmTkt pe dekho.");
        TextView t = U.body(this, msg);
        c.addView(t);
        TextView open = U.outlineButton(this, L.t("ConfirmTkt pe dekho"), U.GREEN, 0);
        open.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.open(TrainScreen.this, TicketCard.PNR_URL + pnr); } });
        c.addView(open, U.lpm(this, -1, -2, 0, 12, 0, 0));
        result.addView(c);
    }

    /** 0 confirmed, 1 RAC, 2 waiting, 3 cancelled / other. */
    static int kind(String st) {
        if (st.startsWith("CNF")) return 0;
        if (st.startsWith("RAC")) return 1;
        if (st.startsWith("WL")) return 2;
        return 3;
    }

    static final int AMBER = 0xFFB45309, AMBER_LIGHT = 0xFFFEF3C7, RED = 0xFFB91C1C, RED_LIGHT = 0xFFFEE2E2;
    static int kindColor(int k) { return k == 0 ? G : k == 1 ? AMBER : k == 2 ? RED : 0xFF4B5563; }
    static int kindLight(int k) { return k == 0 ? G_LIGHT : k == 1 ? AMBER_LIGHT : k == 2 ? RED_LIGHT : 0xFFF3F4F6; }

    static String nn(JSONObject d, String k) {
        String v = d.optString(k, "").trim();
        return "null".equals(v) ? "" : v;
    }

    /** PNR result as its own page, same family as My Trip / live train: green head, boarding-pass card, one card per passenger. */
    void showPnr(final String pnr, JSONObject d) {
        stopLoops();
        LinearLayout page = U.col(this);
        page.setPadding(0, 0, 0, dp(28));

        JSONArray ps = d.optJSONArray("passengerStatus");
        int n = ps == null ? 0 : ps.length();
        int[] kinds = new int[n];
        String[] sts = new String[n];
        int cnf = 0, worst = 0;
        StringBuilder coaches = new StringBuilder();
        for (int i = 0; i < n; i++) {
            JSONObject p = ps.optJSONObject(i);
            sts[i] = p == null ? "-" : status(p);
            kinds[i] = kind(sts[i]);
            if (kinds[i] == 0) cnf++;
            worst = Math.max(worst, kinds[i] == 3 ? 2 : kinds[i]);
            String co = p == null ? "" : nn(p, "currentCoachId").toUpperCase();
            if (kinds[i] == 0 && co.length() > 0 && coaches.length() == 0) coaches.append(co);
        }
        boolean cancelled = d.optBoolean("trainCancelledFlag");
        if (cancelled) worst = 2;
        boolean chart = d.optBoolean("chartPrepared");

        // ---- head
        LinearLayout head = U.col(this);
        head.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0xFF1E3A2F, 0xFF2D5A45}));
        head.setPadding(dp(16), dp(14), dp(16), dp(86));
        LinearLayout hr = U.row(this);
        hr.setGravity(Gravity.CENTER_VERTICAL);
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(Color.WHITE, dp(20)), 0x22000000));
        back.addView(U.icon(this, R.drawable.ic_back, U.INK, 20), new FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER));
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { onBackPressed(); } });
        hr.addView(back, new LinearLayout.LayoutParams(dp(40), dp(40)));
        TextView ttl = U.text(this, L.t("PNR Check"), 17, Color.WHITE, U.BOLD);
        ttl.setPadding(dp(12), 0, 0, 0);
        hr.addView(ttl, new LinearLayout.LayoutParams(0, -2, 1));
        TextView pc = U.text(this, "PNR " + pnr, 11, G, U.BOLD);
        pc.setBackground(U.round(Color.WHITE, dp(14)));
        pc.setPadding(dp(11), dp(6), dp(11), dp(6));
        hr.addView(pc);
        head.addView(hr);
        page.addView(head);

        // ---- boarding-pass card
        LinearLayout pass = U.col(this);
        pass.setBackground(U.round(Color.WHITE, dp(22)));
        pass.setElevation(dp(4));
        U.clip(pass, dp(22));
        LinearLayout.LayoutParams plp = U.lpm(this, -1, -2, 14, 0, 14, 0);
        plp.topMargin = -dp(72);
        LinearLayout strip = U.row(this);
        strip.setGravity(Gravity.CENTER_VERTICAL);
        GradientDrawable sbg = new GradientDrawable();
        sbg.setColor(kindColor(worst));
        float sr = dp(18);
        sbg.setCornerRadii(new float[]{sr, sr, sr, sr, 0, 0, 0, 0});
        strip.setBackground(sbg);
        strip.setPadding(dp(16), dp(9), dp(16), dp(9));
        TextView s1 = U.text(this, L.t("PNR STATUS"), 11, Color.WHITE, U.BOLD);
        s1.setLetterSpacing(0.08f);
        strip.addView(s1, new LinearLayout.LayoutParams(0, -2, 1));
        View cd = new View(this);
        cd.setBackground(U.round(chart ? 0xFFBBF7D0 : 0xFFFDE68A, dp(4)));
        strip.addView(cd, new LinearLayout.LayoutParams(dp(7), dp(7)));
        if (!chart) loop(cd, "alpha", 1f, 0.25f).setDuration(800);
        TextView s2 = U.text(this, "  " + L.t(chart ? "Chart ban gaya" : "Chart abhi nahi bana").toUpperCase(), 11, Color.WHITE, U.BOLD);
        s2.setLetterSpacing(0.05f);
        strip.addView(s2);
        pass.addView(strip);

        LinearLayout pb = U.col(this);
        pb.setPadding(dp(18), dp(14), dp(18), dp(16));
        pb.addView(lbl(L.t("Train")));
        String tn = nn(d, "trainName");
        final String train = (nn(d, "trainNo") + " · " + (tn.equals(tn.toUpperCase()) ? titleCase(tn) : tn)).trim();
        TextView tname = U.text(this, train, 18, U.INK, U.BOLD);
        tname.setPadding(0, dp(2), 0, 0);
        pb.addView(tname);
        if (cancelled) {
            TextView x = U.text(this, "⚠  " + L.t("Train cancel hai"), 13.5f, RED, U.BOLD);
            x.setBackground(U.round(RED_LIGHT, dp(10)));
            x.setPadding(dp(10), dp(7), dp(10), dp(7));
            pb.addView(x, U.lpm(this, -1, -2, 0, 10, 0, 0));
        }

        // codes, only station CODES (never full names)
        final String from = nn(d, "boardingPoint").length() > 0 ? nn(d, "boardingPoint") : nn(d, "from");
        final String to = nn(d, "reservationUpto").length() > 0 ? nn(d, "reservationUpto") : nn(d, "to");
        LinearLayout codes = U.row(this);
        codes.setGravity(Gravity.CENTER_VERTICAL);
        codes.setPadding(0, dp(12), 0, 0);
        LinearLayout lc = U.col(this);
        lc.addView(U.text(this, from, 28, G, U.BOLD));
        String sd = niceDate(nn(d, "sourceDoj").length() > 0 ? nn(d, "sourceDoj") : nn(d, "doj"));
        String dt = nn(d, "departureTime");
        lc.addView(U.small(this, sd + (dt.length() > 0 ? " · " + dt : "")));
        codes.addView(lc);
        LinearLayout mid = U.col(this);
        mid.setGravity(Gravity.CENTER);
        FrameLayout track = new FrameLayout(this);
        track.addView(dashed(), new FrameLayout.LayoutParams(-1, dp(10), Gravity.CENTER_VERTICAL));
        TextView tr = U.text(this, "🚆", 15, U.INK, U.REGULAR);
        tr.setGravity(Gravity.CENTER);
        track.addView(tr, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        mid.addView(track, new LinearLayout.LayoutParams(-1, dp(24)));
        String dur = nn(d, "duration");
        if (dur.length() > 0) {
            TextView du = U.text(this, dur.replace(":", "h ") + "m", 10.5f, GREY, U.BOLD);
            du.setGravity(Gravity.CENTER);
            mid.addView(du);
        }
        codes.addView(mid, U.lpm(this, 0, -2, 10, 0, 10, 0));
        ((LinearLayout.LayoutParams) mid.getLayoutParams()).weight = 1;
        LinearLayout rc = U.col(this);
        rc.setGravity(Gravity.END);
        TextView tcode = U.text(this, to, 28, G, U.BOLD);
        tcode.setGravity(Gravity.END);
        rc.addView(tcode);
        String ad = niceDate(nn(d, "destinationDoj")), at = nn(d, "arrivalTime");
        TextView ar = U.small(this, ad + (at.length() > 0 ? " · " + at : ""));
        ar.setGravity(Gravity.END);
        rc.addView(ar);
        codes.addView(rc);
        pb.addView(codes);
        // the train slowly rocks along the dashed line
        loop(tr, "translationX", -dp(14), dp(14)).setDuration(2400);

        // perforation
        pb.addView(dashed(), U.lpm(this, -1, dp(10), 0, 14, 0, 10));

        LinearLayout boxes = U.row(this);
        pbox(boxes, nn(d, "class").length() > 0 ? nn(d, "class") : "-", L.t("Class"), 0);
        pbox(boxes, nn(d, "quota").length() > 0 ? nn(d, "quota") : "-", L.t("Quota"), 8);
        pbox(boxes, nn(d, "expectedPlatformNo").length() > 0 ? "PF " + nn(d, "expectedPlatformNo") : "-", L.t("platform"), 8);
        pbox(boxes, String.valueOf(n), L.t("Yatri"), 8);
        pb.addView(boxes);
        pass.addView(pb);
        page.addView(pass, plp);
        enter(pass, 0, true);

        // ---- summary: N of M confirmed + segmented bar that fills in
        LinearLayout sum = U.col(this);
        sum.setBackground(U.round(Color.WHITE, dp(18)));
        sum.setElevation(dp(1));
        sum.setPadding(dp(16), dp(14), dp(16), dp(16));
        LinearLayout sr1 = U.row(this);
        sr1.setGravity(Gravity.CENTER_VERTICAL);
        TextView big = U.text(this, cnf + "/" + n, 26, kindColor(worst), U.BOLD);
        sr1.addView(big);
        LinearLayout stx = U.col(this);
        stx.setPadding(dp(12), 0, 0, 0);
        stx.addView(U.text(this, cnf == n ? L.t("Sab ki seat pakki") : cnf == 0 ? L.t("Abhi koi seat pakki nahi") : L.t("Seat pakki ho gayi"), 14.5f, U.INK, U.BOLD));
        stx.addView(U.small(this, L.t(chart ? "Chart ban gaya, ab status final hai" : "Chart bante hi status final hoga")));
        sr1.addView(stx, new LinearLayout.LayoutParams(0, -2, 1));
        sum.addView(sr1);
        LinearLayout seg = U.row(this);
        for (int i = 0; i < n; i++) {
            FrameLayout slot = new FrameLayout(this);
            slot.setBackground(U.round(0xFFF1F5F2, dp(4)));
            View fill = new View(this);
            fill.setBackground(U.round(kindColor(kinds[i]), dp(4)));
            fill.setPivotX(0);
            fill.setScaleX(0f);
            fill.animate().scaleX(1f).setStartDelay(250 + 120L * i).setDuration(450).setInterpolator(new android.view.animation.DecelerateInterpolator()).start();
            slot.addView(fill, new FrameLayout.LayoutParams(-1, -1));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(8), 1);
            if (i > 0) lp.leftMargin = dp(5);
            seg.addView(slot, lp);
        }
        sum.addView(seg, U.lpm(this, -1, -2, 0, 12, 0, 0));
        page.addView(sum, U.lpm(this, -1, -2, 14, 12, 14, 0));
        enter(sum, 1, true);

        // ---- passengers
        LinearLayout sh = U.row(this);
        sh.setGravity(Gravity.CENTER_VERTICAL);
        sh.setPadding(dp(18), dp(20), dp(18), dp(8));
        sh.addView(U.text(this, L.t("Yatri"), 18, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        sh.addView(U.small(this, n + " " + L.t("log")));
        page.addView(sh);

        final StringBuilder share = new StringBuilder("PNR " + pnr + "\n" + train + "\n" + from + " → " + to + " · " + sd + (dt.length() > 0 ? " " + dt : "") + "\n");
        for (int i = 0; i < n; i++) {
            JSONObject p = ps.optJSONObject(i);
            if (p == null) continue;
            View r = paxCard(p, i, sts[i], kinds[i]);
            page.addView(r, U.lpm(this, -1, -2, 14, 0, 14, 10));
            enter(r, 2 + i, true);
            share.append(L.t("Passenger")).append(" ").append(p.optInt("number", i + 1)).append(": ").append(sts[i]).append("\n");
        }

        // ---- coach position, with the confirmed coach highlighted
        String rake = nn(d, "coachPosition");
        if (rake.length() > 0) {
            View cc = coachCard(nn(d, "trainNo"), rake.split("\\s+|-"), coaches.toString());
            page.addView(cc, U.lpm(this, -1, -2, 14, 4, 14, 0));
            enter(cc, 2 + n, true);
        }

        // ---- actions
        LinearLayout act = U.row(this);
        TextView wa = U.text(this, L.t("WhatsApp pe share karo"), 14, Color.WHITE, U.BOLD);
        wa.setGravity(Gravity.CENTER);
        wa.setBackground(U.ripple(U.round(G, dp(14)), 0x33FFFFFF));
        wa.setPadding(dp(10), dp(14), dp(10), dp(14));
        wa.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                try {
                    android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(android.content.Intent.EXTRA_TEXT, share.toString().trim());
                    startActivity(android.content.Intent.createChooser(i, L.t("Share karo")));
                } catch (Exception ignored) { }
            }
        });
        act.addView(wa, new LinearLayout.LayoutParams(0, -2, 1));
        TextView again = U.text(this, "↻", 20, G, U.BOLD);
        again.setGravity(Gravity.CENTER);
        again.setBackground(U.ripple(U.roundStroke(Color.WHITE, dp(14), dp(1.5f), 0xFFCFE3D6), 0x220B7A3E));
        again.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { again(pnr); } });
        LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(dp(54), -1);
        alp.leftMargin = dp(10);
        act.addView(again, alp);
        page.addView(act, U.lpm(this, -1, -2, 14, 16, 14, 0));

        java.text.SimpleDateFormat hm = new java.text.SimpleDateFormat("hh:mm a", java.util.Locale.US);
        TextView foot = U.text(this, L.t("Abhi check kiya") + " · " + hm.format(new java.util.Date()) + "\n" + L.t("Status Indian Railways ke free data se aata hai."), 11.5f, GREY, U.REGULAR);
        foot.setGravity(Gravity.CENTER);
        foot.setPadding(dp(24), dp(16), dp(24), 0);
        page.addView(foot);

        liveScroll = new ScrollView(this);
        liveScroll.setVerticalScrollBarEnabled(false);
        liveScroll.setBackgroundColor(0xFFF3F4F1);
        liveScroll.addView(page);
        livePage = page;
        setContentView(liveScroll);
        getWindow().setStatusBarColor(0xFF1E3A2F);
        for (android.animation.Animator a : loops) a.start();
    }

    /** Refresh from the result page: small spinner on top, then the page is drawn again. */
    void again(final String pnr) {
        Toast.makeText(this, L.t("PNR status la rahe hain..."), Toast.LENGTH_SHORT).show();
        new Thread(new Runnable() {
            public void run() {
                JSONObject d = null;
                try { d = fetchPnr(pnr); if (d.optJSONArray("passengerStatus") == null || d.optJSONArray("passengerStatus").length() == 0) d = null; } catch (Exception ignored) { }
                final JSONObject fd = d;
                ui.post(new Runnable() { public void run() {
                    if (isFinishing() || livePage == null) return;
                    if (fd != null) showPnr(pnr, fd);
                    else Toast.makeText(TrainScreen.this, L.t("Abhi status nahi mil paya. Thodi der baad try karo ya ConfirmTkt pe dekho."), Toast.LENGTH_LONG).show();
                } });
            }
        }).start();
    }

    void pbox(LinearLayout row, String big, String small, int left) {
        LinearLayout b = U.col(this);
        b.setGravity(Gravity.CENTER);
        b.setBackground(U.round(0xFFF6F8F7, dp(12)));
        b.setPadding(0, dp(9), 0, dp(9));
        TextView v = U.text(this, big, 16, U.INK, U.BOLD);
        v.setGravity(Gravity.CENTER);
        b.addView(v);
        TextView l = U.text(this, small, 10.5f, GREY, U.MEDIUM);
        l.setGravity(Gravity.CENTER);
        b.addView(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
        lp.leftMargin = dp(left);
        row.addView(b, lp);
    }

    View paxCard(JSONObject p, int i, String st, int k) {
        LinearLayout card = U.col(this);
        card.setBackground(U.round(Color.WHITE, dp(18)));
        card.setElevation(dp(1));
        card.setPadding(dp(14), dp(14), dp(14), dp(14));
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        TextView num = U.text(this, String.valueOf(p.optInt("number", i + 1)), 15, kindColor(k), U.BOLD);
        num.setGravity(Gravity.CENTER);
        num.setBackground(U.round(kindLight(k), dp(14)));
        top.addView(num, new LinearLayout.LayoutParams(dp(44), dp(44)));
        LinearLayout mid = U.col(this);
        mid.setPadding(dp(12), 0, dp(8), 0);
        mid.addView(U.text(this, L.t("Passenger") + " " + p.optInt("number", i + 1), 15, U.INK, U.BOLD));
        String bs = nn(p, "bookingStatus").replaceAll("\\s+", " ");
        if (bs.length() > 0) mid.addView(U.small(this, L.t("Booking ke time") + ": " + bs));
        top.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));
        String head = k == 0 ? "CNF" : st.split("·")[0].trim();
        TextView pill = U.text(this, head, 13.5f, Color.WHITE, U.BOLD);
        pill.setBackground(U.round(kindColor(k), dp(12)));
        pill.setPadding(dp(12), dp(6), dp(12), dp(6));
        top.addView(pill);
        card.addView(top);

        if (k == 0) {
            String coach = nn(p, "currentCoachId").toUpperCase(), berth = nn(p, "currentBerthNo"), code = nn(p, "currentBerthCode");
            if (coach.length() > 0 || (berth.length() > 0 && !"0".equals(berth))) {
                LinearLayout seats = U.row(this);
                seatBox(seats, coach.length() > 0 ? coach : "-", L.t("Coach"), 0);
                seatBox(seats, berth.length() > 0 && !"0".equals(berth) ? berth : "-", L.t("Seat"), 8);
                seatBox(seats, code.length() > 0 ? berthName(code) : "-", L.t("Berth"), 8);
                card.addView(seats, U.lpm(this, -1, -2, 0, 12, 0, 0));
            }
        } else if (k == 1 || k == 2) {
            String ch = nn(p, "confirmTktStatus");
            String pct = nn(p, "predictionPercentage");
            TextView note = U.text(this, (k == 1
                    ? L.t("RAC me aadhi seat pakki hai. Chart bante waqt poori ho sakti hai.")
                    : L.t("Waiting me hai. Chart tak confirm ho sakti hai."))
                    + (ch.length() > 0 ? "\n" + L.t("Confirm hone ka chance") + ": " + (pct.length() > 0 ? pct + "%" : L.t(ch)) : ""), 12, k == 1 ? 0xFF92400E : 0xFF991B1B, U.REGULAR);
            note.setBackground(U.round(kindLight(k), dp(10)));
            note.setPadding(dp(10), dp(8), dp(10), dp(8));
            card.addView(note, U.lpm(this, -1, -2, 0, 12, 0, 0));
        }
        return card;
    }

    void seatBox(LinearLayout row, String big, String small, int left) {
        LinearLayout b = U.col(this);
        b.setGravity(Gravity.CENTER);
        b.setBackground(U.round(G_LIGHT, dp(12)));
        b.setPadding(0, dp(8), 0, dp(8));
        TextView v = U.text(this, big, 17, G, U.BOLD);
        v.setGravity(Gravity.CENTER);
        b.addView(v);
        TextView l = U.text(this, small, 10.5f, G, U.MEDIUM);
        l.setGravity(Gravity.CENTER);
        b.addView(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
        lp.leftMargin = dp(left);
        row.addView(b, lp);
    }

    static String berthName(String c) {
        switch (c.toUpperCase()) {
            case "LB": return "Lower";
            case "MB": return "Middle";
            case "UB": return "Upper";
            case "SL": return "Side Lower";
            case "SU": return "Side Upper";
            default: return c;
        }
    }

    /** "CNF · S4 / 33", "RAC 12", "WL 25", "CAN". */
    static String status(JSONObject p) {
        String cur = p.optString("currentStatus", "").toUpperCase().replaceAll("\\s+", " ").trim();
        String coach = p.optString("currentCoachId", "").trim();
        String berth = p.optString("currentBerthNo", "").trim();
        String code = p.optString("currentBerthCode", "").trim();
        if (cur.startsWith("CNF")) {
            if (coach.length() > 0 && berth.length() > 0 && !"0".equals(berth) && !"null".equals(coach))
                return "CNF · " + coach + " / " + berth + (code.length() > 0 && !"null".equals(code) ? " " + code : "");
            return "CNF";
        }
        if (cur.length() == 0) return "-";
        return cur.replaceAll("^(RLWL|PQWL|GNWL|RSWL|TQWL)", "WL");
    }

    static String titleCase(String s) {
        StringBuilder b = new StringBuilder();
        for (String w : s.toLowerCase().split(" ")) {
            if (w.length() == 0) continue;
            if (b.length() > 0) b.append(' ');
            b.append(w.length() <= 4 && !w.equals("exp") && !w.equals("mail") ? w.toUpperCase() : Character.toUpperCase(w.charAt(0)) + w.substring(1));
        }
        return b.toString();
    }

    /** "AHMEDABAD JN" -> "Ahmedabad JN". */
    static String stn(String s) {
        StringBuilder b = new StringBuilder();
        for (String w : s.toLowerCase().split(" ")) {
            if (w.length() == 0) continue;
            if (b.length() > 0) b.append(' ');
            if (w.equals("jn") || w.equals("bg") || w.equals("mg") || w.equals("rd")) b.append(w.toUpperCase());
            else b.append(Character.toUpperCase(w.charAt(0))).append(w.substring(1));
        }
        return b.toString();
    }

    static String niceDate(String ddmmyyyy) {
        String[] p = ddmmyyyy.split("-");
        if (p.length != 3) return ddmmyyyy;
        String[] mon = {"Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"};
        try { return Integer.parseInt(p[0]) + " " + mon[Integer.parseInt(p[1]) - 1]; } catch (Exception e) { return ddmmyyyy; }
    }
}
