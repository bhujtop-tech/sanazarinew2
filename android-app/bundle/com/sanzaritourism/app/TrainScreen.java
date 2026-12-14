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
        if (web != null) {
            if (web.canGoBack()) { web.goBack(); return; }
            web.destroy();
            web = null;
            showForm();
            return;
        }
        super.onBackPressed();
    }

    @Override public void onDestroy() { ui.removeCallbacks(refresh); if (web != null) web.destroy(); }
    @Override public void onPause() { ui.removeCallbacks(refresh); }
    @Override public void onResume() { if (liveNo != null && web == null) { ui.removeCallbacks(refresh); ui.postDelayed(refresh, 1500); } }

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
                        if (fd != null) showLive(no, fd); else showLiveError(no, fe);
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

    void showLive(final String no, JSONObject d) {
        result.removeAllViews();
        JSONArray route = d.optJSONArray("route");
        JSONObject where = d.optJSONObject("currentLocation");
        JSONObject next = d.optJSONObject("nextHalt");
        String whereCode = where == null ? "" : where.optString("stationCode", "");
        String nextCode = next == null ? "" : next.optString("stationCode", "");

        // index of the last station the train has reached
        int cur = -1;
        for (int i = 0; i < route.length(); i++) {
            JSONObject s = route.optJSONObject(i);
            if (s == null) continue;
            String code = s.optString("stationCode", "");
            if (whereCode.length() > 0 && code.equals(whereCode)) cur = i;
            if (cur < 0 && nextCode.length() > 0 && code.equals(nextCode)) cur = i - 1;
        }
        if (cur < 0) {
            for (int i = 0; i < route.length(); i++) {
                JSONObject s = route.optJSONObject(i);
                if (s != null && !"predicted".equals(s.optString("provenance")) && (hhmm(s.optString("actualDeparture", null)).length() > 0 || hhmm(s.optString("actualArrival", null)).length() > 0)) cur = i;
            }
        }
        int delay = 0;
        if (cur >= 0) {
            JSONObject s = route.optJSONObject(cur);
            delay = s.optInt("delayDeparture", s.optInt("delayArrival", 0));
        }

        // ---- top card: name, late, where now
        LinearLayout top = card();
        top.addView(U.text(this, no + "  " + titleCase(d.optString("trainName", "")), 18, U.INK, U.BOLD));
        String status = d.optString("status", "").replace('-', ' ');
        boolean notStarted = status.toLowerCase().contains("not") && status.toLowerCase().contains("start");
        LinearLayout chips = U.row(this);
        chips.setPadding(0, dp(8), 0, 0);
        TextView late = U.chip(this, notStarted ? L.t("Abhi chali nahi") : lateText(delay),
                delay > 0 && !notStarted ? 0xFFFFF1E3 : U.GREEN_LIGHT, delay > 0 && !notStarted ? ORANGE : U.GREEN);
        late.setTypeface(U.BOLD);
        chips.addView(late);
        String upd = hhmm(d.optString("lastUpdatedAt", null));
        if (upd.length() > 0) {
            TextView u = U.small(this, "  " + L.t("Update") + " " + upd);
            chips.addView(u);
        }
        top.addView(chips);
        if (where != null && where.optString("stationName", "").length() > 0) {
            String sp = where.optInt("speedKmh", 0) > 0 ? " · " + where.optInt("speedKmh") + " km/h" : "";
            TextView w = U.text(this, "📍 " + L.t("Abhi yahan") + ": " + stn(where.optString("stationName")) + sp, 14.5f, U.INK, U.MEDIUM);
            w.setPadding(0, dp(10), 0, 0);
            top.addView(w);
        }
        if (next != null && next.optString("stationName", "").length() > 0) {
            TextView n = U.body(this, "➜ " + L.t("Agla stop") + ": " + stn(next.optString("stationName")));
            n.setPadding(0, dp(4), 0, 0);
            top.addView(n);
        }
        result.addView(top);

        // ---- timeline of halts
        LinearLayout tl = card();
        tl.setPadding(dp(14), dp(10), dp(14), dp(10));
        for (int i = 0; i < route.length(); i++) {
            JSONObject s = route.optJSONObject(i);
            if (s == null) continue;
            int state = i < cur ? 0 : i == cur ? 1 : 2; // 0 passed, 1 here, 2 ahead
            tl.addView(stopRow(s, state, i == 0, i == route.length() - 1));
        }
        result.addView(tl);

        TextView ref = U.text(this, "↻  " + L.t("Har 1 minute me apne aap update hota hai") + "\n* " + L.t("andaza time"), 12.5f, U.MUTED, U.REGULAR);
        ref.setGravity(Gravity.CENTER);
        ref.setPadding(0, dp(12), 0, 0);
        result.addView(ref);
        TextView ix = U.text(this, L.t("ixigo pe live dekho") + "  ›", 13.5f, ORANGE, U.BOLD);
        ix.setGravity(Gravity.CENTER);
        ix.setPadding(0, dp(10), 0, dp(4));
        ix.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openLive(no); } });
        result.addView(ix);

        ui.removeCallbacks(refresh);
        ui.postDelayed(refresh, 60000);
    }

    View stopRow(JSONObject s, int state, boolean first, boolean last) {
        LinearLayout row = U.row(this);
        // rail: line + dot
        FrameLayout rail = new FrameLayout(this);
        View line = new View(this);
        line.setBackgroundColor(state == 0 ? U.GREEN : 0xFFE5E7EB);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(dp(3), -1, Gravity.CENTER_HORIZONTAL);
        lp.topMargin = first ? dp(18) : 0;
        lp.bottomMargin = last ? dp(30) : 0;
        rail.addView(line, lp);
        View dot = new View(this);
        int dc = state == 0 ? U.GREEN : state == 1 ? ORANGE : 0xFFD1D5DB;
        dot.setBackground(state == 1 ? U.roundStroke(dc, dp(9), dp(4), 0xFFFFE4C7) : U.round(dc, dp(7)));
        int ds = state == 1 ? 18 : 12;
        FrameLayout.LayoutParams dlp = new FrameLayout.LayoutParams(dp(ds), dp(ds), Gravity.CENTER_HORIZONTAL | Gravity.TOP);
        dlp.topMargin = dp(state == 1 ? 11 : 14);
        rail.addView(dot, dlp);
        row.addView(rail, new LinearLayout.LayoutParams(dp(22), -1));

        LinearLayout mid = U.col(this);
        mid.setPadding(dp(10), dp(9), dp(6), dp(9));
        TextView name = U.text(this, stn(s.optString("stationName", s.optString("stationCode", ""))), 14.5f,
                state == 2 ? 0xFF4B5563 : U.INK, state == 1 ? U.BOLD : U.MEDIUM);
        mid.addView(name);
        String pf = s.optString("platform", "");
        String sub = s.optString("stationCode", "") + (pf.length() > 0 && !"null".equals(pf) ? " · PF " + pf : "");
        mid.addView(U.small(this, sub));
        row.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));

        // times: scheduled + actual/expected
        LinearLayout tm = U.col(this);
        tm.setGravity(Gravity.END);
        tm.setPadding(0, dp(9), 0, dp(9));
        String sch = hhmm(s.optString(last ? "scheduledArrival" : "scheduledDeparture", null));
        if (sch.length() == 0) sch = hhmm(s.optString("scheduledArrival", null));
        String act = hhmm(s.optString(last ? "actualArrival" : "actualDeparture", null));
        if (act.length() == 0) act = hhmm(s.optString("actualArrival", null));
        int dl = s.optInt(last ? "delayArrival" : "delayDeparture", s.optInt("delayArrival", 0));
        boolean predicted = "predicted".equals(s.optString("provenance"));
        TextView a = U.text(this, act.length() > 0 ? act + (predicted ? "*" : "") : sch, 14.5f,
                dl > 0 ? 0xFFB45309 : state == 2 ? 0xFF4B5563 : U.GREEN, U.BOLD);
        tm.addView(a);
        if (act.length() > 0 && !act.equals(sch) && sch.length() > 0) {
            TextView o = U.small(this, sch);
            o.setPaintFlags(o.getPaintFlags() | android.graphics.Paint.STRIKE_THRU_TEXT_FLAG);
            tm.addView(o);
        }
        row.addView(tm);
        return row;
    }

    /** ixigo's free live running status page, inside the app under our own header. */
    void openLive(final String no) {
        ui.removeCallbacks(refresh);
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

    void showPnr(final String pnr, JSONObject d) {
        result.removeAllViews();
        LinearLayout c = card();
        // station codes only (the API also sends full names; codes keep it short)
        String from = d.optString("from", ""), to = d.optString("to", "");
        String route = (from.length() > 0 && to.length() > 0) ? from + "  →  " + to : d.optString("trainName", "");
        c.addView(U.text(this, route, 18, U.INK, U.BOLD));
        String train = d.optString("trainNo", "") + "  " + titleCase(d.optString("trainName", ""));
        TextView tn = U.text(this, train.trim(), 13.5f, U.INK, U.MEDIUM);
        tn.setPadding(0, dp(3), 0, 0);
        c.addView(tn);
        StringBuilder meta = new StringBuilder();
        String doj = d.optString("doj", "");
        if (doj.length() > 0) meta.append(niceDate(doj));
        String dep = d.optString("departureTime", "");
        if (dep.length() > 0 && !"null".equals(dep)) meta.append(" · ").append(dep);
        String cls = d.optString("class", "");
        if (cls.length() > 0 && !"null".equals(cls)) meta.append(" · ").append(cls);
        String pf = d.optString("expectedPlatformNo", "");
        if (pf.length() > 0 && !"null".equals(pf)) meta.append(" · PF ").append(pf);
        TextView m = U.small(this, meta.toString());
        m.setPadding(0, dp(3), 0, 0);
        c.addView(m);
        boolean chart = d.optBoolean("chartPrepared");
        TextView ch = U.chip(this, L.t(chart ? "Chart ban gaya" : "Chart abhi nahi bana"),
                chart ? U.GREEN_LIGHT : 0xFFFFF1E3, chart ? U.GREEN : ORANGE);
        ch.setTypeface(U.BOLD);
        LinearLayout.LayoutParams chp = new LinearLayout.LayoutParams(-2, -2);
        chp.topMargin = dp(10);
        chp.bottomMargin = dp(6);
        c.addView(ch, chp);
        if (d.optBoolean("trainCancelledFlag")) {
            TextView x = U.text(this, L.t("Train cancel hai"), 14, 0xFFB91C1C, U.BOLD);
            c.addView(x);
        }

        JSONArray ps = d.optJSONArray("passengerStatus");
        final StringBuilder share = new StringBuilder("PNR " + pnr + "\n" + train.trim() + "\n" + route + " · " + meta + "\n");
        for (int i = 0; ps != null && i < ps.length(); i++) {
            JSONObject p = ps.optJSONObject(i);
            if (p == null) continue;
            c.addView(U.divider(this));
            LinearLayout row = U.row(this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, dp(10), 0, dp(10));
            row.addView(U.text(this, L.t("Passenger") + " " + p.optInt("number", i + 1), 14.5f, U.INK, U.REGULAR), new LinearLayout.LayoutParams(0, -2, 1));
            String st = status(p);
            boolean ok = st.startsWith("CNF");
            boolean rac = st.startsWith("RAC");
            TextView sv = U.text(this, st, 14.5f, ok ? U.GREEN : rac ? 0xFFB45309 : 0xFFB91C1C, U.BOLD);
            row.addView(sv);
            c.addView(row);
            String bs = p.optString("bookingStatus", "");
            if (bs.length() > 0 && !bs.equalsIgnoreCase(p.optString("currentStatus", ""))) {
                TextView b = U.small(this, L.t("Booking ke time") + ": " + bs);
                b.setPadding(0, 0, 0, dp(8));
                c.addView(b);
            }
            share.append(L.t("Passenger")).append(" ").append(p.optInt("number", i + 1)).append(": ").append(st).append("\n");
        }

        TextView sh = U.outlineButton(this, L.t("WhatsApp pe share karo"), U.GREEN, 0);
        sh.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                try {
                    android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(android.content.Intent.EXTRA_TEXT, share.toString().trim());
                    startActivity(android.content.Intent.createChooser(i, L.t("Share karo")));
                } catch (Exception ignored) { }
            }
        });
        c.addView(sh, U.lpm(this, -1, -2, 0, 12, 0, 0));
        TextView again = U.text(this, "↻  " + L.t("Dobara check karo"), 13.5f, U.GREEN, U.BOLD);
        again.setGravity(Gravity.CENTER);
        again.setPadding(0, dp(12), 0, 0);
        again.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { checkPnr(pnr); } });
        c.addView(again);
        result.addView(c);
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
