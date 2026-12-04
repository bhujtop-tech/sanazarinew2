package com.sanzaritourism.app;

import android.app.DatePickerDialog;
import android.graphics.Color;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.sanzaritourism.shell.Screen;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * Day-by-day timeline with a departure date picker. Pick a date and every day shows its real date,
 * so the customer sees where they will be on which day.
 */
public class Plan {
    final Screen s;
    final List<String[]> days;        // {title, details, photo, night}
    final List<String> dates;         // yyyy-MM-dd departures set by the office
    final boolean seats, ownDate;
    final String tourName;
    String picked;
    LinearLayout chips, list, summary;

    static final int SAFFRON = MainScreen.SAFFRON, BRAND_GREEN = MainScreen.BRAND_GREEN;

    Plan(Screen s, String tourName, List<String[]> days, List<String> dates, boolean seats, boolean ownDate) {
        this.s = s; this.tourName = tourName; this.days = days; this.dates = dates; this.seats = seats; this.ownDate = ownDate;
        if (!dates.isEmpty()) picked = dates.get(0);
    }

    int dp(float v) { return U.dp(s, v); }

    /** Upcoming dates only, sorted. */
    static List<String> upcoming(List<String> in) {
        List<String> out = new ArrayList<String>();
        for (String d : in) { Date x = Data.parse(d.trim()); if (x != null && Plus.daysTo(x) >= 0) out.add(d.trim()); }
        java.util.Collections.sort(out);
        return out;
    }

    public View build() {
        LinearLayout c = U.col(s);
        c.addView(U.section(s, "Departure date chuno", "Date chuno, har din ki tareekh aur jagah neeche dikhegi"));
        chips = U.row(s);
        chips.setPadding(dp(16), 0, dp(10), dp(6));
        HorizontalScrollView hs = new HorizontalScrollView(s);
        hs.setHorizontalScrollBarEnabled(false);
        hs.addView(chips);
        c.addView(hs);
        summary = U.col(s);
        c.addView(summary, U.lpm(s, -1, -2, 16, 6, 16, 4));
        c.addView(U.section(s, "Din ba din plan", null));
        list = U.col(s);
        list.setPadding(dp(16), 0, dp(16), 0);
        c.addView(list);
        refresh();
        return c;
    }

