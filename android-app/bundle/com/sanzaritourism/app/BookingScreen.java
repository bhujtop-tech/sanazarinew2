package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;
import android.app.DatePickerDialog;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Premium booking forms: custom package, cab/bus, hotel, train/flight. Saves an enquiry and opens WhatsApp. */
public class BookingScreen extends Screen {
    public static final String CUSTOM = "custom", CAB = "cab", HOTEL = "hotel", TICKET = "ticket";
    static final int SAFFRON = MainScreen.SAFFRON, BRAND_GREEN = MainScreen.BRAND_GREEN;

    String type;
    LinearLayout form;
    final Map<String, Object> fields = new LinkedHashMap<String, Object>(); // label -> EditText | String[] (choice) | int[] (stepper) | String[] date
    int dp(float v) { return U.dp(this, v); }

    static String title(String t) {
        return CAB.equals(t) ? "Cab / Bus booking" : HOTEL.equals(t) ? "Hotel booking" : TICKET.equals(t) ? "Train / Flight tickets" : "Custom package";
    }
    static String sub(String t) {
        return CAB.equals(t) ? "Pickup, drop aur gaadi chuno" : HOTEL.equals(t) ? "Shehar, dates aur hotel type batao"
                : TICKET.equals(t) ? "Kahan se kahan, kab aur kaunsi class" : "Apni pasand ka tour, hum plan banayenge";
    }

    @Override
    public void onCreate(Bundle state) {
        type = getIntent().getStringExtra("type");
        if (type == null) type = CUSTOM;
        Ga.screen(this, "Booking form " + title(type), "form_type", type);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(U.BG));
        FrameLayout stack = new FrameLayout(this);
        stack.setBackgroundColor(U.BG);
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        LinearLayout page = U.col(this);
        page.setPadding(0, 0, 0, dp(120));
        sv.addView(page);
        stack.addView(sv, new FrameLayout.LayoutParams(-1, -1));

