package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;

import android.Manifest;
import android.app.AlertDialog;
import android.app.DatePickerDialog;
import android.app.TimePickerDialog;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.location.Location;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.DatePicker;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.TimePicker;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Calendar;
import java.util.Set;

/** Shared look and helpers for the one way cab screens (compact green style). */
public abstract class CabUi extends Screen {
    static final int SAFFRON = MainScreen.SAFFRON, BRAND_GREEN = MainScreen.BRAND_GREEN;
    static final int LINE = 0xFFE6E9E4, FIELD = 0xFFF6F7F5, GREEN_SOFT = 0xFFE8F3EC, INK2 = 0xFF374151, RED = 0xFFDC2626;
    static final int SEAT_FREE = 0xFF16A34A, SEAT_TAKEN = 0xFFC9CDD2, SEAT_HELD = 0xFFE5C64A, SEAT_MINE = SAFFRON;
    static final int PICK_IMAGE = 4711, LOC_REQ = 4712;

    final Handler ui = new Handler(Looper.getMainLooper());
    ScrollView scroll;
    LinearLayout page, form;
    boolean alive = true;

    int dp(float v) { return U.dp(this, v); }

    void root() {
        getWindow().setBackgroundDrawable(new ColorDrawable(U.BG));
        scroll = new ScrollView(this);
        scroll.setVerticalScrollBarEnabled(false);
        page = U.col(this);
        page.setPadding(0, 0, 0, dp(32));
        scroll.addView(page);
        setContentView(scroll);
    }

    void clear() { page.removeAllViews(); }

    @Override public void onDestroy() { alive = false; ui.removeCallbacksAndMessages(null); }

    void toast(String s) { Toast.makeText(this, L.t(this, s), Toast.LENGTH_LONG).show(); }

    interface Work { void call() throws Exception; }
    interface Done { void done(String error); }

    /** Background work, then done(error or null) on the main thread (skipped if the screen closed). */
    void bg(final Work work, final Done done) {
        new Thread(new Runnable() {
            public void run() {
                String err = null;
                try { work.call(); } catch (Throwable t) { err = t.getMessage() == null ? String.valueOf(t) : t.getMessage(); }
                final String e = err;
                ui.post(new Runnable() { public void run() { if (alive && !isFinishing()) done.done(e); } });
            }
        }).start();
    }