    void refresh() {
        chips.removeAllViews();
        for (final String iso : dates) chips.addView(chip(iso));
        if (ownDate) {
            boolean custom = picked != null && !dates.contains(picked);
            LinearLayout own = U.col(s);
            own.setGravity(Gravity.CENTER);
            own.setBackground(U.ripple(custom ? U.roundStroke(0xFFFFF4E8, dp(16), dp(2), SAFFRON) : U.roundStroke(Color.WHITE, dp(16), dp(1), 0xFFDADDD5), 0x22035E43));
            own.setPadding(dp(14), dp(10), dp(14), dp(10));
            own.addView(U.icon(s, R.drawable.ic_calendar, custom ? SAFFRON : U.GREEN, 20));
            TextView t = U.text(s, custom ? Data.pretty(picked) : (dates.isEmpty() ? "Apni date chuno" : "Doosri date"), 12, custom ? 0xFF9A4A04 : U.GREEN, U.BOLD);
            t.setSingleLine(true);
            t.setPadding(0, dp(4), 0, 0);
            t.setHorizontallyScrolling(false);
            own.addView(t, new LinearLayout.LayoutParams(-2, -2));
            own.setMinimumWidth(dp(104));
            own.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    Calendar cal = Calendar.getInstance();
                    if (picked != null && Data.parse(picked) != null) cal.setTime(Data.parse(picked));
                    DatePickerDialog dlg = new DatePickerDialog(s.getActivity(), new DatePickerDialog.OnDateSetListener() {
                        public void onDateSet(android.widget.DatePicker dpk, int y, int m, int d) {
                            picked = String.format(Locale.US, "%04d-%02d-%02d", y, m + 1, d);
                            refresh();
                        }
                    }, cal.get(Calendar.YEAR), cal.get(Calendar.MONTH), cal.get(Calendar.DAY_OF_MONTH));
                    dlg.getDatePicker().setMinDate(System.currentTimeMillis() - 1000);
                    dlg.show();
                }
            });
            chips.addView(own, U.lpm(s, -2, -1, 0, 0, 10, 0));
        }
        if (dates.isEmpty() && !ownDate) chips.addView(U.body(s, "Naye dates jald. WhatsApp karke poocho."));

        // summary: start -> end
        summary.removeAllViews();
        Date start = picked == null ? null : Data.parse(picked);
        if (start != null && days.size() > 0) {
            LinearLayout r = U.row(s);
            r.setGravity(Gravity.CENTER_VERTICAL);
            r.setBackground(U.round(0xFFE8F3EC, dp(14)));
            r.setPadding(dp(12), dp(10), dp(12), dp(10));
            r.addView(U.icon(s, R.drawable.ic_calendar, BRAND_GREEN, 18));
            SimpleDateFormat f = new SimpleDateFormat("EEE d MMM", Locale.ENGLISH);
            TextView t = U.text(s, f.format(start) + "  →  " + f.format(Data.addDays(start, days.size() - 1)) + "  ·  " + L.f("%d din", days.size()), 13, BRAND_GREEN, U.BOLD);
            t.setPadding(dp(8), 0, 0, 0);
            r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
            summary.addView(r);
            if (seats) {
                View sb = Plus.seatBar(s, picked, false);
                if (sb != null) {
                    LinearLayout box = U.col(s);
                    box.setBackground(U.round(Color.WHITE, dp(14)));
                    box.setPadding(dp(12), dp(10), dp(12), dp(12));
                    box.addView(sb);
                    summary.addView(box, U.lpm(s, -1, -2, 0, 8, 0, 0));
                }
            }
        }

        list.removeAllViews();
        for (int i = 0; i < days.size(); i++) list.addView(dayRow(i, start, i == days.size() - 1));
    }

    View chip(final String iso) {
        Date d = Data.parse(iso);
        boolean on = iso.equals(picked);
        LinearLayout c = U.col(s);
        c.setBackground(U.ripple(on ? U.roundStroke(BRAND_GREEN, dp(16), dp(2), BRAND_GREEN) : U.roundStroke(Color.WHITE, dp(16), dp(1), 0xFFDADDD5), 0x22035E43));
        c.setPadding(dp(14), dp(10), dp(14), dp(10));
        TextView wd = U.text(s, new SimpleDateFormat("EEE", Locale.ENGLISH).format(d), 11, on ? 0xCCFFFFFF : U.MUTED, U.MEDIUM);
        wd.setSingleLine(true);
        c.addView(wd);
        TextView dt = U.text(s, Data.pretty(iso), 16, on ? Color.WHITE : U.GREEN, U.BOLD);
        dt.setSingleLine(true);
        c.addView(dt);
        if (seats) {
            int[] st = Plus.seats(s, iso);
            if (st != null) {
                int left = Math.max(0, st[1] - st[0]);
                TextView sl = U.text(s, left == 0 ? "Full" : L.f("%d left", left), 10.5f, on ? 0xFFFFE2C2 : left <= 5 ? SAFFRON : U.MUTED, U.BOLD);
                sl.setSingleLine(true);
                c.addView(sl);
            }
        }
        c.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { picked = iso; refresh(); }
        });
        c.setLayoutParams(U.lpm(s, -2, -1, 0, 0, 10, 0));
        c.setMinimumWidth(dp(78));
        return c;
    }

    View dayRow(int i, Date start, boolean last) {
        final String[] d = days.get(i);
        LinearLayout row = U.row(s);
        // rail: dot + line
        FrameLayout rail = new FrameLayout(s);
        View line = new View(s);
        line.setBackgroundColor(0xFFDCE7DF);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(dp(2), last ? dp(22) : -1);
        lp.gravity = Gravity.CENTER_HORIZONTAL;
        rail.addView(line, lp);
        TextView dot = U.text(s, String.valueOf(i + 1), 12, Color.WHITE, U.BOLD);
        dot.setGravity(Gravity.CENTER);
        dot.setIncludeFontPadding(false);
        dot.setBackground(U.roundStroke(i == 0 || last ? SAFFRON : BRAND_GREEN, dp(14), dp(2), Color.WHITE));
        FrameLayout.LayoutParams dpp = new FrameLayout.LayoutParams(dp(28), dp(28));
        dpp.gravity = Gravity.CENTER_HORIZONTAL;
        dpp.topMargin = dp(8);
        rail.addView(dot, dpp);
        row.addView(rail, new LinearLayout.LayoutParams(dp(30), -1));

        LinearLayout card = U.col(s);
        card.setBackground(U.round(Color.WHITE, dp(16)));
        U.soft(card);
        if (d[2] != null && d[2].length() > 0) {
            ImageView pic = new ImageView(s);
            pic.setScaleType(ImageView.ScaleType.CENTER_CROP);
            pic.setBackground(U.round(0xFFE8F3EC, dp(16)));
            U.clip(pic, dp(16));
            Img.load(pic, d[2], 700);
            card.addView(pic, new LinearLayout.LayoutParams(-1, dp(120)));
        }
        LinearLayout tx = U.col(s);
        tx.setPadding(dp(12), dp(10), dp(12), dp(12));
        LinearLayout dd = U.row(s);
        dd.setGravity(Gravity.CENTER_VERTICAL);
        TextView tag = U.text(s, L.f("Day %d", i + 1), 10.5f, 0xFF9A4A04, U.BOLD);
        tag.setBackground(U.round(0xFFFDEBD8, dp(6)));
        tag.setPadding(dp(6), dp(1), dp(6), dp(1));
        dd.addView(tag, U.lpm(s, -2, -2, 0, 0, 8, 0));
        if (start != null) dd.addView(U.text(s, new SimpleDateFormat("EEEE, d MMM", Locale.ENGLISH).format(Data.addDays(start, i)), 11.5f, U.GREEN, U.BOLD));
        tx.addView(dd);
        TextView tt = U.text(s, d[0], 15.5f, U.INK, U.BOLD);
        tt.setPadding(0, dp(4), 0, 0);
        tx.addView(tt);
        if (d[1] != null && d[1].trim().length() > 0) {
            final TextView det = U.text(s, d[1].trim(), 13, 0xFF4B5563, U.REGULAR);
            det.setPadding(0, dp(3), 0, 0);
            det.setMaxLines(4);
            det.setEllipsize(TextUtils.TruncateAt.END);
            det.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { det.setMaxLines(det.getMaxLines() > 4 ? 4 : 100); }
            });
            tx.addView(det);
        }
        if (d.length > 3 && d[3] != null && d[3].length() > 0) {
            LinearLayout m = U.row(s);
            m.setGravity(Gravity.CENTER_VERTICAL);
            m.setPadding(0, dp(6), 0, 0);
            m.addView(U.icon(s, R.drawable.ic_moon, U.MUTED, 13));
            TextView n = U.text(s, d[3], 11.5f, U.MUTED, U.BOLD);
            n.setPadding(dp(5), 0, 0, 0);
            m.addView(n);
            tx.addView(m);
        }
        card.addView(tx);
        row.addView(card, U.lpm(s, 0, -2, 8, 0, 0, 12));
        ((LinearLayout.LayoutParams) card.getLayoutParams()).weight = 1;
        return row;
    }

    /** WhatsApp text for booking the picked date. */
    String bookMessage() {
        return "Hi Sanzari Tourism, mane \"" + tourName + "\"" + (picked != null ? " " + Data.pretty(picked) + " date" : "") + " ma booking karvi che.";
    }
}
