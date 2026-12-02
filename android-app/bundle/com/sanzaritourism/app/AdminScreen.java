package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;

import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONObject;

/**
 * Office-only panel, opened by holding the Sanzari logo on Home for 5 seconds.
 * Same password as the website admin (only its SHA-256 is kept here). Unlock lasts 30 days on this phone.
 */
public class AdminScreen extends Screen {
    static final String PASS_SHA256 = "796a3c9d358f6cdc1d63d983f64caf797505c7ea7d001c16e5e6337aa3a2179f";
    static final String[] FIELDS = {"name", "group", "tourDate", "plan", "people", "seat", "notes"};
    static final String[] LABELS = {"Customer naam", "Group (jaise: Kashmir 15 Dec Group)", "Tour date (YYYY-MM-DD)",
            "Plan: Sleeper / 3AC / Other", "Kitne log", "Seat / coach (optional)", "Note (optional)"};

    SharedPreferences prefs;
    LinearLayout body;
    final Handler ui = new Handler(Looper.getMainLooper());

    int dp(float v) { return U.dp(this, v); }

    @Override
    public void onCreate(Bundle state) {
        getActivity().setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));
        getWindow().setStatusBarColor(U.GREEN_DARK);
        prefs = Live.prefs(this);

        LinearLayout root = U.col(this);
        root.setBackgroundColor(U.BG);
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(12), dp(12), dp(16), dp(8));
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(Color.WHITE, dp(21)), 0x22000000));
        U.soft(back);
        FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(dp(20), dp(20));
        bp.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, U.INK, 20), bp);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        top.addView(back, new LinearLayout.LayoutParams(dp(42), dp(42)));
        TextView title = U.text(this, "Admin panel", 20, U.INK, U.BOLD);
        title.setPadding(dp(12), 0, 0, 0);
        top.addView(title, new LinearLayout.LayoutParams(0, -2, 1));
        TextView badge = U.chip(this, "Sirf office", U.GOLD_LIGHT, 0xFF92400E);
        top.addView(badge);
        root.addView(top);

        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        body = U.col(this);
        body.setPadding(0, 0, 0, dp(40));
        sv.addView(body);
        root.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(root);

        if (unlocked()) renderPanel(); else renderLock();
    }

    boolean unlocked() { return prefs.getLong("admin_until", 0) > System.currentTimeMillis(); }

    static String sha256(String s) {
        try {
            byte[] h = java.security.MessageDigest.getInstance("SHA-256").digest(s.getBytes("UTF-8"));
            StringBuilder b = new StringBuilder();
            for (byte x : h) b.append(String.format("%02x", x & 0xff));
            return b.toString();
        } catch (Exception e) { return ""; }
    }

    void hideKeyboard() {
        View f = getCurrentFocus();
        if (f != null) ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(f.getWindowToken(), 0);
    }

    EditText field(LinearLayout parent, String hint, int type) {
        EditText e = new EditText(this);
        e.setHint(hint);
        e.setInputType(type);
        e.setTextSize(15);
        e.setTextColor(U.INK);
        e.setHintTextColor(0xFF9CA3AF);
        e.setBackground(U.roundStroke(0xFFF9FAFB, dp(14), dp(1), U.LINE));
        e.setPadding(dp(14), dp(12), dp(14), dp(12));
        parent.addView(e, U.lpm(this, -1, -2, 0, 10, 0, 0));
        return e;
    }

    // ---------------- lock ----------------

    void renderLock() {
        body.removeAllViews();
        LinearLayout card = U.card(this);
        card.addView(U.h3(this, "Password daalo"));
        card.addView(U.small(this, "Website admin wala hi password."));
        final EditText pass = field(card, "Password", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        TextView go = U.button(this, "Kholo", U.GREEN, Color.WHITE, R.drawable.ic_shield);
        go.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (!PASS_SHA256.equals(sha256(pass.getText().toString()))) { pass.setError("Galat password"); return; }
                prefs.edit().putLong("admin_until", System.currentTimeMillis() + 30L * 86400000L).apply();
                hideKeyboard();
                renderPanel();
            }
        });
        card.addView(go, U.lpm(this, -1, -2, 0, 16, 0, 0));
        body.addView(card, U.lpm(this, -1, -2, 16, 12, 16, 0));
    }

    // ---------------- panel ----------------

    void renderPanel() {
        body.removeAllViews();

        // customer trip by mobile
        body.addView(U.section(this, "Customer trip", "Number se dhoondo, badlo aur save karo. Customer ke My Trip me turant dikhega."));
        LinearLayout card = U.card(this);
        final EditText phone = field(card, "Customer mobile number", InputType.TYPE_CLASS_PHONE);
        final EditText[] f = new EditText[FIELDS.length];
        final TextView status = U.text(this, "", 13, U.MUTED, U.MEDIUM);
        TextView find = U.outlineButton(this, "Dhoondo", U.GREEN, R.drawable.ic_explore);
        find.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                final String ph = Fire.phone10(phone.getText().toString());
                if (ph.length() != 10) { phone.setError("10 digit"); return; }
                hideKeyboard();
                status.setText("Dhoondh rahe hain…");
                new Thread(new Runnable() {
                    public void run() {
                        String raw = null; String err = null;
                        try { raw = Fire.tripRaw(ph); } catch (Throwable t) { err = String.valueOf(t.getMessage()); }
                        final String r = raw, e = err;
                        ui.post(new Runnable() {
                            public void run() {
                                if (e != null) { status.setText("Error: " + e); return; }
                                JSONObject o = new JSONObject();
                                try { if (r != null) o = new JSONObject(r); } catch (Exception ignored) {}
                                for (int i = 0; i < FIELDS.length; i++) f[i].setText(o.optString(FIELDS[i]));
                                status.setText(r == null ? "Ye number list me nahi hai. Details bharke Save karo, naya ban jayega." : "Mil gaya. Badlo aur Save karo.");
                            }
                        });
                    }
                }).start();
            }
        });
        card.addView(find, U.lpm(this, -1, -2, 0, 12, 0, 0));
        for (int i = 0; i < FIELDS.length; i++) {
            int type = i == 4 ? InputType.TYPE_CLASS_NUMBER
                    : InputType.TYPE_CLASS_TEXT | (i == 0 ? InputType.TYPE_TEXT_FLAG_CAP_WORDS : 0);
            f[i] = field(card, LABELS[i], type);
        }
        TextView save = U.button(this, "Save karo", U.GREEN, Color.WHITE, R.drawable.ic_check);
        save.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                final String ph = Fire.phone10(phone.getText().toString());
                if (ph.length() != 10) { phone.setError("10 digit"); return; }
                String date = f[2].getText().toString().trim();
                if (!date.matches("\\d{4}-\\d{2}-\\d{2}")) { f[2].setError("Jaise 2026-12-15"); return; }
                final JSONObject t = new JSONObject();
                try {
                    t.put("phone", ph);
                    for (int i = 0; i < FIELDS.length; i++) t.put(FIELDS[i], f[i].getText().toString().trim());
                } catch (Exception ignored) {}
                hideKeyboard();
                status.setText("Save ho raha hai…");
                new Thread(new Runnable() {
                    public void run() {
                        String err = null;
                        try { Fire.saveTrip(t); } catch (Throwable x) { err = String.valueOf(x.getMessage()); }
                        final String e = err;
                        ui.post(new Runnable() {
                            public void run() { status.setText(e == null ? "✓ Save ho gaya" : "Save nahi hua: " + e); }
                        });
                    }
                }).start();
            }
        });
        card.addView(save, U.lpm(this, -1, -2, 0, 16, 0, 0));
        status.setPadding(0, dp(10), 0, 0);
        card.addView(status);
        body.addView(card, U.lpm(this, -1, -2, 16, 0, 16, 0));

        // website admin shortcuts
        body.addView(U.section(this, "Website admin", null));
        LinearLayout links = U.card(this);
        links.setPadding(dp(6), dp(6), dp(6), dp(6));
        links.addView(linkRow(R.drawable.ic_people, "CRM", "/admin-rijvan/crm"));
        links.addView(linkRow(R.drawable.ic_bag, "App trips (poori list, CSV import)", "/admin-rijvan/crm/app-trips"));
        links.addView(linkRow(R.drawable.ic_ticket, "App tickets (train PDF)", "/admin-rijvan/crm/app-tickets"));
        body.addView(links, U.lpm(this, -1, -2, 16, 0, 16, 0));

        TextView lock = U.text(this, "Admin lock karo", 14, U.MUTED, U.MEDIUM);
        lock.setGravity(Gravity.CENTER);
        lock.setPadding(0, dp(24), 0, dp(4));
        lock.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { prefs.edit().remove("admin_until").apply(); finish(); }
        });
        body.addView(lock);
        TextView ver = U.small(this, "Update " + bundleVersion());
        ver.setGravity(Gravity.CENTER);
        body.addView(ver);
    }

    View linkRow(int icon, String label, final String path) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(dp(12), dp(12), dp(12), dp(12));
        r.setBackground(U.ripple(U.round(Color.TRANSPARENT, dp(14)), 0x22035E43));
        FrameLayout ic = new FrameLayout(this);
        ic.setBackground(U.round(U.GREEN_LIGHT, dp(12)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(20), dp(20));
        ip.gravity = Gravity.CENTER;
        ic.addView(U.icon(this, icon, U.GREEN, 20), ip);
        r.addView(ic, new LinearLayout.LayoutParams(dp(40), dp(40)));
        TextView t = U.text(this, label, 15, U.INK, U.MEDIUM);
        t.setPadding(dp(12), 0, 0, 0);
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(U.text(this, "›", 22, U.MUTED, U.REGULAR));
        r.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { U.open(AdminScreen.this, U.SITE + path); }
        });
        return r;
    }
}