    void ask(String title, String msg, String yes, final Runnable onYes) {
        new AlertDialog.Builder(getActivity()).setTitle(L.t(this, title)).setMessage(L.t(this, msg))
                .setPositiveButton(L.t(this, yes), new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) { onYes.run(); } })
                .setNegativeButton(L.t(this, "Nahi"), null).show();
    }

    // ---------------- blocks ----------------

    TextView kicker;

    LinearLayout header(String kick, String title, String sub, int bottomPad) {
        LinearLayout head = U.col(this);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{BRAND_GREEN, 0xFF035E43});
        g.setCornerRadii(new float[]{0, 0, 0, 0, dp(24), dp(24), dp(24), dp(24)});
        head.setBackground(g);
        head.setPadding(dp(16), dp(12), dp(16), dp(bottomPad));
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(0x26FFFFFF, dp(18)), 0x33FFFFFF));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(20), dp(20));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, Color.WHITE, 20), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        top.addView(back, new LinearLayout.LayoutParams(dp(36), dp(36)));
        LinearLayout tt = U.col(this);
        tt.setPadding(dp(12), 0, dp(8), 0);
        TextView t = U.text(this, title, 19, Color.WHITE, U.BOLD);
        t.setSingleLine(true);
        t.setEllipsize(android.text.TextUtils.TruncateAt.END);
        tt.addView(t);
        if (sub != null) tt.addView(U.text(this, sub, 12, 0xD9FFFFFF, U.MEDIUM));
        top.addView(tt, new LinearLayout.LayoutParams(0, -2, 1));
        kicker = null;
        if (kick != null) {
            kicker = U.text(this, kick, 11, Color.WHITE, U.BOLD);
            kicker.setBackground(U.ripple(U.round(0x2EFFFFFF, dp(12)), 0x33FFFFFF));
            kicker.setPadding(dp(9), dp(4), dp(9), dp(4));
            top.addView(kicker);
        }
        head.addView(top);
        page.addView(head);
        return head;
    }

    LinearLayout overlapCard(int overlap) {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(20)));
        c.setElevation(dp(5));
        c.setPadding(dp(14), dp(14), dp(14), dp(14));
        LinearLayout.LayoutParams lp = U.lpm(this, -1, -2, 14, 0, 14, 0);
        lp.topMargin = -dp(overlap);
        page.addView(c, lp);
        return c;
    }

    LinearLayout card() {
        LinearLayout c = U.col(this);
        c.setBackground(U.round(Color.WHITE, dp(18)));
        U.soft(c);
        c.setPadding(dp(14), dp(12), dp(14), dp(12));
        page.addView(c, U.lpm(this, -1, -2, 14, 0, 14, 10));
        return c;
    }

    TextView pill(String s, boolean on) {
        TextView t = U.text(this, s, 12, on ? Color.WHITE : U.INK, U.BOLD);
        t.setSingleLine(true);
        t.setBackground(on ? U.round(BRAND_GREEN, dp(16)) : U.ripple(U.roundStroke(Color.WHITE, dp(16), dp(1), LINE), 0x22035E43));
        t.setPadding(dp(12), dp(6), dp(12), dp(6));
        return t;
    }

    TextView tag(String s, int bg, int fg) {
        TextView t = U.text(this, s, 10, fg, U.BOLD);
        t.setSingleLine(true);
        t.setBackground(U.round(bg, dp(6)));
        t.setPadding(dp(6), dp(1), dp(6), dp(2));
        return t;
    }

    HorizontalScrollView hs(LinearLayout row) {
        HorizontalScrollView h = new HorizontalScrollView(this);
        h.setHorizontalScrollBarEnabled(false);
        h.setClipToPadding(false);
        h.addView(row);
        return h;
    }

    TextView sectionTitle(String t, String right) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(dp(18), dp(18), dp(18), dp(8));
        r.addView(U.text(this, t, 15, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        TextView rt = null;
        if (right != null) { rt = U.text(this, right, 12, BRAND_GREEN, U.BOLD); r.addView(rt); }
        page.addView(r);
        return rt;
    }

    TextView note(String s) {
        TextView n = U.text(this, s, 11, U.MUTED, U.REGULAR);
        n.setGravity(Gravity.CENTER);
        n.setPadding(dp(8), dp(8), dp(8), 0);
        return n;
    }

    View kv(String k, String v, boolean bold) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(3), 0, dp(3));
        r.addView(U.text(this, k, 12.5f, bold ? U.INK : U.MUTED, bold ? U.BOLD : U.MEDIUM), new LinearLayout.LayoutParams(0, -2, 1));
        TextView tv = U.text(this, v, bold ? 15 : 12.5f, bold ? BRAND_GREEN : U.INK, U.BOLD);
        tv.setGravity(Gravity.END);
        r.addView(tv, new LinearLayout.LayoutParams(0, -2, 1.4f));
        return r;
    }

    View loading(String msg) {
        LinearLayout l = U.col(this);
        l.setGravity(Gravity.CENTER);
        l.setPadding(0, dp(40), 0, dp(40));
        ProgressBar pb = new ProgressBar(this);
        l.addView(pb, new LinearLayout.LayoutParams(dp(36), dp(36)));
        TextView t = U.text(this, msg, 12.5f, U.MUTED, U.MEDIUM);
        t.setPadding(0, dp(10), 0, 0);
        l.addView(t);
        return l;
    }

    View empty(String emoji, String title, String sub) {
        LinearLayout l = U.col(this);
        l.setGravity(Gravity.CENTER_HORIZONTAL);
        l.setBackground(U.round(Color.WHITE, dp(18)));
        U.soft(l);
        l.setPadding(dp(20), dp(22), dp(20), dp(22));
        TextView e = U.text(this, emoji, 30, U.INK, U.REGULAR);
        e.setGravity(Gravity.CENTER);
        l.addView(e, new LinearLayout.LayoutParams(-1, -2));
        TextView t = U.text(this, title, 15, U.INK, U.BOLD);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, dp(6), 0, dp(2));
        l.addView(t, new LinearLayout.LayoutParams(-1, -2));
        if (sub != null) {
            TextView s = U.text(this, sub, 12, U.MUTED, U.REGULAR);
            s.setGravity(Gravity.CENTER);
            l.addView(s, new LinearLayout.LayoutParams(-1, -2));
        }
        return l;
    }

    TextView smallBtn(String s, int bg, int fg) {
        TextView t = U.text(this, s, 13, fg, U.BOLD);
        t.setGravity(Gravity.CENTER);
        t.setPadding(dp(12), dp(10), dp(12), dp(10));
        t.setBackground(U.ripple(U.round(bg, dp(12)), 0x33000000));
        return t;
    }

    // ---------------- route ----------------

    TextView fromTv, toTv;

    View routeBlock(String from, String to, final Runnable onFrom, final Runnable onTo, final Runnable onSwap) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setBackground(U.round(FIELD, dp(14)));
        r.setPadding(dp(12), dp(10), dp(10), dp(10));
        LinearLayout rail = U.col(this);
        rail.setGravity(Gravity.CENTER_HORIZONTAL);
        View d1 = new View(this);
        d1.setBackground(U.roundStroke(Color.WHITE, dp(5), dp(3), BRAND_GREEN));
        rail.addView(d1, new LinearLayout.LayoutParams(dp(10), dp(10)));
        View ln = new View(this);
        ln.setBackgroundColor(0xFFCFDCD3);
        rail.addView(ln, U.lpm(this, dp(2), dp(30), 0, 2, 0, 2));
        View d2 = new View(this);
        d2.setBackground(U.round(SAFFRON, dp(5)));
        rail.addView(d2, new LinearLayout.LayoutParams(dp(10), dp(10)));
        r.addView(rail, new LinearLayout.LayoutParams(dp(14), -2));
        LinearLayout f = U.col(this);
        f.setPadding(dp(10), 0, 0, 0);
        fromTv = U.text(this, from.length() == 0 ? "Kahan se?" : from, 15.5f, from.length() == 0 ? U.MUTED : U.INK, U.BOLD);
        fromTv.setPadding(0, dp(2), 0, dp(2));
        f.addView(fromTv, new LinearLayout.LayoutParams(-1, -2));
        View sep = new View(this);
        sep.setBackgroundColor(LINE);
        f.addView(sep, U.lpm(this, -1, 1, 0, 6, 0, 6));
        toTv = U.text(this, to.length() == 0 ? "Kahan tak?" : to, 15.5f, to.length() == 0 ? U.MUTED : U.INK, U.BOLD);
        toTv.setPadding(0, dp(2), 0, dp(2));
        f.addView(toTv, new LinearLayout.LayoutParams(-1, -2));
        r.addView(f, new LinearLayout.LayoutParams(0, -2, 1));
        if (onFrom != null) fromTv.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { onFrom.run(); } });
        if (onTo != null) toTv.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { onTo.run(); } });
        if (onSwap != null) {
            TextView swap = U.text(this, "⇅", 17, BRAND_GREEN, U.BOLD);
            swap.setGravity(Gravity.CENTER);
            swap.setBackground(U.ripple(U.roundStroke(Color.WHITE, dp(17), dp(1), 0xFFCFE3D6), 0x22035E43));
            swap.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { onSwap.run(); } });
            r.addView(swap, U.lpm(this, dp(34), dp(34), 8, 0, 0, 0));
        }
        return r;
    }

    void setPlace(TextView tv, String v) { tv.setText(v); tv.setTextColor(U.INK); }

    interface Pick { void pick(String v); }

    void pickCity(final String title, final Pick done) {
        final String[] items = new String[Cab.CITIES.length + 1];
        System.arraycopy(Cab.CITIES, 0, items, 0, Cab.CITIES.length);
        items[items.length - 1] = L.t(this, "Dusra shehar likho…");
        new AlertDialog.Builder(getActivity()).setTitle(L.t(this, title)).setItems(items, new DialogInterface.OnClickListener() {
            public void onClick(DialogInterface d, int w) {
                if (w < Cab.CITIES.length) { done.pick(Cab.CITIES[w]); return; }
                final EditText e = new EditText(CabUi.this);
                e.setHint(L.t(CabUi.this, "Shehar ka naam"));
                e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
                new AlertDialog.Builder(getActivity()).setTitle(L.t(CabUi.this, title)).setView(e)
                        .setPositiveButton("OK", new DialogInterface.OnClickListener() {
                            public void onClick(DialogInterface d2, int w2) {
                                String v = e.getText().toString().trim();
                                if (v.length() > 1) done.pick(v.substring(0, 1).toUpperCase() + v.substring(1));
                            }
                        }).setNegativeButton(L.t(CabUi.this, "Nahi"), null).show();
            }
        }).show();
    }

    void pickDate(String current, final Pick done) {
        Calendar c = Calendar.getInstance();
        try { java.util.Date d = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).parse(current); c.setTime(d); } catch (Exception ignored) {}
        DatePickerDialog dlg = new DatePickerDialog(getActivity(), new DatePickerDialog.OnDateSetListener() {
            public void onDateSet(DatePicker v, int y, int m, int d) {
                Calendar k = Calendar.getInstance();
                k.set(y, m, d);
                done.pick(Cab.iso(k.getTime()));
            }
        }, c.get(Calendar.YEAR), c.get(Calendar.MONTH), c.get(Calendar.DAY_OF_MONTH));
        dlg.getDatePicker().setMinDate(System.currentTimeMillis() - 1000);
        dlg.show();
    }

    void pickTime(String current, final Pick done) {
        int m = current == null || current.length() == 0 ? 6 * 60 : Cab.minutes(current);
        new TimePickerDialog(getActivity(), new TimePickerDialog.OnTimeSetListener() {
            public void onTimeSet(TimePicker v, int h, int mi) { done.pick((h < 10 ? "0" : "") + h + ":" + (mi < 10 ? "0" : "") + mi); }
        }, m / 60, m % 60, false).show();
    }

    // ---------------- form ----------------

    void group(String t) {
        TextView g = U.text(this, t, 10.5f, SAFFRON, U.BOLD);
        g.setText(L.t(this, t).toUpperCase());
        g.setLetterSpacing(0.08f);
        g.setPadding(dp(2), dp(12), 0, dp(2));
        form.addView(g);
    }

    TextView label(String t) {
        TextView l = U.text(this, t, 11.5f, INK2, U.BOLD);
        l.setPadding(dp(2), dp(8), 0, dp(4));
        return l;
    }

    /** Labelled text box. */
    EditText input(LinearLayout into, String lab, String hint, String value, int type) {
        LinearLayout c = U.col(this);
        c.addView(label(lab));
        EditText e = new EditText(this);
        e.setHint(L.t(this, hint));
        e.setText(value == null ? "" : value);
        e.setInputType(type);
        e.setSingleLine(type != (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE));
        e.setTextSize(14);
        e.setTextColor(U.INK);
        e.setHintTextColor(0xFF9CA3AF);
        e.setTypeface(U.BOLD);
        e.setBackground(U.roundStroke(FIELD, dp(12), dp(1), LINE));
        e.setPadding(dp(12), dp(9), dp(10), dp(9));
        c.addView(e, new LinearLayout.LayoutParams(-1, -2));
        into.addView(c, new LinearLayout.LayoutParams(-1, -2));
        return e;
    }

    /** Labelled tap-to-pick box; returns the value TextView. */
    TextView pickBox(LinearLayout into, String lab, String value, int icon, final Runnable onTap) {
        LinearLayout c = U.col(this);
        c.addView(label(lab));
        LinearLayout b = U.row(this);
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setBackground(U.ripple(U.roundStroke(FIELD, dp(12), dp(1), LINE), 0x22035E43));
        b.setPadding(dp(12), dp(9), dp(10), dp(9));
        TextView v = U.text(this, value, 14, U.INK, U.BOLD);
        v.setSingleLine(true);
        b.addView(v, new LinearLayout.LayoutParams(0, -2, 1));
        if (icon != 0) b.addView(U.icon(this, icon, BRAND_GREEN, 16), new LinearLayout.LayoutParams(dp(16), dp(16)));
        b.setOnClickListener(new View.OnClickListener() { public void onClick(View x) { onTap.run(); } });
        c.addView(b);
        into.addView(c, new LinearLayout.LayoutParams(-1, -2));
        return v;
    }

    /** Two equal columns; build each with the given container. */
    LinearLayout[] two(LinearLayout into) {
        LinearLayout r = U.row(this);
        LinearLayout a = U.col(this), b = U.col(this);
        r.addView(a, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(new View(this), new LinearLayout.LayoutParams(dp(8), 1));
        r.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
        into.addView(r);
        return new LinearLayout[]{a, b};
    }

    interface Chose { void chose(int i); }

    /** A row of boxes, one selected. */
    LinearLayout choiceRow(final String[][] items, int on, final Chose cb) {
        final LinearLayout ty = U.row(this);
        final int[] sel = {on};
        final Runnable paint = new Runnable() {
            public void run() {
                for (int i = 0; i < ty.getChildCount(); i++) {
                    LinearLayout t = (LinearLayout) ty.getChildAt(i);
                    boolean s = i == sel[0];
                    t.setBackground(s ? U.roundStroke(GREEN_SOFT, dp(12), dp(2), BRAND_GREEN) : U.roundStroke(FIELD, dp(12), dp(1), LINE));
                    ((TextView) t.getChildAt(0)).setTextColor(s ? BRAND_GREEN : INK2);
                }
            }
        };
        for (int i = 0; i < items.length; i++) {
            LinearLayout t = U.col(this);
            t.setGravity(Gravity.CENTER);
            t.setPadding(dp(2), dp(7), dp(2), dp(7));
            TextView a = U.text(this, items[i][0], 13, INK2, U.BOLD);
            a.setGravity(Gravity.CENTER);
            a.setSingleLine(true);
            t.addView(a, new LinearLayout.LayoutParams(-1, -2));
            if (items[i].length > 1) {
                TextView b = U.text(this, items[i][1], 10, U.MUTED, U.MEDIUM);
                b.setGravity(Gravity.CENTER);
                b.setSingleLine(true);
                t.addView(b, new LinearLayout.LayoutParams(-1, -2));
            }
            final int idx = i;
            t.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { sel[0] = idx; paint.run(); if (cb != null) cb.chose(idx); } });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.leftMargin = dp(6);
            ty.addView(t, lp);
        }
        paint.run();
        return ty;
    }

    View steps(int at) {
        LinearLayout st = U.row(this);
        st.setGravity(Gravity.CENTER_VERTICAL);
        String[] names = {"Driver", "Gaadi", "Trip"};
        for (int i = 0; i < 3; i++) {
            boolean done = i < at, cur = i == at;
            TextView n = U.text(this, done ? "✓" : String.valueOf(i + 1), 11, done || cur ? Color.WHITE : U.MUTED, U.BOLD);
            n.setGravity(Gravity.CENTER);
            n.setBackground(done ? U.round(BRAND_GREEN, dp(11)) : cur ? U.round(SAFFRON, dp(11)) : U.roundStroke(Color.WHITE, dp(11), dp(2), LINE));
            st.addView(n, new LinearLayout.LayoutParams(dp(22), dp(22)));
            TextView l = U.text(this, names[i], 11.5f, cur ? U.INK : U.MUTED, U.BOLD);
            l.setPadding(dp(5), 0, dp(5), 0);
            st.addView(l);
            if (i < 2) { View ln = new View(this); ln.setBackgroundColor(done ? BRAND_GREEN : LINE); st.addView(ln, new LinearLayout.LayoutParams(0, dp(2), 1)); }
        }
        return st;
    }

    View stepper(String[] names, int at) {
        LinearLayout st = U.row(this);
        st.setGravity(Gravity.TOP);
        for (int i = 0; i < names.length; i++) {
            LinearLayout col = U.col(this);
            col.setGravity(Gravity.CENTER_HORIZONTAL);
            boolean done = i <= at;
            TextView n = U.text(this, done ? "✓" : String.valueOf(i + 1), 11, done ? Color.WHITE : U.MUTED, U.BOLD);
            n.setGravity(Gravity.CENTER);
            n.setBackground(i == at ? U.round(SAFFRON, dp(11)) : done ? U.round(BRAND_GREEN, dp(11)) : U.roundStroke(Color.WHITE, dp(11), dp(2), LINE));
            col.addView(n, new LinearLayout.LayoutParams(dp(22), dp(22)));
            TextView l = U.text(this, names[i], 10, i == at ? U.INK : U.MUTED, U.BOLD);
            l.setGravity(Gravity.CENTER);
            l.setPadding(0, dp(4), 0, 0);
            col.addView(l, new LinearLayout.LayoutParams(-1, -2));
            st.addView(col, new LinearLayout.LayoutParams(0, -2, 1));
        }
        return st;
    }

    // ---------------- seats ----------------

    /** small seat icon: backrest + cushion */
    class SeatIcon extends View {
        int color; String label;
        SeatIcon(int color, String label) { super(CabUi.this); this.color = color; this.label = label; }
        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), h = getHeight();
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            p.setColor(color);
            c.drawRoundRect(new RectF(w * 0.12f, 0, w * 0.88f, h * 0.3f), w * 0.15f, w * 0.15f, p);
            c.drawRoundRect(new RectF(0, h * 0.36f, w, h), w * 0.2f, w * 0.2f, p);
            if (label != null) {
                p.setColor(Color.WHITE); p.setTypeface(U.BOLD); p.setTextSize(h * 0.4f); p.setTextAlign(Paint.Align.CENTER);
                c.drawText(label, w / 2, h * 0.82f, p);
            }
        }
    }

    View seatStrip(Cab.Trip t) {
        int left = t.left();
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setBackground(U.round(FIELD, dp(12)));
        r.setPadding(dp(10), dp(7), dp(10), dp(7));
        r.addView(U.text(this, "Seats", 11, U.MUTED, U.BOLD), U.lpm(this, -2, -2, 0, 0, 8, 0));
        LinearLayout icons = U.row(this);
        int[][] rw = Cab.rows(t.seats);
        for (int ri = 0; ri < rw.length; ri++) {
            LinearLayout g = U.row(this);
            if (ri == 0) g.addView(new SeatIcon(0xFF4B5563, null), U.lpm(this, dp(14), dp(15), 0, 0, 3, 0));
            for (int s : rw[ri]) g.addView(new SeatIcon(t.taken.contains(s) ? SEAT_TAKEN : t.held.contains(s) ? SEAT_HELD : SEAT_FREE, null), U.lpm(this, dp(14), dp(15), 0, 0, 3, 0));
            icons.addView(g, U.lpm(this, -2, -2, 0, 0, 6, 0));
        }
        HorizontalScrollView h = hs(icons);
        r.addView(h, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(U.text(this, left + "/" + t.seats + " " + L.t(this, "khali"), 12, left == 0 ? RED : left <= 2 ? SAFFRON : SEAT_FREE, U.BOLD));
        return r;
    }

    View legend(int color, String lab) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.addView(new SeatIcon(color, null), new LinearLayout.LayoutParams(dp(13), dp(14)));
        r.addView(U.text(this, " " + L.t(this, lab), 11, INK2, U.BOLD));
        return r;
    }

    interface SeatsChanged { void changed(); }

    /** Top-down car; free seats toggle into the picked set. */
    View seatPicker(final Cab.Trip t, final Set<Integer> picked, final SeatsChanged cb) {
        LinearLayout wrap = U.col(this);
        wrap.setGravity(Gravity.CENTER_HORIZONTAL);
        wrap.setBackground(U.roundStroke(FIELD, dp(14), dp(1), LINE));
        wrap.setPadding(dp(12), dp(12), dp(12), dp(10));
        LinearLayout car = U.col(this);
        car.setGravity(Gravity.CENTER_HORIZONTAL);
        GradientDrawable body = new GradientDrawable();
        body.setColor(Color.WHITE);
        body.setStroke(dp(2), 0xFFCBD5CE);
        body.setCornerRadii(new float[]{dp(46), dp(46), dp(46), dp(46), dp(22), dp(22), dp(22), dp(22)});
        car.setBackground(body);
        car.setPadding(dp(16), dp(14), dp(16), dp(14));
        View glass = new View(this);
        glass.setBackground(U.round(0xFFDCE7F2, dp(10)));
        car.addView(glass, U.lpm(this, dp(120), dp(14), 0, 0, 0, 10));
        int[][] rw = Cab.rows(t.seats);
        for (int ri = 0; ri < rw.length; ri++) {
            LinearLayout row = U.row(this);
            row.setGravity(Gravity.CENTER);
            if (ri == 0) row.addView(new SeatIcon(0xFF4B5563, "D"), U.lpm(this, dp(36), dp(38), 4, 0, rw[0].length == 1 ? 34 : 4, 0));
            for (final int s : rw[ri]) {
                final SeatIcon si = new SeatIcon(t.taken.contains(s) ? SEAT_TAKEN : t.held.contains(s) ? SEAT_HELD : picked.contains(s) ? SEAT_MINE : SEAT_FREE, String.valueOf(s));
                if (t.free(s)) si.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        if (picked.contains(s)) picked.remove(s); else picked.add(s);
                        si.color = picked.contains(s) ? SEAT_MINE : SEAT_FREE;
                        si.invalidate();
                        if (cb != null) cb.changed();
                    }
                });
                row.addView(si, U.lpm(this, dp(36), dp(38), 4, 0, 4, 0));
            }
            car.addView(row, U.lpm(this, -2, -2, 0, ri == 0 ? 0 : 10, 0, 0));
        }
        wrap.addView(car, new LinearLayout.LayoutParams(-2, -2));
        LinearLayout lg = U.row(this);
        lg.setGravity(Gravity.CENTER);
        lg.setPadding(0, dp(10), 0, 0);
        lg.addView(legend(SEAT_FREE, "Khali"), U.lpm(this, -2, -2, 0, 0, 12, 0));
        lg.addView(legend(SEAT_TAKEN, "Bhari"), U.lpm(this, -2, -2, 0, 0, 12, 0));
        if (!t.held.isEmpty()) lg.addView(legend(SEAT_HELD, "Request me"), U.lpm(this, -2, -2, 0, 0, 12, 0));
        lg.addView(legend(SEAT_MINE, "Aapki"));
        wrap.addView(lg, new LinearLayout.LayoutParams(-1, -2));
        return wrap;
    }

    // ---------------- people ----------------

    static final int[][] FACE = {{0xFFC68B59, 0xFF1F7A4D, 0xFF1A1A1A}, {0xFFB97A4B, 0xFF1D4ED8, 0xFF2B2B2B}, {0xFFD29A6A, 0xFF7C3AED, 0xFF111111}, {0xFFA8693E, 0xFFEA580C, 0xFF3A3A3A}};

    /** Drawn portrait used until the driver uploads a selfie. */
    class FaceArt extends View {
        int[] f;
        FaceArt(int[] f) { super(CabUi.this); this.f = f; }
        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), h = getHeight(), cx = w / 2;
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            Path clip = new Path();
            clip.addCircle(cx, h / 2, w / 2, Path.Direction.CW);
            c.save(); c.clipPath(clip);
            p.setColor(0xFFDDE9E0); c.drawRect(0, 0, w, h, p);
            p.setColor(f[1]); c.drawOval(new RectF(w * 0.08f, h * 0.68f, w * 0.92f, h * 1.35f), p);
            p.setColor(Color.WHITE);
            Path col = new Path();
            col.moveTo(cx - w * 0.12f, h * 0.7f); col.lineTo(cx, h * 0.84f); col.lineTo(cx + w * 0.12f, h * 0.7f); col.close(); c.drawPath(col, p);
            p.setColor(f[0]); c.drawRect(cx - w * 0.08f, h * 0.55f, cx + w * 0.08f, h * 0.72f, p);
            c.drawOval(new RectF(cx - w * 0.21f, h * 0.2f, cx + w * 0.21f, h * 0.66f), p);
            p.setColor(f[2]);
            c.drawArc(new RectF(cx - w * 0.23f, h * 0.14f, cx + w * 0.23f, h * 0.5f), 180, 180, true, p);
            c.drawRoundRect(new RectF(cx - w * 0.1f, h * 0.5f, cx + w * 0.1f, h * 0.535f), w * 0.03f, w * 0.03f, p);
            p.setColor(0xFF1A1A1A); c.drawCircle(cx - w * 0.08f, h * 0.42f, w * 0.022f, p); c.drawCircle(cx + w * 0.08f, h * 0.42f, w * 0.022f, p);
            c.restore();
        }
    }

    /** Driver photo (uploaded selfie) in a circle, drawn portrait until it loads. */
    View avatar(String photo, String seed, int sizeDp) {
        FrameLayout f = new FrameLayout(this);
        int k = Math.abs(seed == null ? 0 : seed.hashCode()) % FACE.length;
        f.addView(new FaceArt(FACE[k]), new FrameLayout.LayoutParams(-1, -1));
        if (photo != null && photo.length() > 0) {
            ImageView iv = new ImageView(this);
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            U.clip(iv, dp(sizeDp) / 2f);
            Img.load(iv, photo, 200);
            f.addView(iv, new FrameLayout.LayoutParams(-1, -1));
        }
        f.setLayoutParams(new LinearLayout.LayoutParams(dp(sizeDp), dp(sizeDp)));
        return f;
    }

    // ---------------- location ----------------

    /** True when the installed app (shell) asks for location at all; older APKs do not. */
    boolean locDeclared() {
        try {
            PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_PERMISSIONS);
            if (pi.requestedPermissions != null) for (String s : pi.requestedPermissions) if (Manifest.permission.ACCESS_FINE_LOCATION.equals(s)) return true;
        } catch (Exception ignored) {}
        return false;
    }

    boolean locGranted() {
        if (Build.VERSION.SDK_INT < 23) return locDeclared();
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    void askLoc() {
        if (Build.VERSION.SDK_INT >= 23) getActivity().requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, LOC_REQ);
    }

    @SuppressWarnings("MissingPermission")
    Location lastLocation() {
        if (!locGranted()) return null;
        try {
            LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            Location best = null;
            for (String pr : lm.getProviders(true)) {
                Location l = lm.getLastKnownLocation(pr);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            }
            return best;
        } catch (Exception e) { return null; }
    }

    /** Card telling the user to install the new app version (needed for live location). */
    View updateCard() {
        LinearLayout c = U.row(this);
        c.setGravity(Gravity.CENTER_VERTICAL);
        c.setBackground(U.round(0xFFFFF4E8, dp(16)));
        c.setPadding(dp(12), dp(10), dp(12), dp(10));
        LinearLayout t = U.col(this);
        t.addView(U.text(this, "Live location ke liye app update karo", 13, 0xFF7A3C03, U.BOLD));
        t.addView(U.text(this, "Naya version ek baar install karna hoga", 11, 0xFF9A4A04, U.MEDIUM));
        c.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        TextView b = smallBtn("Update", SAFFRON, Color.WHITE);
        b.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { if (U.play()) Live.openPlayStore(CabUi.this); else U.open(CabUi.this, U.SITE + "/downloads/sanzari-tourism.apk"); } });
        c.addView(b);
        return c;
    }

    // ---------------- photos ----------------

    interface ImageDone { void done(String ref); }
    ImageDone pendingImage;

    void pickImage(ImageDone done) {
        pendingImage = done;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
        i.setType("image/*");
        i.addCategory(Intent.CATEGORY_OPENABLE);
        try { startActivityForResult(Intent.createChooser(i, L.t(this, "Photo chuno")), PICK_IMAGE); }
        catch (Exception e) { toast("Gallery nahi khuli"); }
    }

    @Override
    public void onActivityResult(int request, int result, Intent data) {
        if (request != PICK_IMAGE || result != android.app.Activity.RESULT_OK || data == null || data.getData() == null) return;
        final Uri uri = data.getData();
        final ImageDone done = pendingImage;
        toast("Photo upload ho rahi hai…");
        final String[] ref = {null};
        bg(new Work() { public void call() throws Exception { ref[0] = "fs:" + uploadImage(uri); } }, new Done() {
            public void done(String err) {
                if (err != null) { toast(L.t(CabUi.this, "Photo upload nahi hui: ") + err); return; }
                if (done != null) done.done(ref[0]);
            }
        });
    }

    String uploadImage(Uri uri) throws Exception {
        InputStream in = getContentResolver().openInputStream(uri);
        byte[] raw = Img.readAll(in);
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(raw, 0, raw.length, o);
        int sample = 1;
        while (Math.max(o.outWidth, o.outHeight) / (sample * 2) >= 1024) sample *= 2;
        BitmapFactory.Options o2 = new BitmapFactory.Options();
        o2.inSampleSize = sample;
        Bitmap b = BitmapFactory.decodeByteArray(raw, 0, raw.length, o2);
        if (b == null) throw new Exception("Photo padhi nahi gayi");
        float scale = Math.min(1f, 1024f / Math.max(b.getWidth(), b.getHeight()));
        if (scale < 1f) b = Bitmap.createScaledBitmap(b, Math.round(b.getWidth() * scale), Math.round(b.getHeight() * scale), true);
        byte[] jpg = null;
        for (int q = 80; q >= 40; q -= 10) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.JPEG, q, out);
            jpg = out.toByteArray();
            if (jpg.length < 600 * 1024) break;
        }
        String b64 = android.util.Base64.encodeToString(jpg, android.util.Base64.NO_WRAP);
        return Fire.addDoc("appImages", new JSONObject().put("data", b64).put("w", b.getWidth()).put("h", b.getHeight()).put("bytes", jpg.length));
    }

    static void removeFromParent(View v) { if (v.getParent() != null) ((ViewGroup) v.getParent()).removeView(v); }
}