        // header
        LinearLayout head = U.col(this);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{BRAND_GREEN, 0xFF035E43});
        g.setCornerRadii(new float[]{0, 0, 0, 0, dp(28), dp(28), dp(28), dp(28)});
        head.setBackground(g);
        head.setPadding(dp(20), dp(16), dp(20), dp(56));
        FrameLayout back = new FrameLayout(this);
        back.setBackground(U.ripple(U.round(0x26FFFFFF, dp(20)), 0x33FFFFFF));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(dp(22), dp(22));
        ip.gravity = Gravity.CENTER;
        back.addView(U.icon(this, R.drawable.ic_back, Color.WHITE, 22), ip);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        head.addView(back, new LinearLayout.LayoutParams(dp(40), dp(40)));
        LinearLayout tr = U.row(this);
        tr.setGravity(Gravity.CENTER_VERTICAL);
        tr.setPadding(0, dp(18), 0, 0);
        FrameLayout ic = new FrameLayout(this);
        ic.setBackground(U.round(Color.WHITE, dp(16)));
        View icv = serviceIcon(this, type, BRAND_GREEN);
        FrameLayout.LayoutParams ilp = new FrameLayout.LayoutParams(dp(26), dp(26));
        ilp.gravity = Gravity.CENTER;
        ic.addView(icv, ilp);
        tr.addView(ic, new LinearLayout.LayoutParams(dp(52), dp(52)));
        LinearLayout tt = U.col(this);
        tt.setPadding(dp(14), 0, 0, 0);
        tt.addView(U.text(this, title(type), 22, Color.WHITE, U.BOLD));
        tt.addView(U.text(this, sub(type), 13, 0xD9FFFFFF, U.MEDIUM));
        tr.addView(tt, new LinearLayout.LayoutParams(0, -2, 1));
        head.addView(tr);
        page.addView(head);

        // form card overlapping the header
        form = U.col(this);
        form.setBackground(U.round(Color.WHITE, dp(24)));
        form.setElevation(dp(6));
        form.setPadding(dp(16), dp(18), dp(16), dp(10));
        LinearLayout.LayoutParams fp = U.lpm(this, -1, -2, 16, 0, 16, 0);
        fp.topMargin = -dp(38);
        page.addView(form, fp);
        buildFields();

        // trust line
        LinearLayout trust = U.row(this);
        trust.setGravity(Gravity.CENTER);
        trust.setPadding(dp(20), dp(16), dp(20), 0);
        trust.addView(U.icon(this, R.drawable.ic_shield, U.MUTED, 14));
        TextView tl = U.text(this, "35 saal ka bharosa · Bhuj office · Reply 30 min me", 11.5f, U.MUTED, U.MEDIUM);
        tl.setPadding(dp(6), 0, 0, 0);
        trust.addView(tl);
        page.addView(trust);

        // sticky send button
        LinearLayout bar = U.row(this);
        bar.setBackground(U.roundStroke(Color.WHITE, dp(34), dp(1), 0x14035E43));
        bar.setElevation(dp(14));
        bar.setPadding(dp(8), dp(8), dp(8), dp(8));
        TextView send = U.button(this, "WhatsApp pe bhejo", U.WA, Color.WHITE, R.drawable.ic_chat);
        send.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { submit(); } });
        bar.addView(send, new LinearLayout.LayoutParams(-1, -2));
        FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(-1, -2);
        bp.gravity = Gravity.BOTTOM;
        bp.setMargins(dp(16), 0, dp(16), dp(14));
        stack.addView(bar, bp);
        setContentView(stack);
    }

    void buildFields() {
        group("Aapki details");
        text("Full Name", "Jaise Rakesh Patel", InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        text("WhatsApp Number", "10 digit mobile", InputType.TYPE_CLASS_PHONE);
        if (CUSTOM.equals(type)) {
            group("Trip");
            text("Destination", "Jaise Kashmir, Goa, Kerala", InputType.TYPE_TEXT_FLAG_CAP_WORDS);
            date("Travel Date");
            stepperRow("Days", 5, 1, "Nights", 4, 0);
            stepperRow("Adults", 2, 1, "Children", 0, 0);
            choice("Hotel Preference", "2 Star", "3 Star", "4 Star", "5 Star", "Luxury");
            choice("Cab Type", "Sedan", "SUV", "Tempo", "Luxury");
        } else if (CAB.equals(type)) {
            group("Safar");
            choice("Vehicle", "Sedan", "SUV", "Tempo", "Bus", "Luxury");
            text("From Location", "Pickup jagah", InputType.TYPE_TEXT_FLAG_CAP_WORDS);
            text("To Location", "Drop jagah", InputType.TYPE_TEXT_FLAG_CAP_WORDS);
            dateRow("Pickup Date", "Drop-off Date");
            stepperRow("Passengers", 4, 1, null, 0, 0);
        } else if (HOTEL.equals(type)) {
            group("Stay");
            text("City or Location", "Jaise Srinagar, Manali", InputType.TYPE_TEXT_FLAG_CAP_WORDS);
            dateRow("Check-in", "Check-out");
            stepperRow("Adults", 2, 1, "Children", 0, 0);
            choice("Hotel Preference", "2 Star", "3 Star", "4 Star", "5 Star");
        } else {
            group("Ticket");
            choice("Ticket Type", "Train", "Flight", "Bus");
            text("From", "Jaise Bhuj", InputType.TYPE_TEXT_FLAG_CAP_WORDS);
            text("To", "Jaise Jammu Tawi", InputType.TYPE_TEXT_FLAG_CAP_WORDS);
            date("Travel Date");
            stepperRow("Adults", 1, 1, "Children", 0, 0);
            choice("Class Preference", "Sleeper", "3AC", "2AC", "Economy", "Any");
        }
        group("Aur kuch?");
        EditText e = text("Specific Requirements", "Koi khaas zaroorat ho to likho (optional)", InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        e.setMinLines(3);
        e.setGravity(Gravity.TOP);
    }

    void group(String t) {
        TextView g = U.text(this, t.toUpperCase(Locale.ENGLISH), 11, SAFFRON, U.BOLD);
        g.setText(L.t(this, t).toUpperCase());
        g.setLetterSpacing(0.08f);
        g.setPadding(dp(2), form.getChildCount() == 0 ? 0 : dp(10), 0, dp(4));
        form.addView(g);
    }

    TextView label(String t) {
        TextView l = U.text(this, t, 12.5f, 0xFF374151, U.BOLD);
        l.setPadding(dp(2), dp(8), 0, dp(6));
        return l;
    }

    GradientDrawable box() { return U.roundStroke(0xFFF7F8F6, dp(14), dp(1), 0xFFE3E6E1); }

    EditText text(String label, String hint, int input) {
        form.addView(label(label));
        EditText e = new EditText(this);
        e.setHint(L.t(this, hint));
        e.setHintTextColor(0xFF9CA3AF);
        e.setTextColor(U.INK);
        e.setTextSize(15);
        e.setInputType(input == InputType.TYPE_CLASS_PHONE ? input : (InputType.TYPE_CLASS_TEXT | input));
        e.setBackground(box());
        e.setPadding(dp(14), dp(12), dp(14), dp(12));
        form.addView(e, new LinearLayout.LayoutParams(-1, -2));
        fields.put(label, e);
        return e;
    }

    View dateField(final String label) {
        final String[] val = {""};
        LinearLayout c = U.col(this);
        c.addView(label(label));
        LinearLayout b = U.row(this);
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setBackground(U.ripple(box(), 0x22035E43));
        b.setPadding(dp(14), dp(12), dp(12), dp(12));
        final TextView t = U.text(this, "Date chuno", 15, 0xFF9CA3AF, U.REGULAR);
        t.setSingleLine(true);
        b.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        b.addView(U.icon(this, R.drawable.ic_calendar, BRAND_GREEN, 18));
        b.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                Calendar cal = Calendar.getInstance();
                DatePickerDialog d = new DatePickerDialog(getActivity(), new DatePickerDialog.OnDateSetListener() {
                    public void onDateSet(android.widget.DatePicker p, int y, int m, int dd) {
                        Calendar x = Calendar.getInstance();
                        x.set(y, m, dd);
                        val[0] = new SimpleDateFormat("EEE, d MMM yyyy", Locale.ENGLISH).format(x.getTime());
                        t.setText(val[0]);
                        t.setTextColor(U.INK);
                    }
                }, cal.get(Calendar.YEAR), cal.get(Calendar.MONTH), cal.get(Calendar.DAY_OF_MONTH));
                d.getDatePicker().setMinDate(System.currentTimeMillis() - 1000);
                d.show();
            }
        });
        c.addView(b, new LinearLayout.LayoutParams(-1, -2));
        fields.put(label, val);
        return c;
    }

    void date(String label) { form.addView(dateField(label)); }

    void dateRow(String a, String b) {
        LinearLayout r = U.row(this);
        r.addView(dateField(a), new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(new View(this), new LinearLayout.LayoutParams(dp(10), 1));
        r.addView(dateField(b), new LinearLayout.LayoutParams(0, -2, 1));
        form.addView(r);
    }

    View stepper(String label, int start, final int min) {
        final int[] val = {start};
        LinearLayout c = U.col(this);
        c.addView(label(label));
        LinearLayout b = U.row(this);
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setBackground(box());
        b.setPadding(dp(6), dp(6), dp(6), dp(6));
        final TextView n = U.text(this, String.valueOf(start), 17, U.INK, U.BOLD);
        n.setGravity(Gravity.CENTER);
        TextView minus = stepBtn("−"), plus = stepBtn("+");
        minus.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { if (val[0] > min) { val[0]--; n.setText(String.valueOf(val[0])); } }
        });
        plus.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { if (val[0] < 99) { val[0]++; n.setText(String.valueOf(val[0])); } }
        });
        b.addView(minus, new LinearLayout.LayoutParams(dp(36), dp(36)));
        b.addView(n, new LinearLayout.LayoutParams(0, -2, 1));
        b.addView(plus, new LinearLayout.LayoutParams(dp(36), dp(36)));
        c.addView(b, new LinearLayout.LayoutParams(-1, -2));
        fields.put(label, val);
        return c;
    }

    TextView stepBtn(String s) {
        TextView t = U.text(this, s, 20, BRAND_GREEN, U.BOLD);
        t.setGravity(Gravity.CENTER);
        t.setIncludeFontPadding(false);
        t.setBackground(U.ripple(U.roundStroke(Color.WHITE, dp(12), dp(1), 0xFFDCE7DF), 0x22035E43));
        return t;
    }

    void stepperRow(String a, int av, int amin, String b, int bv, int bmin) {
        LinearLayout r = U.row(this);
        r.addView(stepper(a, av, amin), new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(new View(this), new LinearLayout.LayoutParams(dp(10), 1));
        if (b != null) r.addView(stepper(b, bv, bmin), new LinearLayout.LayoutParams(0, -2, 1));
        else r.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        form.addView(r);
    }

    void choice(String label, String... opts) {
        form.addView(label(label));
        final String[] val = {opts[0]};
        final List<TextView> chips = new ArrayList<TextView>();
        LinearLayout wrap = U.col(this);
        LinearLayout row = null;
        for (int i = 0; i < opts.length; i++) {
            if (i % 3 == 0) { row = U.row(this); wrap.addView(row, U.lpm(this, -1, -2, 0, i == 0 ? 0 : 8, 0, 0)); }
            final String o = opts[i];
            final TextView c = U.text(this, o, 13.5f, U.INK, U.BOLD);
            c.setGravity(Gravity.CENTER);
            c.setSingleLine(true);
            c.setPadding(dp(6), dp(11), dp(6), dp(11));
            c.setTag(o);
            chips.add(c);
            c.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { val[0] = o; paint(chips, o); }
            });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i % 3 != 0) lp.leftMargin = dp(8);
            row.addView(c, lp);
        }
        int rest = (3 - opts.length % 3) % 3;
        for (int i = 0; i < rest; i++) {
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, 1, 1);
            lp.leftMargin = dp(8);
            row.addView(new View(this), lp);
        }
        paint(chips, val[0]);
        form.addView(wrap);
        fields.put(label, val);
    }

    void paint(List<TextView> chips, String on) {
        for (TextView c : chips) {
            boolean sel = on.equals(c.getTag());
            c.setBackground(sel ? U.roundStroke(0xFFE8F3EC, dp(12), dp(2), BRAND_GREEN) : U.ripple(box(), 0x22035E43));
            c.setTextColor(sel ? BRAND_GREEN : 0xFF374151);
        }
    }

    String val(String k) {
        Object o = fields.get(k);
        if (o instanceof EditText) return ((EditText) o).getText().toString().trim();
        if (o instanceof int[]) return String.valueOf(((int[]) o)[0]);
        if (o instanceof String[]) return ((String[]) o)[0];
        return "";
    }

    void submit() {
        final String name = val("Full Name"), phone = val("WhatsApp Number").replaceAll("[^0-9+]", "");
        if (name.length() < 2) { Toast.makeText(this, L.t("Apna naam likho"), Toast.LENGTH_SHORT).show(); return; }
        if (phone.replace("+", "").length() < 10) { Toast.makeText(this, L.t("Sahi WhatsApp number likho"), Toast.LENGTH_SHORT).show(); return; }
        StringBuilder msg = new StringBuilder();
        msg.append("🌟 *").append(title(type).toUpperCase(Locale.ENGLISH)).append(" - SANZARI TOURISM APP* 🌟\n\n");
        StringBuilder notes = new StringBuilder();
        for (String k : fields.keySet()) {
            String v = val(k);
            if (v.length() == 0) continue;
            msg.append("• *").append(k).append(":* ").append(v).append('\n');
            if (!k.equals("Full Name") && !k.equals("WhatsApp Number")) notes.append(k).append(": ").append(v).append("; ");
        }
        msg.append("\nPlease share details and price. Thank you 🙏");
        String people = fields.containsKey("Adults") ? (Integer.parseInt(val("Adults")) + (fields.containsKey("Children") ? Integer.parseInt(val("Children")) : 0)) + ""
                : fields.containsKey("Passengers") ? val("Passengers") : "";
        String place = CUSTOM.equals(type) ? val("Destination") : CAB.equals(type) ? val("From Location") + " → " + val("To Location")
                : HOTEL.equals(type) ? val("City or Location") : val("From") + " → " + val("To");
        final String tour = title(type) + (place.trim().length() > 1 ? " · " + place : "");
        final String pp = people, nt = notes.toString();
        Ga.event(this, "generate_lead", "form_type", type, "lead_source", "app_form", "people", pp);
        Ga.event(this, "enquiry_" + type.toLowerCase(Locale.ENGLISH).replaceAll("[^a-z0-9]+", "_"), "people", pp);
        new Thread(new Runnable() {
            public void run() { try { Fire.saveEnquiry(name, phone, "", tour, pp, nt); } catch (Throwable ignored) {} }
        }).start();
        U.whatsapp(this, U.WA_OFFICE, msg.toString());
    }

    /** Line icon for a service: plus (custom), car (cab), hotel, train. */
    static View serviceIcon(android.content.Context c, String type, int color) {
        if (CUSTOM.equals(type)) { View v = new View(c); v.setBackground(new Plus.Cross(color)); return v; }
        int res = CAB.equals(type) ? R.drawable.ic_car : HOTEL.equals(type) ? R.drawable.ic_hotel : R.drawable.ic_train;
        return U.icon(c, res, color, 26);
    }
}
