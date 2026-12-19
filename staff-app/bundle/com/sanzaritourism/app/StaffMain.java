package com.sanzaritourism.app;

import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.text.TextUtils;
import android.widget.ImageView;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Sanzari Office app (staff only). Premium native screens over the Sanzari Accounts data.
 * This class: Leads, Missed calls, Money, Reports & P&L, Commission, Calculator, Ask AI, Activity,
 * Manifest, More/Admin. View + add/update only, nothing is ever deleted.
 */
public class StaffMain extends StaffForms {

    String leadsView = "Inquiries", leadsFilter = "Open", callFilter = "Pending", moneyScope = "tourism", plRange = "All", commPerson = "Mustak";

    // ---------------- leads ----------------

    @Override
    Runnable leads() {
        return new Runnable() {
            public void run() {
                if ("Missed calls".equals(leadsView)) { missedBody(true); return; }
                LinearLayout col = page(true);
                titleRow(col, "Leads").addView(roundBtn("plus", true, new View.OnClickListener() { public void onClick(View v) { go(newInquiry()); } }));
                col.addView(segment(new String[]{"Inquiries", "Missed calls"}, leadsView, new Pick() { public void pick(String v) { leadsView = v; redraw(); } }), m(0, 0, 0, 12));
                String today = StaffData.today();
                int od = 0, td = 0, nw = 0, bk = 0, lost = 0;
                for (JSONObject q : StaffData.get("tourInquiries")) {
                    String fu = StaffData.str(q, "followUpDate"), st = StaffData.str(q, "status").toLowerCase(Locale.US);
                    if (openLead(q) && fu.length() >= 10 && fu.compareTo(today) < 0) od++;
                    if (openLead(q) && fu.startsWith(today)) td++;
                    if (st.equals("new")) nw++;
                    if (st.contains("convert") || st.contains("book")) bk++;
                    if (st.contains("lost")) lost++;
                }
                int calls = callLeads(3650).size();
                col.addView(chips(new String[]{"Open|All open", "Calls|From calls " + calls, "Overdue|Late " + od, "Today|Today " + td, "New|New " + nw, "Booked|Booked " + bk, "Lost|Lost " + lost}, leadsFilter, new Pick() {
                    public void pick(String v) { leadsFilter = v; redraw(); }
                }), m(0, 0, 0, 12));
                List<JSONObject> qs = new ArrayList<JSONObject>();
                for (JSONObject q : StaffData.get("tourInquiries")) {
                    String fu = StaffData.str(q, "followUpDate"), st = StaffData.str(q, "status").toLowerCase(Locale.US);
                    boolean ok;
                    if ("Overdue".equals(leadsFilter)) ok = openLead(q) && fu.length() >= 10 && fu.compareTo(today) < 0;
                    else if ("Today".equals(leadsFilter)) ok = openLead(q) && fu.startsWith(today);
                    else if ("New".equals(leadsFilter)) ok = st.equals("new");
                    else if ("Booked".equals(leadsFilter)) ok = st.contains("convert") || st.contains("book");
                    else if ("Lost".equals(leadsFilter)) ok = st.contains("lost");
                    else if ("Calls".equals(leadsFilter)) ok = isCallLead(q);
                    else ok = openLead(q);
                    if (ok) qs.add(q);
                }
                boolean byFu = "Overdue".equals(leadsFilter) || "Today".equals(leadsFilter);
                StaffData.sortBy(qs, byFu ? "followUpDate" : "createdAt", !byFu);
                for (int i = 0; i < qs.size() && i < 120; i++) col.addView(leadCard(qs.get(i)), m(0, 0, 0, 8));
                if (qs.isEmpty()) empty(col, "Overdue".equals(leadsFilter) ? "No late follow-ups. Well done!" : "Nothing here");
            }
        };
    }

    static final String[] CARD_STYLES = {"A · Money strip", "B · Ring + due", "C · Mini boarding pass", "D · Status colour + bar"};

    /** A real booking to show in previews (latest one with a payment), or a sample. */
    JSONObject sampleBooking() {
        List<JSONObject> l = new ArrayList<JSONObject>(StaffData.get("tourBookings"));
        StaffData.sortBy(l, "createdAt", true);
        for (JSONObject b : l) if (!StaffData.cancelled(b) && StaffData.paid(b) > 0 && StaffData.due(b) > 0) return b;
        for (JSONObject b : l) if (!StaffData.cancelled(b)) return b;
        try {
            return new JSONObject("{\"customerName\":\"Aarav Patel\",\"customerPhone\":\"9876543210\",\"bookingNumber\":\"SZ-1024\",\"destination\":\"Kashmir\","
                    + "\"tourDate\":\"" + StaffData.today() + "\",\"travelClass\":\"3AC\",\"membersCount\":4,\"totalAmount\":64000,\"balanceDue\":24000,"
                    + "\"paymentHistory\":[{\"date\":\"" + StaffData.today() + "\",\"amount\":40000,\"paymentMode\":\"UPI\"}]}");
        } catch (Exception e) { return new JSONObject(); }
    }

    /** Booking card design: each design shown as a real card, tap to use it. */
    void cardPicker() {
        final android.app.Dialog[] dlg = new android.app.Dialog[1];
        LinearLayout c = U.col(this);
        c.addView(h17("Booking card design"));
        c.addView(s12("How booking cards look in lists. Tap one to use it."), m(0, 2, 0, 12));
        JSONObject b = sampleBooking();
        final int cur = prefs.getInt("cardStyle", 0);
        for (int i = 0; i < CARD_STYLES.length; i++) {
            final int idx = i;
            LinearLayout hd = U.row(this);
            hd.setGravity(Gravity.CENTER_VERTICAL);
            hd.addView(tx(CARD_STYLES[i], 13, i == cur ? Px.OR_TXT : Px.INK2, Px.SEMI), w(1));
            if (i == cur) hd.addView(tick());
            c.addView(hd, m(0, i == 0 ? 0 : 12, 0, 6));
            prefs.edit().putInt("cardStyle", i).commit();
            View card;
            try { card = bookingCard(b, true); } catch (Throwable t) { card = s12("Preview not available"); }
            prefs.edit().putInt("cardStyle", cur).commit();
            card.setClickable(false);
            FrameLayout wrap = new FrameLayout(this);
            wrap.setPadding(dp(3), dp(3), dp(3), dp(3));
            wrap.setBackground(i == cur ? Px.stroke(Color.TRANSPARENT, dp(20), dp(2), Px.OR) : null);
            wrap.addView(card);
            View hit = new View(this);   // whole card picks the design, not the call / WhatsApp buttons inside it
            hit.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { prefs.edit().putInt("cardStyle", idx).apply(); close(dlg); redraw(); toast(CARD_STYLES[idx] + " is on"); } });
            wrap.addView(hit, new FrameLayout.LayoutParams(-1, -1));
            c.addView(wrap);
        }
        dlg[0] = sheet(c);
    }

    /** Receipt design: 2 x 2 previews of the real receipt images. */
    void receiptPicker() {
        final android.app.Dialog[] dlg = new android.app.Dialog[1];
        LinearLayout c = U.col(this);
        c.addView(h17("Receipt design"));
        c.addView(s12("The image sent on WhatsApp. Tap one to use it."), m(0, 2, 0, 12));
        JSONObject b = sampleBooking();
        String lang = StaffLang.get(this);
        int cur = prefs.getInt("receiptStyle", 0);
        LinearLayout row = null;
        for (int i = 0; i < Receipt.STYLES.length; i++) {
            final int idx = i;
            if (i % 2 == 0) { row = U.row(this); c.addView(row, m(0, i == 0 ? 0 : 12, 0, 0)); }
            LinearLayout cell = U.col(this);
            FrameLayout f = new FrameLayout(this);
            f.setBackground(i == cur ? Px.stroke(0xFFF3F1ED, dp(16), dp(2), Px.OR) : Px.round(0xFFF3F1ED, dp(16)));
            f.setPadding(dp(8), dp(8), dp(8), dp(8));
            try {
                ImageView iv = new ImageView(this);
                iv.setImageBitmap(Receipt.draw(b, i, lang));
                iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
                f.addView(iv, new FrameLayout.LayoutParams(-1, dp(230)));
            } catch (Throwable t) { f.addView(s12("Preview not available")); }
            if (i == cur) { View tk = tick(); f.addView(tk, new FrameLayout.LayoutParams(dp(24), dp(24), Gravity.TOP | Gravity.RIGHT)); }
            cell.addView(f);
            TextView l = tx(Receipt.STYLES[i], 12, i == cur ? Px.OR_TXT : Px.INK, Px.SEMI);
            l.setGravity(Gravity.CENTER);
            cell.addView(l, m(0, 6, 0, 0));
            cell.setClickable(true);
            cell.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { prefs.edit().putInt("receiptStyle", idx).apply(); close(dlg); redraw(); toast("The next receipt will use " + Receipt.STYLES[idx]); } });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i % 2 == 0) lp.rightMargin = dp(6); else lp.leftMargin = dp(6);
            row.addView(cell, lp);
        }
        dlg[0] = sheet(c);
    }

    /** Message language: each option shows how the WhatsApp reminder will read. */
    void langPicker() {
        final android.app.Dialog[] dlg = new android.app.Dialog[1];
        LinearLayout c = U.col(this);
        c.addView(h17("Message language"));
        c.addView(s12("Receipts and WhatsApp messages to customers go in this language. You can still change it for one receipt when sending."), m(0, 2, 0, 12));
        JSONObject b = sampleBooking();
        String cur = StaffLang.get(this);
        double due = Math.max(StaffData.due(b), 1000);
        for (int i = 0; i < StaffLang.CODES.length; i++) {
            final String code = StaffLang.CODES[i];
            boolean on = code.equals(cur);
            LinearLayout box = U.col(this);
            box.setPadding(dp(14), dp(12), dp(14), dp(12));
            box.setBackground(on ? Px.stroke(Px.OR_SOFT, dp(16), dp(2), Px.OR) : Px.stroke(Color.WHITE, dp(16), dp(1), Px.LINE));
            LinearLayout hd = U.row(this);
            hd.setGravity(Gravity.CENTER_VERTICAL);
            hd.addView(tx(StaffLang.NAMES[i] + (i == 0 ? "  (default)" : ""), 15, Px.INK, Px.SEMI), w(1));
            if (on) hd.addView(tick());
            box.addView(hd);
            String sample = reminder(b, due, code).replace("*", "");
            TextView pv = tx(sample, 12, Px.INK2, Px.REG);
            pv.setMaxLines(4);
            pv.setEllipsize(TextUtils.TruncateAt.END);
            box.addView(pv, m(0, 6, 0, 0));
            box.setClickable(true);
            box.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { StaffLang.set(StaffMain.this, code); close(dlg); redraw(); } });
            c.addView(box, m(0, i == 0 ? 0 : 8, 0, 0));
        }
        dlg[0] = sheet(c);
    }

    /** Lead made today (phone's own date). */
    static boolean isNewToday(JSONObject q) {
        String c = StaffData.str(q, "createdAt");
        if (c.length() < 10) return false;
        try {
            java.text.SimpleDateFormat in = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
            in.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            java.util.Date d = c.length() >= 19 ? in.parse(c.substring(0, 19)) : null;
            String day = d != null ? new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(d) : c.substring(0, 10);
            return day.equals(StaffData.today());
        } catch (Exception e) { return c.startsWith(StaffData.today()); }
    }

    /** Small orange NEW badge that gently pulses once. */
    View newTag() {
        TextView p = tx("NEW", 10, Color.WHITE, Px.BOLD);
        p.setLetterSpacing(0.08f);
        p.setBackground(Px.orange(dp(8)));
        p.setPadding(dp(6), dp(2), dp(6), dp(2));
        if (Px.ANIM) {
            p.setScaleX(0.4f); p.setScaleY(0.4f); p.setAlpha(0f);
            p.animate().scaleX(1f).scaleY(1f).alpha(1f).setStartDelay(250).setDuration(420).setInterpolator(new android.view.animation.OvershootInterpolator(3f)).start();
        }
        return p;
    }

    @Override
    void openCallLeads() { leadsView = "Inquiries"; leadsFilter = "Calls"; openTab(2); }

    @Override
    View leadCard(final JSONObject q) {
        LinearLayout c = card();
        c.setPadding(dp(12), dp(12), dp(12), dp(12));
        LinearLayout r = U.row(this);
        r.addView(avatar(StaffData.str(q, "customerName"), 40));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        LinearLayout nm = U.row(this);
        nm.setGravity(Gravity.CENTER_VERTICAL);
        TextView nmT = tx(cap(StaffData.str(q, "customerName")), 15, Px.INK, Px.SEMI);
        nmT.setSingleLine(true);
        nmT.setEllipsize(android.text.TextUtils.TruncateAt.END);
        if (isNewToday(q)) nmT.setMaxWidth(dp(170));
        nm.addView(nmT, new LinearLayout.LayoutParams(-2, -2));
        if (isNewToday(q)) { LinearLayout.LayoutParams tl = new LinearLayout.LayoutParams(-2, -2); tl.leftMargin = dp(6); nm.addView(newTag(), tl); }
        t.addView(nm);
        String city = StaffData.str(q, "fromCity");
        long pax = Math.round(StaffData.num(q, "totalPax"));
        String dest = shortDest(StaffData.str(q, "destination"));
        StringBuilder sub = new StringBuilder();
        if (city.length() > 0) sub.append(cap(city));
        if (pax > 0) sub.append(sub.length() > 0 ? " · " : "").append(pax).append(" pax");
        if (dest.length() > 0) sub.append(sub.length() > 0 ? " · " : "").append(dest);
        if (sub.length() == 0) sub.append(q.optBoolean("autoLead") ? "New number · details pending" : "Details pending");
        t.addView(one(s12(sub.toString())));
        long calls = Math.round(StaffData.num(q, "callCount"));
        if (calls > 0) {
            LinearLayout cl = U.row(this);
            cl.setGravity(Gravity.CENTER_VERTICAL);
            cl.addView(Px.icon(this, "phone", q.optBoolean("autoLead") ? Px.OR : Px.GREEN, 12), new LinearLayout.LayoutParams(dp(12), dp(12)));
            TextView ct = tx((q.optBoolean("autoLead") ? "Auto · " : "") + calls + (calls == 1 ? " call" : " calls") + " · " + (StaffData.num(q, "talkSeconds") > 0 ? CallLeads.talk(Math.round(StaffData.num(q, "talkSeconds"))) + " talk" : "not answered") + " · " + CallLeads.when(StaffData.str(q, "lastCallAt")), 12, Px.INK2, Px.MED);
            ct.setSingleLine(true);
            ct.setEllipsize(android.text.TextUtils.TruncateAt.END);
            cl.addView(ct, m(4, 0, 0, 0));
            t.addView(cl, m(0, 2, 0, 0));
        }
        r.addView(t, w(1));
        String fu = StaffData.str(q, "followUpDate");
        long d = fu.length() >= 10 ? daysTo(fu) : 99;
        if (!openLead(q)) r.addView(pill(StaffData.str(q, "status"), Px.INK2, Px.GREY_SOFT));
        else if (d < 0) r.addView(pill(-d + "d late", Px.RED, Px.RED_SOFT));
        else if (d == 0) r.addView(pill("Today", Px.OR_TXT, Px.OR_SOFT));
        else if (d < 99) r.addView(pill(StaffData.nice(fu), Px.INK2, Px.GREY_SOFT));
        c.addView(r);
        String note = lastNote(q);
        if (note.length() > 0) {
            TextView n = tx("“" + note + "”", 12, Px.INK2, Px.REG);
            n.setMaxLines(2);
            n.setEllipsize(android.text.TextUtils.TruncateAt.END);
            n.setBackground(Px.round(0xFFF7F6F3, dp(10)));
            n.setPadding(dp(12), dp(8), dp(12), dp(8));
            c.addView(n, m(0, 8, 0, 0));
        }
        final String phone = StaffData.str(q, "customerPhone");
        TextView call = mini("Call", "phone", Px.INK, 0, true), wa = mini("WhatsApp", "chat", Px.INK, 0, true), fuB = mini("Follow-up", "pencil", Color.WHITE, Px.DARK, false);
        call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { if (phone.length() > 0) U.call(StaffMain.this, phone); } });
        wa.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { if (phone.length() > 0) U.whatsapp(StaffMain.this, "91" + StaffData.phone10(phone), ""); } });
        fuB.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(followForm(q)); } });
        c.addView(evenRow(call, wa, fuB), m(0, 8, 0, 0));
        c.setBackground(U.ripple(Px.stroke(Color.WHITE, dp(20), dp(1), Px.LINE), 0x14EF7B10));
        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(inquiry(q)); } });
        return c;
    }

    /** Office phone call numbers of a lead: in / out / missed, talk time, first and last call. */
    View callCard(JSONObject q) {
        LinearLayout c = card();
        c.setPadding(dp(16), dp(16), dp(16), dp(16));
        LinearLayout hd = U.row(this);
        hd.setGravity(Gravity.CENTER_VERTICAL);
        hd.addView(iconTile("phone", Px.GREEN, Px.GREEN_SOFT, 32, 10, 16));
        TextView ht = b15("Office phone calls");
        hd.addView(ht, m(12, 0, 0, 0));
        View sp = new View(this);
        hd.addView(sp, w(1));
        if (StaffData.str(q, "contactName").length() > 0) hd.addView(pill(StaffData.str(q, "contactName"), Px.INK2, Px.GREY_SOFT));
        c.addView(hd);
        LinearLayout g = U.row(this);
        String[][] k = {{String.valueOf(Math.round(StaffData.num(q, "callsIn"))), "In"}, {String.valueOf(Math.round(StaffData.num(q, "callsOut"))), "Out"},
                {String.valueOf(Math.round(StaffData.num(q, "callsMissed"))), "Missed"}, {CallLeads.talk(Math.round(StaffData.num(q, "talkSeconds"))), "Talk"}};
        for (int i = 0; i < k.length; i++) {
            LinearLayout b = U.col(this);
            b.setGravity(Gravity.CENTER_HORIZONTAL);
            b.setPadding(0, dp(10), 0, dp(10));
            b.setBackground(Px.round(i == 2 && !"0".equals(k[i][0]) ? Px.RED_SOFT : 0xFFF7F6F3, dp(12)));
            TextView big = tx(k[i][0], 17, i == 2 && !"0".equals(k[i][0]) ? Px.RED : Px.INK, Px.SEMI), lab = s12(k[i][1]);
            big.setGravity(Gravity.CENTER);
            lab.setGravity(Gravity.CENTER);
            b.addView(big, new LinearLayout.LayoutParams(-1, -2));
            b.addView(lab, new LinearLayout.LayoutParams(-1, -2));
            g.addView(b, wm(1, i == 0 ? 0 : 6));
        }
        c.addView(g, m(0, 12, 0, 8));
        String first = CallLeads.when(StaffData.str(q, "firstCallAt")), last = CallLeads.when(StaffData.str(q, "lastCallAt"));
        c.addView(s12("First call " + first + " · Last " + last + (StaffData.str(q, "lastCallType").length() > 0 ? " (" + StaffData.str(q, "lastCallType") + ")" : "")));
        return c;
    }

    LinearLayout.LayoutParams wm(float weight, int leftDp) {
        LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(0, -2, weight);
        l.leftMargin = dp(leftDp);
        return l;
    }

    static String lastNote(JSONObject q) {
        JSONArray h = q.optJSONArray("followUpHistory");
        if (h != null && h.length() > 0) {
            JSONObject x = h.optJSONObject(h.length() - 1);
            String t = x == null ? "" : StaffData.str(x, "note").length() > 0 ? StaffData.str(x, "note") : StaffData.str(x, "text");
            if (t.length() > 0) return t;
        }
        return StaffData.str(q, "discussionSummary");
    }

    Runnable inquiry(final JSONObject q0) {
        return new Runnable() {
            public void run() {
                final JSONObject q = fresh("tourInquiries", q0);
                LinearLayout col = page(false);
                backRow(col, StaffData.str(q, "inquiryNumber"));
                final String phone = StaffData.str(q, "customerPhone");
                LinearLayout hd = U.row(StaffMain.this);
                hd.addView(avatar(StaffData.str(q, "customerName"), 56));
                LinearLayout ht = U.col(StaffMain.this);
                ht.setPadding(dp(16), 0, 0, 0);
                ht.addView(one(tx(cap(StaffData.str(q, "customerName")), 22, Px.INK, Px.DISPLAY)));
                ht.addView(one(s12((phone.length() > 0 ? "+91 " + StaffData.phone10(phone) : "") + (StaffData.str(q, "fromCity").length() > 0 ? " · " + cap(StaffData.str(q, "fromCity")) : ""))));
                hd.addView(ht, w(1));
                col.addView(hd, m(0, 8, 0, 16));
                TextView call = mini("Call", "phone", Px.GREEN, Px.GREEN_SOFT, false), wa = mini("WhatsApp", "chat", Px.GREEN, Px.GREEN_SOFT, false);
                call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { if (phone.length() > 0) U.call(StaffMain.this, phone); } });
                wa.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { if (phone.length() > 0) U.whatsapp(StaffMain.this, "91" + StaffData.phone10(phone), ""); } });
                col.addView(evenRow(call, wa), m(0, 0, 0, 16));
                LinearLayout c = listCard();
                String[][] kv = {{"Status", StaffData.str(q, "status")}, {"Destination", shortDest(StaffData.str(q, "destination"))},
                        {"Passengers", Math.round(StaffData.num(q, "paxAdults")) + " adults · " + Math.round(StaffData.num(q, "paxChildren")) + " kids"},
                        {"Date", StaffData.str(q, "preferredDate")}, {"Travel", (StaffData.str(q, "travelMode") + " " + StaffData.str(q, "travelClass")).trim()},
                        {"Budget", StaffData.str(q, "budget")}, {"Package", StaffData.str(q, "linkedPackageTitle")}, {"Source", StaffData.str(q, "source")},
                        {"Staff", StaffData.str(q, "assignedTo")}, {"Follow-up", StaffData.str(q, "followUpDate").length() >= 10 ? StaffData.nice(StaffData.str(q, "followUpDate")) : ""}};
                int n = 0;
                for (String[] r : kv) {
                    if (r[1].trim().length() == 0) continue;
                    LinearLayout row = U.row(StaffMain.this);
                    row.setPadding(0, dp(12), 0, dp(12));
                    row.addView(tx(r[0], 15, Px.INK2, Px.REG), w(1));
                    TextView v = tx(r[1], 15, Px.INK, Px.MED);
                    v.setGravity(Gravity.END);
                    row.addView(v, w(1.5f));
                    if (n++ > 0) c.addView(line());
                    c.addView(row);
                }
                col.addView(c, m(0, 0, 0, 16));
                if (StaffData.num(q, "callCount") > 0) col.addView(callCard(q), m(0, 0, 0, 16));
                col.addView(h17("What was discussed"), m(0, 0, 0, 8));
                JSONArray h = q.optJSONArray("followUpHistory");
                String sum = StaffData.str(q, "discussionSummary");
                int items = 0;
                if (sum.length() > 0 && (h == null || h.length() == 0)) { col.addView(timeline(sum, StaffData.nice(StaffData.day(StaffData.str(q, "createdAt"))), Px.GREEN)); items++; }
                for (int i = h == null ? -1 : h.length() - 1; i >= 0; i--) {
                    JSONObject x = h.optJSONObject(i);
                    if (x == null) continue;
                    String txt = StaffData.str(x, "note").length() > 0 ? StaffData.str(x, "note") : StaffData.str(x, "text");
                    String when = StaffData.day(StaffData.str(x, "date").length() > 0 ? StaffData.str(x, "date") : StaffData.str(x, "createdAt"));
                    col.addView(timeline(txt, StaffData.nice(when) + (StaffData.str(x, "loggedBy").length() > 0 ? " · " + StaffData.str(x, "loggedBy") : ""), Px.OR));
                    items++;
                }
                if (items == 0) empty(col, "No notes yet");
                TextView fu = button("Add follow-up note", "pencil", 1);
                fu.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(followForm(q)); } });
                bottomButton(fu);
            }
        };
    }

    View timeline(String title, String sub, int dot) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.TOP);
        View d = new View(this);
        d.setBackground(Px.stroke(dot, dp(6), dp(2), Color.WHITE));
        LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(dp(12), dp(12));
        dl.topMargin = dp(4);
        r.addView(d, dl);
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, 0, dp(16));
        t.addView(tx(title, 15, Px.INK, Px.MED));
        t.addView(s12(sub));
        r.addView(t, w(1));
        return r;
    }

    Runnable followForm(final JSONObject q) {
        return new Runnable() {
            String date = plusDays(2), status;
            public void run() {
                final LinearLayout col = page(false);
                backRow(col, cap(StaffData.str(q, "customerName")));
                col.addView(h28("Follow-up"), m(0, 0, 0, 16));
                col.addView(sec("What was discussed"), m(0, 0, 0, 8));
                final EditText note = new EditText(StaffMain.this);
                note.setHint("What did the customer say");
                note.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
                note.setMinLines(3);
                note.setGravity(Gravity.TOP);
                note.setTypeface(Px.REG);
                note.setTextSize(15);
                note.setTextColor(Px.INK);
                note.setHintTextColor(Px.INK3);
                note.setBackground(Px.stroke(Color.WHITE, dp(14), dp(1), Px.LINE2));
                note.setPadding(dp(16), dp(14), dp(16), dp(14));
                col.addView(note, m(0, 0, 0, 16));
                col.addView(sec("Next follow-up"), m(0, 0, 0, 8));
                final String[] dd = {date};
                final LinearLayout dates = U.col(StaffMain.this);
                col.addView(dates);
                final Runnable[] drawD = new Runnable[1];
                drawD[0] = new Runnable() {
                    public void run() {
                        dates.removeAllViews();
                        String a = plusDays(1), b = plusDays(3), c = plusDays(7);
                        String cur = dd[0].equals(a) ? "1" : dd[0].equals(b) ? "3" : dd[0].equals(c) ? "7" : "x";
                        dates.addView(chips(new String[]{"1|Tomorrow", "3|3 days", "7|1 week", "x|" + (cur.equals("x") ? StaffData.nice(dd[0]) : "Pick a date")}, cur, new Pick() {
                            public void pick(String v) {
                                if (v.equals("x")) {
                                    java.util.Calendar cl = java.util.Calendar.getInstance();
                                    new android.app.DatePickerDialog(getActivity(), new android.app.DatePickerDialog.OnDateSetListener() {
                                        public void onDateSet(android.widget.DatePicker p, int y, int mo, int da) {
                                            dd[0] = String.format(Locale.US, "%04d-%02d-%02d", y, mo + 1, da);
                                            drawD[0].run();
                                        }
                                    }, cl.get(java.util.Calendar.YEAR), cl.get(java.util.Calendar.MONTH), cl.get(java.util.Calendar.DAY_OF_MONTH)).show();
                                } else { dd[0] = plusDays(Integer.parseInt(v)); drawD[0].run(); }
                            }
                        }), m(0, 0, 0, 16));
                    }
                };
                drawD[0].run();
                col.addView(sec("Status"), m(0, 0, 0, 8));
                String cur = StaffData.str(q, "status");
                final String[] st = {"New".equals(cur) || cur.length() == 0 ? "Follow-up" : cur};
                final LinearLayout sBox = U.col(StaffMain.this);
                col.addView(sBox);
                final Runnable[] drawS = new Runnable[1];
                drawS[0] = new Runnable() { public void run() {
                    sBox.removeAllViews();
                    sBox.addView(chips(StaffWrite.INQUIRY_STATUS, st[0], new Pick() { public void pick(String v) { st[0] = v; drawS[0].run(); } }));
                } };
                drawS[0].run();
                TextView go = button("Save follow-up", "check", 0);
                go.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        final String n = note.getText().toString();
                        save("Saving...", new String[]{"tourInquiries"}, new Work() {
                            public void run() throws Exception { StaffWrite.addFollowUp(StaffData.str(q, "_id"), n, dd[0], st[0], who()); }
                        }, new Runnable() { public void run() { backFresh(); } });
                    }
                });
                bottomButton(go);
            }
        };
    }

    // ---------------- missed calls ----------------

    @Override
    Runnable missedCalls() { return new Runnable() { public void run() { missedBody(false); } }; }

    void missedBody(boolean asTab) {
        LinearLayout col = page(true);
        if (asTab) {
            titleRow(col, "Leads");
            col.addView(segment(new String[]{"Inquiries", "Missed calls"}, leadsView, new Pick() { public void pick(String v) { leadsView = v; redraw(); } }), m(0, 0, 0, 12));
        } else {
            backRow(col, null);
            col.addView(h28("Missed calls"), m(0, 0, 0, 12));
        }
        int pend = 0, done = 0;
        for (JSONObject c : StaffData.get("missed_calls")) if ("PENDING".equalsIgnoreCase(StaffData.str(c, "status"))) pend++; else done++;
        LinearLayout k1 = stat("Pending callback", String.valueOf(pend), Px.RED);
        k1.setBackground(Px.round(Px.RED_SOFT, dp(16)));
        k1.setElevation(0);
        col.addView(evenRow(k1, stat("Done", String.valueOf(done), Px.INK)), m(0, 0, 0, 12));
        col.addView(chips(new String[]{"Pending", "CALLED BACK|Called back", "CONVERTED|Converted", "All"}, callFilter, new Pick() {
            public void pick(String v) { callFilter = v; redraw(); }
        }), m(0, 0, 0, 4));
        List<JSONObject> calls = new ArrayList<JSONObject>();
        for (JSONObject c : StaffData.get("missed_calls")) {
            String st = StaffData.str(c, "status");
            if ("Pending".equals(callFilter) && !"PENDING".equalsIgnoreCase(st)) continue;
            if (!"Pending".equals(callFilter) && !"All".equals(callFilter) && !callFilter.equalsIgnoreCase(st)) continue;
            calls.add(c);
        }
        Collections.sort(calls, new Comparator<JSONObject>() {
            public int compare(JSONObject a, JSONObject b) { return Double.compare(StaffData.num(b, "callTimestamp"), StaffData.num(a, "callTimestamp")); }
        });
        String last = "";
        java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US);
        String today = StaffData.today(), yday = plusDays(-1);
        for (int i = 0; i < calls.size() && i < 150; i++) {
            JSONObject c = calls.get(i);
            long ts = (long) StaffData.num(c, "callTimestamp");
            String d = ts > 0 ? f.format(new java.util.Date(ts)) : "";
            String grp = d.equals(today) ? "Today" : d.equals(yday) ? "Yesterday" : d.length() > 0 ? StaffData.nice(d) : "Earlier";
            if (!grp.equals(last)) { col.addView(sec(grp), m(0, 16, 0, 4)); last = grp; }
            col.addView(callRow(c));
        }
        if (calls.isEmpty()) empty(col, "No calls");
        TextView hint = s12("Tap a row to change status (Called back / Converted)");
        hint.setGravity(Gravity.CENTER);
        col.addView(hint, m(0, 12, 0, 0));
    }

    View callRow(final JSONObject c) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(10), 0, dp(10));
        boolean pend = "PENDING".equalsIgnoreCase(StaffData.str(c, "status"));
        r.addView(iconTile("missed", pend ? Px.RED : Px.INK2, pend ? Px.RED_SOFT : Px.GREY_SOFT, 40, 20, 18));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        String name = StaffData.str(c, "callerName");
        final String phone = StaffData.str(c, "phoneNumber");
        String p10 = StaffData.phone10(phone);
        String shown = name.length() > 0 && !name.toLowerCase(Locale.US).contains("unknown") ? name : (p10.length() == 10 ? "+91 " + p10.substring(0, 5) + " " + p10.substring(5) : phone);
        t.addView(one(b15(shown)));
        long cnt = Math.round(StaffData.num(c, "callCount"));
        t.addView(one(s12(StaffData.str(c, "callTime") + " · " + StaffData.str(c, "employeeName") + "'s phone" + (cnt > 1 ? " · " + cnt + " calls" : "") + (pend ? "" : " · " + cap(StaffData.str(c, "status").toLowerCase(Locale.US))))));
        r.addView(t, w(1));
        FrameLayout call = iconTile("phone", Px.GREEN, Px.GREEN_SOFT, 40, 20, 18);
        call.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.call(StaffMain.this, phone); } });
        r.addView(call);
        FrameLayout wa = iconTile("chat", Px.INK, Color.WHITE, 40, 20, 18);
        wa.setBackground(Px.stroke(Color.WHITE, dp(20), dp(1), Px.LINE));
        ((LinearLayout.LayoutParams) wa.getLayoutParams()).leftMargin = dp(8);
        wa.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { U.whatsapp(StaffMain.this, "91" + StaffData.phone10(phone), ""); } });
        r.addView(wa);
        r.setBackground(U.ripple(new GradientDrawable(), 0x14EF7B10));
        r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { callStatus(c); } });
        return r;
    }

    void callStatus(final JSONObject c) {
        final String[] opts = StaffWrite.CALL_STATUS;
        new android.app.AlertDialog.Builder(getActivity())
                .setTitle("Status: " + StaffData.str(c, "phoneNumber"))
                .setItems(new String[]{"Pending", "Called back", "Converted to lead", "Not interested"}, new android.content.DialogInterface.OnClickListener() {
                    public void onClick(android.content.DialogInterface d, final int which) {
                        save("Saving status...", new String[]{"missed_calls"}, new Work() {
                            public void run() throws Exception { StaffWrite.missedCallStatus(StaffData.str(c, "_id"), opts[which], who()); }
                        }, null);
                    }
                }).setNegativeButton("Cancel", null).show();
    }

    // ---------------- money ----------------

    static final int[][] WALLET_GRAD = {{0xFF2B2A26, 0xFF16140F}, {0xFFFF9A3D, 0xFFD9620A}, {0xFF1F6B45, 0xFF0B4F2D}, {0xFF2E4A7A, 0xFF1A2F55}};

    @Override
    Runnable money() {
        return new Runnable() {
            public void run() {
                LinearLayout col = page(true);
                LinearLayout tr = titleRow(col, "Money");
                tr.addView(roundBtn(showMoney() ? "eye" : "eyeoff", false, new View.OnClickListener() { public void onClick(View v) { toggleMoney(); } }));
                tr.addView(roundBtn("chart", false, new View.OnClickListener() { public void onClick(View v) { go(reports()); } }));
                List<JSONObject> ws = new ArrayList<JSONObject>();
                for (JSONObject w : StaffData.get("wallets")) {
                    String sc = StaffData.str(w, "scope");
                    if ("all".equals(moneyScope) || moneyScope.equals(sc) || "all".equals(sc)) ws.add(w);
                }
                Collections.sort(ws, new Comparator<JSONObject>() {
                    public int compare(JSONObject a, JSONObject b) { return Double.compare(StaffData.num(b, "currentBalance"), StaffData.num(a, "currentBalance")); }
                });
                double sum = 0;
                final List<String> names = new ArrayList<String>();
                for (JSONObject w : ws) { sum += StaffData.num(w, "currentBalance"); names.add(StaffData.str(w, "name")); }
                col.addView(s12("Total balance · " + ws.size() + " wallets"));
                TextView big = num(amt(sum), 38, Px.INK);
                col.addView(big);
                String mon = StaffData.month();
                double in = 0, out = 0;
                List<StaffData.Entry> es = new ArrayList<StaffData.Entry>();
                for (StaffData.Entry e : StaffData.entries()) {
                    if (!inScope(e, names)) continue;
                    es.add(e);
                    if (e.date.startsWith(mon)) { if (e.amount > 0) in += e.amount; else out -= e.amount; }
                }
                LinearLayout pr = U.row(StaffMain.this);
                pr.addView(pill("↗ In " + lakh(in), Px.GREEN, Px.GREEN_SOFT));
                TextView po = pill("↘ Out " + lakh(out), Px.RED, Px.RED_SOFT);
                LinearLayout.LayoutParams pl = new LinearLayout.LayoutParams(-2, -2);
                pl.leftMargin = dp(8);
                pr.addView(po, pl);
                pr.addView(tx("  " + StaffData.monthName(mon), 12, Px.INK3, Px.REG));
                col.addView(pr, m(0, 4, 0, 12));
                col.addView(chips(new String[]{"tourism|Tourism", "dryfruit|Dry fruit", "all|All"}, moneyScope, new Pick() { public void pick(String v) { moneyScope = v; redraw(); } }), m(0, 0, 0, 12));

                // stacked wallet cards: front = biggest balance
                int shown = Math.min(3, ws.size());
                if (shown > 0) {
                    FrameLayout stackF = new FrameLayout(StaffMain.this);
                    for (int i = shown - 1; i >= 0; i--) {
                        final JSONObject w = ws.get(i);
                        LinearLayout wc = U.col(StaffMain.this);
                        int[] g = WALLET_GRAD[i % WALLET_GRAD.length];
                        wc.setBackground(Px.grad(g[0], g[1], dp(22)));
                        Px.lift(wc, 8 - i * 2);
                        wc.setPadding(dp(18), dp(14), dp(18), dp(16));
                        LinearLayout h = U.row(StaffMain.this);
                        h.addView(one(tx(StaffData.str(w, "name"), 15, Color.WHITE, Px.SEMI)), w(1));
                        h.addView(Px.icon(StaffMain.this, "wallet", i == 0 ? Px.OR_L : 0xCCFFFFFF, 20));
                        wc.addView(h);
                        if (i == 0) {
                            wc.addView(new View(StaffMain.this), new LinearLayout.LayoutParams(-1, 0, 1));
                            wc.addView(tx("Balance", 12, 0xB3FFFFFF, Px.REG));
                            wc.addView(num(amt(StaffData.num(w, "currentBalance")), 28, Color.WHITE));
                        }
                        wc.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(walletPage(StaffData.str(w, "name"))); } });
                        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-1, dp(152));
                        lp.topMargin = dp((shown - 1 - i) * 0) + dp((2 - Math.min(2, i)) * 0);
                        lp.topMargin = dp(28 * (shown - 1) - 28 * i);
                        int inset = dp(10 * i);
                        lp.leftMargin = inset;
                        lp.rightMargin = inset;
                        lp.topMargin = dp(28) * (shown - 1 - i);
                        stackF.addView(wc, lp);
                    }
                    // the stack draws back-to-front: put the front card last so it is on top
                    col.addView(stackF, new LinearLayout.LayoutParams(-1, dp(152 + 28 * (shown - 1))));
                    if (ws.size() > 3) {
                        LinearLayout more = U.row(StaffMain.this);
                        more.setPadding(0, dp(12), 0, 0);
                        for (int i = 3; i < ws.size(); i++) {
                            final JSONObject w = ws.get(i);
                            TextView c = tx(StaffData.str(w, "name") + "  " + lakh(StaffData.num(w, "currentBalance")), 12, Px.INK, Px.MED);
                            c.setPadding(dp(12), dp(8), dp(12), dp(8));
                            c.setBackground(Px.stroke(Color.WHITE, dp(14), dp(1), Px.LINE2));
                            c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { go(walletPage(StaffData.str(w, "name"))); } });
                            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
                            lp.rightMargin = dp(8);
                            more.addView(c, lp);
                        }
                        android.widget.HorizontalScrollView hs = new android.widget.HorizontalScrollView(StaffMain.this);
                        hs.setHorizontalScrollBarEnabled(false);
                        hs.addView(more);
                        col.addView(hs);
                    }
                }
                LinearLayout sh = U.row(StaffMain.this);
                sh.setPadding(0, dp(20), 0, dp(4));
                sh.addView(h17("Ledger"), w(1));
                col.addView(sh);
                for (int i = 0; i < es.size() && i < 50; i++) {
                    if (i > 0) col.addView(line());
                    col.addView(entryRow(es.get(i)));
                }
                if (es.isEmpty()) empty(col, "No entries");
            }
        };
    }

    boolean inScope(StaffData.Entry e, List<String> walletNames) {
        if ("all".equals(moneyScope)) return true;
        if (walletNames.contains(e.wallet)) return true;
        boolean tourKind = e.kind.startsWith("tour");
        return "tourism".equals(moneyScope) ? tourKind : !tourKind;
    }

    Runnable walletPage(final String name) {
        return new Runnable() {
            public void run() {
                LinearLayout col = page(false);
                backRow(col, null);
                JSONObject w = null;
                for (JSONObject x : StaffData.get("wallets")) if (name.equals(StaffData.str(x, "name"))) w = x;
                LinearLayout wc = U.col(StaffMain.this);
                wc.setBackground(Px.grad(0xFF2B2A26, 0xFF16140F, dp(24)));
                Px.lift(wc, 8);
                wc.setPadding(dp(20), dp(18), dp(20), dp(20));
                LinearLayout h = U.row(StaffMain.this);
                h.addView(tx(name, 17, Color.WHITE, Px.SEMI), w(1));
                h.addView(Px.icon(StaffMain.this, "wallet", Px.OR_L, 22));
                wc.addView(h);
                wc.addView(tx("Balance", 12, 0xB3FFFFFF, Px.REG), m(0, 24, 0, 0));
                wc.addView(num(w != null ? amt(StaffData.num(w, "currentBalance")) : "-", 32, Color.WHITE));
                if (w != null) wc.addView(tx("Opening " + amt(StaffData.num(w, "openingBalance")), 12, 0xB3FFFFFF, Px.REG));
                col.addView(wc, m(0, 0, 0, 16));
                List<StaffData.Entry> es = new ArrayList<StaffData.Entry>();
                double in = 0, out = 0;
                for (StaffData.Entry e : StaffData.entries()) if (name.equals(e.wallet)) { es.add(e); if (e.amount > 0) in += e.amount; else out -= e.amount; }
                col.addView(evenRow(stat("Total in", lakh(in), Px.GREEN), stat("Total out", lakh(out), Px.RED)), m(0, 0, 0, 12));
                col.addView(h17(es.size() + " entries"), m(0, 8, 0, 4));
                for (int i = 0; i < es.size() && i < 200; i++) {
                    if (i > 0) col.addView(line());
                    col.addView(entryRow(es.get(i)));
                }
                if (es.isEmpty()) empty(col, "No entries in this wallet");
            }
        };
    }

    // ---------------- reports & P&L ----------------

    @Override
    Runnable reports() {
        return new Runnable() {
            public void run() {
                LinearLayout col = page(false);
                backRow(col, null);
                col.addView(h28("Reports & P&L"), m(0, 0, 0, 12));
                String mon = StaffData.month(), prevMon = plusMonths(-1);
                col.addView(chips(new String[]{"All|All time", mon + "|" + StaffData.monthName(mon), prevMon + "|" + StaffData.monthName(prevMon)}, plRange, new Pick() {
                    public void pick(String v) { plRange = v; redraw(); }
                }), m(0, 0, 0, 12));
                // by tour date (month = departure month)
                double rec = 0, exp = 0, due = 0, value = 0;
                List<JSONObject> bs = new ArrayList<JSONObject>(StaffData.get("tourBatches"));
                StaffData.sortBy(bs, "departureDate", false);
                List<double[]> rows = new ArrayList<double[]>();
                List<String> labels = new ArrayList<String>();
                for (JSONObject b : bs) {
                    String dep = StaffData.str(b, "departureDate");
                    if (!"All".equals(plRange) && !dep.startsWith(plRange)) continue;
                    String id = StaffData.str(b, "_id");
                    double[] s = batchSums(id);
                    double e = 0;
                    for (JSONObject x : StaffData.get("tourExpenses")) if (id.equals(StaffData.str(x, "tourBatchId"))) e += StaffData.num(x, "amount");
                    rec += s[2]; due += s[3]; value += s[1]; exp += e;
                    rows.add(new double[]{s[2], e, s[1]});
                    String[] dm = StaffData.dayMonth(dep);
                    labels.add(dm[0] + " " + dm[1]);
                }
                double profit = rec - exp;
                LinearLayout dc = card();
                LinearLayout dr = U.row(StaffMain.this);
                FrameLayout donut = new FrameLayout(StaffMain.this);
                donut.addView(new Px.Donut(StaffMain.this, new double[]{Math.max(0, profit), exp, due}, new int[]{Px.GREEN, Px.OR, Px.LINE2}), fill());
                LinearLayout dl = U.col(StaffMain.this);
                dl.setGravity(Gravity.CENTER);
                dl.addView(s12("Real profit"), new LinearLayout.LayoutParams(-2, -2));
                dl.addView(num(lakh(profit), 16, profit >= 0 ? Px.GREEN : Px.RED), new LinearLayout.LayoutParams(-2, -2));
                donut.addView(dl, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
                dr.addView(donut, new LinearLayout.LayoutParams(dp(140), dp(140)));
                LinearLayout leg = U.col(StaffMain.this);
                leg.setPadding(dp(16), 0, 0, 0);
                Object[][] lg = {{Px.GREEN, "Profit (in hand)", lakh(profit)}, {Px.OR, "Expenses", lakh(exp)}, {Px.LINE2, "Still to come", lakh(due)}};
                for (Object[] l : lg) {
                    LinearLayout r = U.row(StaffMain.this);
                    View d = new View(StaffMain.this);
                    d.setBackground(Px.round((Integer) l[0], dp(4)));
                    r.addView(d, new LinearLayout.LayoutParams(dp(8), dp(8)));
                    TextView t = s12("  " + l[1]);
                    r.addView(t);
                    leg.addView(r, m(0, 4, 0, 0));
                    TextView v = tx((String) l[2], 15, Px.INK, Px.SEMI);
                    v.setPadding(dp(16), 0, 0, dp(4));
                    leg.addView(v);
                }
                dr.addView(leg, w(1));
                dc.addView(dr);
                col.addView(dc, m(0, 0, 0, 8));
                col.addView(evenRow(stat("Bookings value", lakh(value), Px.INK), stat("Received", lakh(rec), Px.GREEN)), m(0, 0, 0, 16));
                TextView note = s12("Profit = money received − expenses. Money still to come is not counted.");
                col.addView(note, m(0, 0, 0, 16));
                col.addView(sec("Tour date wise"), m(0, 0, 0, 8));
                LinearLayout bc = card();
                double mx = 1;
                for (double[] r : rows) mx = Math.max(mx, r[0]);
                LinearLayout bars = U.row(StaffMain.this);
                bars.setGravity(Gravity.BOTTOM);
                for (int i = 0; i < rows.size(); i++) {
                    double[] r = rows.get(i);
                    LinearLayout b = U.col(StaffMain.this);
                    b.setGravity(Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM);
                    TextView pv = tx(showMoney() ? lakh(r[0] - r[1]).replace("₹", "") : "••", 10, r[0] - r[1] >= 0 ? Px.GREEN : Px.RED, Px.SEMI);
                    pv.setSingleLine(true);
                    b.addView(pv);
                    LinearLayout bar = U.col(StaffMain.this);
                    bar.setBackground(Px.round(Px.GREEN, dp(8)));
                    Px.clip(bar, dp(8));
                    int h = Math.max(dp(8), (int) (dp(120) * r[0] / mx));
                    View ex = new View(StaffMain.this);
                    ex.setBackgroundColor(Px.OR);
                    int eh = r[0] > 0 ? (int) Math.min(h, h * r[1] / r[0]) : 0;
                    bar.addView(new View(StaffMain.this), new LinearLayout.LayoutParams(-1, h - eh));
                    bar.addView(ex, new LinearLayout.LayoutParams(-1, eh));
                    LinearLayout.LayoutParams bl = new LinearLayout.LayoutParams(-1, h);
                    bl.setMargins(dp(3), dp(4), dp(3), dp(4));
                    b.addView(bar, bl);
                    TextView lb = tx(labels.get(i), 10, Px.INK2, Px.REG);
                    lb.setSingleLine(true);
                    b.addView(lb);
                    bars.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
                }
                if (rows.isEmpty()) empty(bc, "No tour dates in this range");
                bc.addView(bars);
                col.addView(bc, m(0, 0, 0, 8));
                for (int i = 0; i < rows.size(); i++) {
                    double[] r = rows.get(i);
                    LinearLayout row = U.row(StaffMain.this);
                    row.setPadding(0, dp(12), 0, dp(12));
                    LinearLayout t = U.col(StaffMain.this);
                    t.addView(b15(labels.get(i)));
                    t.addView(s12("Received " + lakh(r[0]) + " · Spent " + lakh(r[1]) + " · Value " + lakh(r[2])));
                    row.addView(t, w(1));
                    row.addView(tx(lakh(r[0] - r[1]), 15, r[0] - r[1] >= 0 ? Px.GREEN : Px.RED, Px.SEMI));
                    if (i > 0) col.addView(line());
                    col.addView(row);
                }
            }
        };
    }

    static String plusMonths(int n) {
        java.util.Calendar c = java.util.Calendar.getInstance();
        c.add(java.util.Calendar.MONTH, n);
        return new java.text.SimpleDateFormat("yyyy-MM", Locale.US).format(c.getTime());
    }

    // ---------------- commission ----------------

    static String bookedBy(JSONObject b) {
        String by = StaffData.str(b, "bookedBy").trim();
        if (by.length() > 0) return by;
        String w = StaffData.str(b, "walletName").toLowerCase(Locale.US), n = StaffData.str(b, "specialNotes").toLowerCase(Locale.US);
        return w.contains("mustak") || n.contains("mustak") ? "Mustak" : "Rizwan";
    }

    static int billable(JSONObject b) {
        JSONArray m = b.optJSONArray("members");
        if (m == null || m.length() == 0) return Math.max(1, (int) Math.round(StaffData.num(b, "adultsCount") + StaffData.num(b, "kidsCount")));
        int c = 0;
        for (int i = 0; i < m.length(); i++) {
            JSONObject p = m.optJSONObject(i);
            String a = p == null ? "" : StaffData.str(p, "age").trim();
            if (a.length() == 0) { c++; continue; }
            try { if (Double.parseDouble(a) >= 5) c++; } catch (Exception e) { c++; }
        }
        return c;
    }

    boolean isPayout(JSONObject e, String person) {
        String desc = StaffData.str(e, "description").toLowerCase(Locale.US), to = StaffData.str(e, "paidToPerson").toLowerCase(Locale.US);
        boolean comm = "Mustak Commission".equals(StaffData.str(e, "category")) || desc.contains("commission") || to.length() > 0;
        if (!comm) return false;
        if ("Mustak".equals(person)) return "Mustak Commission".equals(StaffData.str(e, "category")) || to.contains("mustak") || desc.contains("mustak") || !to.contains("rizwan");
        if ("Rizwan".equals(person)) return to.contains("rizwan") || desc.contains("rizwan");
        return true;
    }

    @Override
    Runnable commission() {
        return new Runnable() {
            public void run() {
                LinearLayout col = page(false);
                LinearLayout top = backRow(col, null);
                top.removeViewAt(1);
                View seg = segment(new String[]{"Mustak", "Rizwan", "All"}, commPerson, new Pick() { public void pick(String v) { commPerson = v; redraw(); } });
                LinearLayout.LayoutParams sl = new LinearLayout.LayoutParams(0, -2, 1);
                sl.setMargins(dp(24), 0, dp(24), 0);
                top.addView(seg, 1, sl);
                top.addView(new View(StaffMain.this), new LinearLayout.LayoutParams(dp(40), 1));
                int rate = 200;
                List<JSONObject> mine = new ArrayList<JSONObject>();
                for (JSONObject b : StaffData.get("tourBookings")) {
                    if (StaffData.cancelled(b)) continue;
                    String by = bookedBy(b).toLowerCase(Locale.US);
                    if ("Mustak".equals(commPerson) && !by.contains("mustak")) continue;
                    if ("Rizwan".equals(commPerson) && !by.contains("rizwan")) continue;
                    mine.add(b);
                }
                List<JSONObject> pays = new ArrayList<JSONObject>();
                for (JSONObject e : StaffData.get("tourExpenses")) if (isPayout(e, commPerson)) pays.add(e);
                List<JSONObject> bs = new ArrayList<JSONObject>(StaffData.get("tourBatches"));
                StaffData.sortBy(bs, "departureDate", true);
                double te = 0, tp = 0;
                List<Object[]> rows = new ArrayList<Object[]>();
                for (JSONObject b : bs) {
                    String id = StaffData.str(b, "_id");
                    int px = 0, n = 0;
                    for (JSONObject x : mine) if (id.equals(StaffData.str(x, "tourBatchId"))) { px += billable(x); n++; }
                    double paid = 0;
                    for (JSONObject e : pays) if (id.equals(StaffData.str(e, "tourBatchId"))) paid += StaffData.num(e, "amount");
                    if (n == 0 && paid == 0) continue;
                    rows.add(new Object[]{cap(StaffData.str(b, "title")), n, px, px * (double) rate, paid});
                    te += px * rate; tp += paid;
                }
                int ppx = 0, pn = 0;
                for (JSONObject x : mine) {
                    String bid = StaffData.str(x, "tourBatchId");
                    if (StaffData.batch(bid) == null || "Private Tour".equals(StaffData.str(x, "tourType")) || "Custom Package".equals(StaffData.str(x, "tourType"))) { ppx += billable(x); pn++; }
                }
                double ppaid = 0;
                for (JSONObject e : pays) {
                    String bid = StaffData.str(e, "tourBatchId");
                    if ("ALL_PRIVATE".equals(bid) || bid.startsWith("PRIVATE_") || StaffData.str(e, "tourTitle").toLowerCase(Locale.US).contains("private")) ppaid += StaffData.num(e, "amount");
                }
                if (pn > 0 || ppaid > 0) { rows.add(new Object[]{"Private tours", pn, ppx, ppx * (double) rate, ppaid}); te += ppx * rate; tp += ppaid; }

                LinearLayout hc = U.row(StaffMain.this);
                hc.setBackground(Px.grad(0xFF24211B, Px.DARK, dp(24)));
                Px.lift(hc, 8);
                hc.setPadding(dp(20), dp(20), dp(20), dp(20));
                hc.addView(ring(te > 0 ? tp / te : 0, 96, Px.OR_L, Px.DARK3, 8, te > 0 ? Math.round(tp * 100 / te) + "%" : "0%", Color.WHITE, 17));
                LinearLayout ht = U.col(StaffMain.this);
                ht.setPadding(dp(16), 0, 0, 0);
                ht.addView(tx(("All".equals(commPerson) ? "Due to all" : "Due to " + commPerson), 12, 0xFF8D8A83, Px.REG));
                ht.addView(num(amt(Math.max(0, te - tp)), 30, 0xFFFFC58A));
                ht.addView(tx("Earned " + amt(te) + " · Paid " + amt(tp), 12, 0xFFA8A49C, Px.REG), m(0, 4, 0, 0));
                ht.addView(tx("₹" + rate + " / passenger (5+ yrs)", 12, 0xFF6F6B63, Px.REG));
                hc.addView(ht, w(1));
                col.addView(hc, m(0, 8, 0, 16));
                col.addView(sec("Tour date wise"), m(0, 0, 0, 4));
                for (int i = 0; i < rows.size(); i++) {
                    Object[] r = rows.get(i);
                    double e = (Double) r[3], p = (Double) r[4], d = e - p;
                    LinearLayout row = U.row(StaffMain.this);
                    row.setPadding(0, dp(12), 0, dp(12));
                    row.addView(ring(e > 0 ? p / e : 1, 36, d <= 0 ? Px.GREEN : Px.OR, Px.TRACK, 4, null, 0, 0));
                    LinearLayout t = U.col(StaffMain.this);
                    t.setPadding(dp(12), 0, dp(8), 0);
                    t.addView(one(b15((String) r[0])));
                    t.addView(one(s12(r[1] + " bookings · " + r[2] + " pax · earned " + amt(e))));
                    row.addView(t, w(1));
                    if (d <= 0) row.addView(pill("✓ Paid", Px.GREEN, Px.GREEN_SOFT));
                    else {
                        LinearLayout a = U.col(StaffMain.this);
                        a.setGravity(Gravity.END);
                        a.addView(tx(amt(d), 15, Px.OR_TXT, Px.SEMI));
                        a.addView(tx("due", 12, Px.INK3, Px.REG));
                        row.addView(a);
                    }
                    if (i > 0) col.addView(line());
                    col.addView(row);
                }
                if (rows.isEmpty()) empty(col, "No bookings");
                TextView n = s12("Payouts are entered in the Sanzari Accounts app. Nothing is deleted from here.");
                n.setGravity(Gravity.CENTER);
                col.addView(n, m(0, 16, 0, 0));
            }
        };
    }

    // ---------------- calculator ----------------

    String calcMode = "AC";
    int cAd = 2, cKid = 0, cInf = 0;
    boolean cCouple;
    double cDisc;

    @Override
    Runnable calculator() {
        return new Runnable() {
            public void run() {
                LinearLayout col = page(false);
                backRow(col, "Tour calculator");
                List<JSONObject> up = upcomingBatches();
                JSONObject ref = !up.isEmpty() ? up.get(0) : null;
                final double ac = rate(ref, "priceAcTrain", 16000), non = rate(ref, "priceNonAcTrain", 14000), fl = rate(ref, "priceFlight", 22000);
                double base = "AC".equals(calcMode) ? ac : "NON".equals(calcMode) ? non : fl;
                col.addView(sec("Travel"), m(0, 8, 0, 8));
                col.addView(segment(new String[]{"AC Train", "Non-AC", "Flight"}, "AC".equals(calcMode) ? "AC Train" : "NON".equals(calcMode) ? "Non-AC" : "Flight", new Pick() {
                    public void pick(String v) { calcMode = v.startsWith("AC") ? "AC" : v.startsWith("Non") ? "NON" : "FL"; redraw(); }
                }));
                col.addView(sec("Passengers"), m(0, 20, 0, 4));
                col.addView(counter("Adults", "12+ yrs · " + StaffData.money(base), cAd, new Pick() { public void pick(String v) { cAd = Math.max(1, cAd + Integer.parseInt(v)); redraw(); } }));
                col.addView(line());
                col.addView(counter("Kids", "5–11 yrs · 82%", cKid, new Pick() { public void pick(String v) { cKid = Math.max(0, cKid + Integer.parseInt(v)); redraw(); } }));
                col.addView(line());
                col.addView(counter("Infants", "0–4 yrs · free", cInf, new Pick() { public void pick(String v) { cInf = Math.max(0, cInf + Integer.parseInt(v)); redraw(); } }));
                col.addView(line());
                LinearLayout cr = U.row(StaffMain.this);
                cr.setPadding(0, dp(12), 0, dp(12));
                LinearLayout ct = U.col(StaffMain.this);
                ct.addView(b15("Couple room"));
                ct.addView(s12("+₹4,000 per couple"));
                cr.addView(ct, w(1));
                FrameLayout sw = new FrameLayout(StaffMain.this);
                sw.setBackground(Px.round(cCouple ? Px.DARK : Px.LINE2, dp(14)));
                View knob = new View(StaffMain.this);
                knob.setBackground(Px.round(Color.WHITE, dp(11)));
                FrameLayout.LayoutParams kl = new FrameLayout.LayoutParams(dp(22), dp(22), (cCouple ? Gravity.END : Gravity.START) | Gravity.CENTER_VERTICAL);
                kl.setMargins(dp(3), 0, dp(3), 0);
                sw.addView(knob, kl);
                sw.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { cCouple = !cCouple; redraw(); } });
                cr.addView(sw, new LinearLayout.LayoutParams(dp(48), dp(28)));
                col.addView(cr);
                col.addView(line());
                LinearLayout dr = U.row(StaffMain.this);
                dr.setPadding(0, dp(12), 0, dp(12));
                dr.addView(b15("Discount"), w(1));
                TextView dv = tx(cDisc > 0 ? "−" + StaffData.money(cDisc) : "Add", 15, cDisc > 0 ? Px.GREEN : Px.OR_TXT, Px.SEMI);
                dv.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) { ask("Discount (₹)", "e.g. 2000", cDisc > 0 ? String.valueOf(Math.round(cDisc)) : "", InputType.TYPE_CLASS_NUMBER, new Pick() { public void pick(String v) { cDisc = parse(v); redraw(); } }); }
                });
                dr.addView(dv);
                col.addView(dr);
                int couples = cCouple ? Math.max(1, cAd / 2) : 0;
                double adT = cAd * base, kidT = Math.round(cKid * base * 0.82), cpT = couples * 4000.0, tot = adT + kidT + cpT - cDisc;
                LinearLayout sc = card();
                sc.addView(calcLine(cAd + " × Adult", StaffData.money(adT)));
                if (cKid > 0) sc.addView(calcLine(cKid + " × Kid (82%)", StaffData.money(kidT)));
                if (cInf > 0) sc.addView(calcLine(cInf + " × Infant", "Free"));
                if (couples > 0) sc.addView(calcLine("Couple room × " + couples, StaffData.money(cpT)));
                if (cDisc > 0) sc.addView(calcLine("Discount", "−" + StaffData.money(cDisc)));
                View l = line();
                sc.addView(l, m(0, 8, 0, 8));
                LinearLayout tr = U.row(StaffMain.this);
                tr.addView(h17("Total"), w(1));
                tr.addView(num(StaffData.money(tot), 28, Px.INK));
                sc.addView(tr);
                col.addView(sc, m(0, 16, 0, 0));
                final String quote = "*Sanzari Tourism · Kashmir quote*\n" + ("AC".equals(calcMode) ? "AC Train" : "NON".equals(calcMode) ? "Non-AC Train" : "Flight") + "\n"
                        + cAd + " adult × " + StaffData.money(base) + (cKid > 0 ? "\n" + cKid + " kid (5–11 yrs, 82%)" : "") + (cInf > 0 ? "\n" + cInf + " infant (free)" : "")
                        + (couples > 0 ? "\nCouple room × " + couples + " (+₹4,000)" : "") + (cDisc > 0 ? "\nDiscount −" + StaffData.money(cDisc) : "")
                        + "\n\n*Total " + StaffData.money(tot) + "*\nOffice: +91 63551 35992";
                TextView qb = button("Quote WhatsApp / share", "send", 1);
                qb.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { share(quote); } });
                bottomButton(qb);
            }
        };
    }

    static double rate(JSONObject b, String k, double def) { double v = b == null ? 0 : StaffData.num(b, k); return v > 0 ? v : def; }

    View calcLine(String a, String b) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(4), 0, dp(4));
        r.addView(tx(a, 15, Px.INK2, Px.REG), w(1));
        r.addView(tx(b, 15, Px.INK, Px.MED));
        return r;
    }

    View counter(String title, String sub, int n, final Pick p) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(12));
        LinearLayout t = U.col(this);
        t.addView(b15(title));
        t.addView(s12(sub));
        r.addView(t, w(1));
        FrameLayout minus = iconTile("minus", Px.INK, Color.WHITE, 36, 18, 16);
        minus.setBackground(Px.stroke(Color.WHITE, dp(18), dp(1), Px.LINE2));
        minus.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { p.pick("-1"); } });
        r.addView(minus);
        TextView c = tx(String.valueOf(n), 17, Px.INK, Px.SEMI);
        c.setGravity(Gravity.CENTER);
        r.addView(c, new LinearLayout.LayoutParams(dp(40), -2));
        FrameLayout plus = iconTile("plus", Color.WHITE, Px.DARK, 36, 18, 16);
        plus.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { p.pick("1"); } });
        r.addView(plus);
        return r;
    }

    // ---------------- Ask AI (quick answers from the live data, on the phone) ----------------

    final List<String[]> chat = new ArrayList<String[]>();

    @Override
    Runnable askAi() {
        return new Runnable() {
            public void run() {
                FrameLayout bg = new FrameLayout(StaffMain.this);
                GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0xFFFFE9D3, Px.BG, Px.BG});
                bg.setBackground(g);
                content.addView(bg, fill());
                LinearLayout col = page(false);
                backRow(col, "Sanzari AI");
                FrameLayout orb = new FrameLayout(StaffMain.this);
                View o = new View(StaffMain.this);
                GradientDrawable og = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{0xFFFFD2A3, Px.OR_L, Px.OR_D});
                og.setShape(GradientDrawable.OVAL);
                o.setBackground(og);
                o.setElevation(dp(12));
                orb.addView(o, new FrameLayout.LayoutParams(dp(64), dp(64), Gravity.CENTER));
                android.widget.ImageView sp = Px.icon(StaffMain.this, "sparkles", Color.WHITE, 26);
                sp.setElevation(dp(13));
                orb.addView(sp, new FrameLayout.LayoutParams(dp(26), dp(26), Gravity.CENTER));
                col.addView(orb, new LinearLayout.LayoutParams(-1, dp(88)));
                if (chat.isEmpty()) {
                    TextView hi = tx("Ask in English or Hinglish. Answers come from live Accounts data.", 15, Px.INK2, Px.REG);
                    hi.setGravity(Gravity.CENTER);
                    col.addView(hi, m(24, 0, 24, 16));
                }
                for (String[] c : chat) {
                    if ("u".equals(c[0])) {
                        TextView u = tx(c[1], 15, Color.WHITE, Px.REG);
                        u.setBackground(Px.round(Px.DARK, dp(20)));
                        u.setPadding(dp(16), dp(12), dp(16), dp(12));
                        LinearLayout.LayoutParams ul = new LinearLayout.LayoutParams(-2, -2);
                        ul.gravity = Gravity.END;
                        ul.leftMargin = dp(48);
                        ul.bottomMargin = dp(12);
                        col.addView(u, ul);
                    } else {
                        TextView a = tx(c[1], 15, Px.INK, Px.REG);
                        a.setBackground(Px.stroke(Color.WHITE, dp(20), dp(1), Px.LINE));
                        Px.lift(a, 2);
                        a.setPadding(dp(16), dp(12), dp(16), dp(12));
                        a.setLineSpacing(0, 1.25f);
                        LinearLayout.LayoutParams al = new LinearLayout.LayoutParams(-2, -2);
                        al.rightMargin = dp(24);
                        al.bottomMargin = dp(12);
                        col.addView(a, al);
                    }
                }
                col.addView(sec("Try"), m(0, 8, 0, 8));
                String[] sug = {"How much came in this month?", "Who to call today?", "How much commission is due to Mustak?", "How much is due in the next group?", "Who has the highest due?", "What is the total profit?"};
                LinearLayout wrap = U.col(StaffMain.this);
                for (final String s : sug) {
                    TextView c = tx(s, 13, Px.INK, Px.MED);
                    c.setPadding(dp(14), dp(10), dp(14), dp(10));
                    c.setBackground(U.ripple(Px.stroke(Color.WHITE, dp(18), dp(1), Px.LINE2), 0x22EF7B10));
                    c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { askQ(s); } });
                    LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
                    lp.bottomMargin = dp(8);
                    wrap.addView(c, lp);
                }
                col.addView(wrap);
                // input
                LinearLayout in = U.row(StaffMain.this);
                in.setBackground(Px.stroke(Color.WHITE, dp(28), dp(1), Px.LINE));
                Px.lift(in, 6);
                in.setPadding(dp(20), 0, dp(6), 0);
                final EditText e = new EditText(StaffMain.this);
                e.setHint("Ask anything…");
                e.setSingleLine(true);
                e.setTypeface(Px.REG);
                e.setTextSize(15);
                e.setTextColor(Px.INK);
                e.setHintTextColor(Px.INK3);
                e.setBackground(null);
                in.addView(e, w(1));
                FrameLayout send = new FrameLayout(StaffMain.this);
                send.setBackground(Px.orange(dp(22)));
                send.addView(Px.icon(StaffMain.this, "send", Color.WHITE, 18), new FrameLayout.LayoutParams(dp(18), dp(18), Gravity.CENTER));
                send.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { String s = e.getText().toString().trim(); if (s.length() > 0) askQ(s); } });
                in.addView(send, new LinearLayout.LayoutParams(dp(44), dp(44)));
                FrameLayout.LayoutParams il = new FrameLayout.LayoutParams(-1, dp(56), Gravity.BOTTOM);
                il.setMargins(dp(16), 0, dp(16), dp(20));
                content.addView(in, il);
            }
        };
    }

    void askQ(String q) {
        chat.add(new String[]{"u", q});
        chat.add(new String[]{"a", answer(q)});
        redraw();
        ui.post(new Runnable() {
            public void run() {
                View v = content.getChildAt(1);
                if (v instanceof android.widget.ScrollView) ((android.widget.ScrollView) v).fullScroll(View.FOCUS_DOWN);
            }
        });
    }

    String answer(String q) {
        String s = q.toLowerCase(Locale.US);
        String today = StaffData.today(), mon = StaffData.month();
        if (s.contains("commission") || s.contains("comision") || s.contains("comisn")) {
            String person = s.contains("rizwan") ? "Rizwan" : "Mustak";
            double e = 0, p = 0;
            for (JSONObject b : StaffData.get("tourBookings")) if (!StaffData.cancelled(b) && bookedBy(b).toLowerCase(Locale.US).contains(person.toLowerCase(Locale.US))) e += billable(b) * 200.0;
            for (JSONObject x : StaffData.get("tourExpenses")) if (isPayout(x, person)) p += StaffData.num(x, "amount");
            return "Commission: " + person + "\n• Earned: " + StaffData.money(e) + "\n• Paid: " + StaffData.money(p) + "\n• Still to pay: " + StaffData.money(Math.max(0, e - p));
        }
        if (s.contains("call") || s.contains("follow")) {
            int late = 0, mc = 0;
            StringBuilder sb = new StringBuilder();
            List<JSONObject> qs = new ArrayList<JSONObject>();
            for (JSONObject x : StaffData.get("tourInquiries")) { String fu = StaffData.str(x, "followUpDate"); if (openLead(x) && fu.length() >= 10 && fu.compareTo(today) <= 0) { late++; qs.add(x); } }
            for (JSONObject c : StaffData.get("missed_calls")) if ("PENDING".equalsIgnoreCase(StaffData.str(c, "status"))) mc++;
            StaffData.sortBy(qs, "followUpDate", true);
            sb.append("Today: ").append(late).append(" follow-ups and ").append(mc).append(" missed calls pending.");
            for (int i = 0; i < qs.size() && i < 5; i++) sb.append("\n• ").append(cap(StaffData.str(qs.get(i), "customerName"))).append(" (").append(StaffData.phone10(StaffData.str(qs.get(i), "customerPhone"))).append(")");
            return sb.toString();
        }
        if (s.contains("profit") || s.contains("munafa") || s.contains("p&l")) {
            double rec = 0, exp = 0;
            for (JSONObject b : StaffData.get("tourBookings")) if (!StaffData.cancelled(b)) rec += StaffData.paid(b);
            for (JSONObject x : StaffData.get("tourExpenses")) exp += StaffData.num(x, "amount");
            return "So far (all tour dates)\n• Received: " + StaffData.money(rec) + "\n• Spent: " + StaffData.money(exp) + "\n• Profit in hand: " + StaffData.money(rec - exp) + "\nPending dues are not counted here.";
        }
        if (s.contains("sabse") || s.contains("zyada") || s.contains("top") || s.contains("highest")) {
            List<JSONObject> l = new ArrayList<JSONObject>();
            for (JSONObject b : StaffData.get("tourBookings")) if (!StaffData.cancelled(b) && StaffData.due(b) > 0) l.add(b);
            Collections.sort(l, new Comparator<JSONObject>() { public int compare(JSONObject a, JSONObject b) { return Double.compare(StaffData.due(b), StaffData.due(a)); } });
            StringBuilder sb = new StringBuilder("Highest due:");
            for (int i = 0; i < l.size() && i < 5; i++) sb.append("\n• ").append(cap(StaffData.str(l.get(i), "customerName"))).append(" · ").append(StaffData.money(StaffData.due(l.get(i)))).append(" (").append(cap(StaffData.str(l.get(i), "tourBatchTitle"))).append(")");
            return sb.toString();
        }
        // a tour date named in the question, or "next"
        JSONObject hit = null;
        for (JSONObject b : StaffData.get("tourBatches")) {
            String t = StaffData.str(b, "title").toLowerCase(Locale.US);
            String[] p = t.split(" ");
            if (t.length() > 0 && (s.contains(t) || (p.length >= 2 && s.contains(p[0].replaceFirst("^0", "")) && s.contains(p[1].substring(0, Math.min(3, p[1].length())))))) hit = b;
        }
        if (hit == null && (s.contains("next") || s.contains("agla") || s.contains("group"))) { List<JSONObject> up = upcomingBatches(); if (!up.isEmpty()) hit = up.get(0); }
        if (hit != null) {
            double[] sm = batchSums(StaffData.str(hit, "_id"));
            StringBuilder sb = new StringBuilder(cap(StaffData.str(hit, "title")) + " group\n• " + (int) sm[4] + " bookings, " + (int) sm[0] + " passengers\n• Total " + StaffData.money(sm[1]) + "\n• Received " + StaffData.money(sm[2]) + "\n• Due " + StaffData.money(sm[3]));
            List<JSONObject> l = new ArrayList<JSONObject>();
            for (JSONObject b : StaffData.bookingsOf(StaffData.str(hit, "_id"))) if (!StaffData.cancelled(b) && StaffData.due(b) > 0) l.add(b);
            Collections.sort(l, new Comparator<JSONObject>() { public int compare(JSONObject a, JSONObject b) { return Double.compare(StaffData.due(b), StaffData.due(a)); } });
            for (int i = 0; i < l.size() && i < 5; i++) sb.append("\n   – ").append(cap(StaffData.str(l.get(i), "customerName"))).append(" ").append(StaffData.money(StaffData.due(l.get(i))));
            return sb.toString();
        }
        if (s.contains("aaya") || s.contains("collect") || s.contains("mila") || s.contains("mahine") || s.contains("month")) {
            double in = 0; int n = 0;
            for (StaffData.Entry e : StaffData.entries()) if (e.kind.equals("tour") && e.amount > 0 && e.date.startsWith(mon)) { in += e.amount; n++; }
            return "Received in " + StaffData.monthName(mon) + " so far: " + StaffData.money(in) + " (" + n + " payments).";
        }
        if (s.contains("baaki") || s.contains("baki") || s.contains("due")) {
            double d = 0; int n = 0;
            for (JSONObject b : StaffData.get("tourBookings")) if (!StaffData.cancelled(b) && StaffData.due(b) > 0) { d += StaffData.due(b); n++; }
            return "Total due " + StaffData.money(d) + " (" + n + " bookings). Type a tour date, like \"26 december\", to see that group.";
        }
        return "Sorry, I did not get that. Try: \"Due for 26 december?\", \"Collected this month?\", \"Mustak commission?\", \"Who to call today?\"";
    }

    // ---------------- activity logs ----------------

    String actFilter = "All";

    @Override
    Runnable activity() {
        return new Runnable() {
            public void run() {
                final LinearLayout col = page(true);
                backRow(col, null);
                col.addView(h28("Activity"), m(0, 0, 0, 0));
                col.addView(s12("Who changed what, and when · Sanzari Accounts log"), m(0, 0, 0, 12));
                col.addView(chips(new String[]{"All", "PAY|Payments", "BOOK|Bookings", "INQ|Leads", "CALL|Calls"}, actFilter, new Pick() { public void pick(String v) { actFilter = v; redraw(); } }), m(0, 0, 0, 8));
                if ((StaffData.logsAt == 0 || System.currentTimeMillis() - StaffData.logsAt > 10 * 60000L) && !StaffData.quotaBlocked()) {
                    skeleton(col, 1);
                    new Thread(new Runnable() {
                        public void run() {
                            try { StaffData.fetchLogs(120); } catch (Throwable t) { StaffData.logsAt = System.currentTimeMillis(); }
                            ui.post(new Runnable() { public void run() { if (!isFinishing() && overlay.getVisibility() != View.VISIBLE) redraw(); } });
                        }
                    }).start();
                    if (StaffData.LOGS.isEmpty()) return;
                }
                String last = "";
                int n = 0;
                for (JSONObject l : StaffData.LOGS) {
                    String act = StaffData.str(l, "action");
                    if (!"All".equals(actFilter)) {
                        boolean ok = "PAY".equals(actFilter) ? act.contains("PAY") : "BOOK".equals(actFilter) ? act.contains("BOOKING") : "INQ".equals(actFilter) ? act.contains("INQUIR") || act.contains("FOLLOW") : act.contains("CALL");
                        if (!ok) continue;
                    }
                    String ts = StaffData.str(l, "timestamp");
                    String day = StaffData.day(ts);
                    String grp = day.equals(StaffData.today()) ? "Today" : day.equals(plusDays(-1)) ? "Yesterday" : StaffData.nice(day);
                    if (!grp.equals(last)) { col.addView(sec(grp), m(0, 16, 0, 4)); last = grp; }
                    col.addView(logRow(l));
                    n++;
                }
                if (n == 0) empty(col, "Nothing here");
            }
        };
    }

    View logRow(JSONObject l) {
        String act = StaffData.str(l, "action");
        String user = StaffData.str(l, "userEmail");
        if (user.contains("@")) user = user.substring(0, user.indexOf('@'));
        user = cap(user.replace(" (Staff app)", " · app"));
        JSONObject nv = null;
        try { String s = StaffData.str(l, "newValue"); if (s.startsWith("{")) nv = new JSONObject(s); } catch (Throwable ignored) {}
        String icon, verb, detail = "";
        int fg, bg;
        if (act.startsWith("DELETE")) { icon = "x"; verb = act.contains("BOOKING") ? "deleted a booking (Accounts app)" : "deleted an entry (Accounts app)"; fg = Px.RED; bg = Px.RED_SOFT; }
        else if (act.contains("DISCOUNT")) { icon = "percent"; verb = "gave a discount"; fg = Px.OR_TXT; bg = Px.OR_SOFT; }
        else if (act.contains("PRICING")) { icon = "settings"; verb = "changed tour rates"; fg = Px.INK2; bg = Px.GREY_SOFT; }
        else if (act.contains("PAYMENT_EDITED")) { icon = "pencil"; verb = "edited a payment"; fg = Px.BLUE; bg = Px.BLUE_SOFT; }
        else if (act.contains("PAY")) { icon = "rupee"; verb = "took a payment"; fg = Px.GREEN; bg = Px.GREEN_SOFT; }
        else if (act.startsWith("CREATE") && act.contains("BOOKING")) { icon = "plus"; verb = "created a new booking"; fg = Px.GREEN; bg = Px.GREEN_SOFT; }
        else if (act.contains("BOOKING")) { icon = "pencil"; verb = "edited a booking"; fg = Px.BLUE; bg = Px.BLUE_SOFT; }
        else if (act.contains("EXPENSE")) { icon = "receipt"; verb = act.startsWith("UPDATE") ? "edited an expense" : "added an expense"; fg = Px.RED; bg = Px.RED_SOFT; }
        else if (act.contains("INQUIR") || act.contains("FOLLOW")) { icon = "chat"; verb = act.startsWith("CREATE") ? "added a new inquiry" : "wrote a follow-up"; fg = Px.OR_TXT; bg = Px.OR_SOFT; }
        else if (act.contains("CALL")) { icon = "phone"; verb = "updated a missed call"; fg = Px.INK2; bg = Px.GREY_SOFT; }
        else if (act.contains("WALLET")) { icon = "wallet"; verb = "updated a wallet"; fg = Px.BLUE; bg = Px.BLUE_SOFT; }
        else { icon = "history"; verb = act.toLowerCase(Locale.US).replace('_', ' '); fg = Px.INK2; bg = Px.GREY_SOFT; }
        if (nv != null) {
            String nm = StaffData.str(nv, "customerName"), no = StaffData.str(nv, "bookingNumber");
            double am = StaffData.num(nv, "amount");
            if (am <= 0) am = StaffData.num(nv, "totalAmount");
            String desc = StaffData.str(nv, "description");
            detail = (am > 0 ? amt(am) + " · " : "") + (nm.length() > 0 ? cap(nm) : desc) + (no.length() > 0 ? " · " + no : "");
            if (StaffData.str(nv, "status").length() > 0 && nm.length() == 0) detail += (detail.length() > 0 ? " · " : "") + StaffData.str(nv, "status");
        }
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.TOP);
        r.setPadding(0, dp(10), 0, dp(10));
        r.addView(iconTile(icon, fg, bg, 36, 18, 16));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, dp(8), 0);
        TextView h = tx("", 15, Px.INK, Px.REG);
        android.text.SpannableString sp = new android.text.SpannableString(user + " " + verb);
        sp.setSpan(new android.text.style.StyleSpan(android.graphics.Typeface.BOLD), 0, user.length(), 0);
        h.setText(sp);
        t.addView(h);
        if (detail.length() > 0) t.addView(one(s12(detail)));
        r.addView(t, w(1));
        String ts = StaffData.str(l, "timestamp");
        String time = "";
        try {
            java.text.SimpleDateFormat in = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
            in.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            time = new java.text.SimpleDateFormat("h:mm a", Locale.US).format(in.parse(ts.substring(0, 19)));
        } catch (Throwable ignored) {}
        r.addView(tx(time, 12, Px.INK3, Px.REG));
        return r;
    }

    // ---------------- manifest (all upcoming dates) ----------------

    @Override
    Runnable manifestAll() {
        return new Runnable() {
            public void run() {
                LinearLayout col = page(false);
                backRow(col, null);
                col.addView(h28("Passengers Manifest"), m(0, 0, 0, 4));
                col.addView(s12("Pick a tour date, share the list on WhatsApp"), m(0, 0, 0, 16));
                List<JSONObject> l = new ArrayList<JSONObject>(onTourBatches());
                l.addAll(upcomingBatches());
                for (final JSONObject b : l) {
                    double[] s = batchSums(StaffData.str(b, "_id"));
                    LinearLayout r = U.row(StaffMain.this);
                    r.setPadding(0, dp(12), 0, dp(12));
                    r.addView(iconTile("clipboard", Px.INK, Px.GREY_SOFT, 40, 12, 18));
                    LinearLayout t = U.col(StaffMain.this);
                    t.setPadding(dp(12), 0, dp(8), 0);
                    t.addView(b15(cap(StaffData.str(b, "title"))));
                    t.addView(s12((int) s[0] + " passengers · " + (int) s[4] + " bookings"));
                    r.addView(t, w(1));
                    r.addView(Px.icon(StaffMain.this, "right", Px.INK3, 18));
                    r.setBackground(U.ripple(new GradientDrawable(), 0x14EF7B10));
                    r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { batchTab = "Passengers"; go(batch(StaffData.str(b, "_id"))); } });
                    col.addView(r);
                    col.addView(line());
                }
                if (l.isEmpty()) empty(col, "No upcoming dates");
            }
        };
    }

    // ---------------- more / admin ----------------

    @Override
    Runnable more() {
        return new Runnable() {
            public void run() {
                LinearLayout col = page(true);
                LinearLayout tr = titleRow(col, "More");
                tr.addView(avatar(who(), 40));
                // live card
                FrameLayout f = new FrameLayout(StaffMain.this);
                Px.clip(f, dp(24));
                Px.lift(f, 8);
                f.addView(new Px.PhotoView(StaffMain.this, "pahalgam", 0), fill());
                LinearLayout fc = U.row(StaffMain.this);
                fc.setGravity(Gravity.BOTTOM);
                fc.setPadding(dp(16), dp(16), dp(16), dp(16));
                LinearLayout ft = U.col(StaffMain.this);
                ft.addView(tx("Customer app + Website", 12, 0xCCFFFFFF, Px.REG));
                ft.addView(tx("Open admin panel", 17, Color.WHITE, Px.SEMI));
                fc.addView(ft, w(1));
                fc.addView(glassPill("● App + Site live"));
                f.addView(fc, fill());
                f.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openAdmin(); } });
                col.addView(f, new LinearLayout.LayoutParams(-1, dp(148)));

                col.addView(sec("Customer app"), m(0, 20, 0, 8));
                col.addView(tileGrid(new String[][]{{"type", "Texts & content", "Home, My Trip"}, {"image", "Photos", "Banners, packages"}, {"bell", "Notification", "To all customers"}, {"pin", "Group updates", "In My Trip"}},
                        new int[][]{{Px.OR_TXT, Px.OR_SOFT}, {Px.BLUE, Px.BLUE_SOFT}, {Px.RED, Px.RED_SOFT}, {Px.GREEN, Px.GREEN_SOFT}}, new Runnable[]{null, null, null, null}));
                col.addView(sec("Website"), m(0, 20, 0, 8));
                col.addView(tileGrid(new String[][]{{"globe", "Texts & prices", "Kashmir page, home"}, {"star", "Packages", "Dates, rates, photos"}},
                        new int[][]{{Px.INK, Px.GREY_SOFT}, {Px.INK, Px.GREY_SOFT}}, new Runnable[]{null, null}));
                col.addView(sec("Office tools"), m(0, 20, 0, 8));
                col.addView(tileGrid(new String[][]{{"chart", "Reports & P&L", "Profit, expenses"}, {"percent", "Commission", "Mustak, Rizwan"}, {"clipboard", "Manifest", "Passenger list"},
                                {"calc", "Calculator", "Make a quote"}, {"sparkles", "Ask AI", "Ask a question"}, {"history", "Activity", "Who changed what"}},
                        new int[][]{{Px.GREEN, Px.GREEN_SOFT}, {Px.OR_TXT, Px.OR_SOFT}, {Px.INK, Px.GREY_SOFT}, {Px.BLUE, Px.BLUE_SOFT}, {Px.OR, Px.OR_SOFT}, {Px.INK2, Px.GREY_SOFT}},
                        new Runnable[]{
                                new Runnable() { public void run() { go(reports()); } }, new Runnable() { public void run() { go(commission()); } },
                                new Runnable() { public void run() { go(manifestAll()); } }, new Runnable() { public void run() { go(calculator()); } },
                                new Runnable() { public void run() { go(askAi()); } }, new Runnable() { public void run() { go(activity()); } }}));

                col.addView(sec("On this phone"), m(0, 20, 0, 8));
                LinearLayout c = listCard();
                c.addView(settingRow("refresh", "Accounts data refresh", updatedText(), new View.OnClickListener() { public void onClick(View v) { refresh(true); toast("Refreshing..."); } }));
                c.addView(line());
                c.addView(settingRow(showMoney() ? "eye" : "eyeoff", showMoney() ? "Amounts are visible" : "Amounts are hidden", "Tap to change", new View.OnClickListener() { public void onClick(View v) { toggleMoney(); } }));
                c.addView(line());
                final String[] st = CARD_STYLES;
                c.addView(settingRow("grid", "Booking card design", st[Math.max(0, Math.min(st.length - 1, prefs.getInt("cardStyle", 0)))], new View.OnClickListener() {
                    public void onClick(View v) { cardPicker(); }
                }));
                c.addView(line());
                final String[] rs = Receipt.STYLES;
                int rsi = Math.max(0, Math.min(rs.length - 1, prefs.getInt("receiptStyle", 0)));
                c.addView(settingRow("file", "Receipt design", rs[rsi], new View.OnClickListener() {
                    public void onClick(View v) { receiptPicker(); }
                }));
                c.addView(line());
                c.addView(settingRow("globe", "Message language", StaffLang.label(StaffLang.get(StaffMain.this)) + " · receipt and WhatsApp texts", new View.OnClickListener() {
                    public void onClick(View v) { langPicker(); }
                }));
                c.addView(line());
                c.addView(officePhoneRow());
                if (CallLeads.on(StaffMain.this)) {
                    c.addView(line());
                    c.addView(popupRow());
                    c.addView(line());
                    final boolean sk = CallLeads.skipContacts(StaffMain.this);
                    c.addView(settingRow("users", sk ? "Saved contacts will not become leads" : "Saved contacts will also become leads", "Tap to change. Booked customers never become leads.", new View.OnClickListener() {
                        public void onClick(View v) { CallLeads.setSkipContacts(StaffMain.this, !sk); redraw(); }
                    }));
                }
                c.addView(line());
                c.addView(settingRow("logout", "Logout (" + who() + ")", "Only from this phone. Everything stays safe on the server.", new View.OnClickListener() {
                    public void onClick(View v) {
                        prefs.edit().clear().apply();
                        Live.prefs(StaffMain.this).edit().remove("admin_until").apply();
                        StaffMain.this.deleteFile("staff-crm-cache.json"); // only the phone copy; nothing on the server
                        StaffData.DATA.clear();
                        StaffData.loadedAt = 0;
                        stack.clear();
                        show(login());
                    }
                }));
                col.addView(c);
                LinearLayout lk = U.row(StaffMain.this);
                lk.setGravity(Gravity.CENTER);
                lk.setPadding(0, dp(16), 0, 0);
                lk.addView(Px.icon(StaffMain.this, "lock", Px.INK3, 14));
                lk.addView(s12("  Nothing is ever deleted from this app"));
                col.addView(lk);
                col.addView(versionRow());
            }
        };
    }

    View tileGrid(String[][] items, int[][] colors, final Runnable[] acts) {
        LinearLayout grid = U.col(this);
        for (int i = 0; i < items.length; i += 2) {
            LinearLayout r = U.row(this);
            r.setGravity(Gravity.TOP);
            for (int j = i; j < i + 2; j++) {
                if (j > i) r.addView(new View(this), new LinearLayout.LayoutParams(dp(8), 1));
                if (j >= items.length) { r.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1)); continue; }
                LinearLayout t = U.col(this);
                t.setBackground(U.ripple(Px.stroke(Color.WHITE, dp(18), dp(1), Px.LINE), 0x14EF7B10));
                Px.lift(t, 1);
                t.setPadding(dp(12), dp(12), dp(12), dp(12));
                t.addView(iconTile(items[j][0], colors[j][0], colors[j][1], 40, 12, 20));
                t.addView(one(tx(items[j][1], 15, Px.INK, Px.SEMI)), m(0, 12, 0, 0));
                t.addView(one(s12(items[j][2])));
                final Runnable a = acts[j];
                t.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { if (a != null) a.run(); else openAdmin(); } });
                r.addView(t, w(1));
            }
            grid.addView(r, m(0, 0, 0, 8));
        }
        return grid;
    }

    /** "This is the office phone": only on the office phone, makes leads from its call log. */
    View officePhoneRow() {
        final boolean on = CallLeads.on(this);
        String sub;
        if (!on) sub = "Off. Turn on only on the office phone, then new numbers become leads automatically.";
        else if (!CallLeads.hasPerms(this)) sub = "On, but call log permission is missing. Tap here.";
        else {
            long ls = CallLeads.lastSync(this);
            sub = "On · " + CallLeads.newToday(this) + " new leads today" + (ls > 0 ? " · " + ago(ls) + ": " + CallLeads.lastResult(this) : "");
        }
        return settingRow("phone", on ? "This is the office phone (on)" : "This is the office phone", sub, new View.OnClickListener() {
            public void onClick(View v) {
                if (!CallLeads.shellReady(StaffMain.this)) {
                    new android.app.AlertDialog.Builder(getActivity()).setTitle("New app needed")
                            .setMessage("To make leads from calls, install the new Staff app (v1.3 or later). It asks for call log permission. Get the APK file from the office.")
                            .setPositiveButton("OK", null).show();
                    return;
                }
                if (on && CallLeads.hasPerms(StaffMain.this)) {
                    String[] o = {"Sync now", "Turn off (on this phone)"};
                    choose("Office phone", o, new Pick() {
                        public void pick(String v) {
                            if (v.startsWith("Sync")) { syncCalls(true); return; }
                            CallLeads.setOn(StaffMain.this, false);
                            redraw();
                        }
                    });
                    return;
                }
                new android.app.AlertDialog.Builder(getActivity()).setTitle("Is this the office phone?")
                        .setMessage("New callers on this phone become leads automatically (Leads, source Phone Call). Each lead shows call count, talk time and contact name. It starts with the last 3 days of calls.\n\nTurn this on only on the office phone. The app will ask to read the call log and contacts.")
                        .setPositiveButton("Yes, turn on", new android.content.DialogInterface.OnClickListener() {
                            public void onClick(android.content.DialogInterface d, int w) {
                                CallLeads.setOn(StaffMain.this, true);
                                if (CallLeads.hasPerms(StaffMain.this) && (!CallPopup.shellReady(StaffMain.this) || CallPopup.hasState(StaffMain.this))) syncCalls(true);
                                else askCallPerms();
                                redraw();
                            }
                        })
                        .setNegativeButton("No", null).show();
            }
        });
    }

    /** Call log + contacts, and on APK v1.3+ also call state + notifications (for the popup). */
    void askCallPerms() {
        java.util.List<String> want = new java.util.ArrayList<String>();
        want.add(CallLeads.READ_LOG);
        want.add(CallLeads.READ_CONTACTS);
        if (CallPopup.shellReady(this)) {
            want.add(CallPopup.READ_STATE);
            if (android.os.Build.VERSION.SDK_INT >= 33) want.add(CallPopup.NOTIFY);
        }
        getActivity().requestPermissions(want.toArray(new String[0]), 77);
    }

    /** "Call cut popup": status, permissions, test. */
    View popupRow() {
        final boolean ready = CallPopup.shellReady(this);
        final boolean on = CallPopup.on(this);
        String sub;
        if (!ready) sub = "Needs the new app v1.3";
        else if (!on) sub = "Off. Tap to turn on";
        else if (!CallPopup.hasState(this)) sub = "Phone call permission needed. Tap here.";
        else if (!CallPopup.canOverlay(this)) sub = "Turn on \"Display over other apps\", otherwise only a notification will show. Tap here.";
        else sub = "On · a popup shows after every call";
        return settingRow("bell", on && ready ? "Call-end popup (on)" : "Call cut popup", sub, new View.OnClickListener() {
            public void onClick(View v) {
                if (!ready) {
                    new android.app.AlertDialog.Builder(getActivity()).setTitle("New app needed")
                            .setMessage("For the call-end popup, install Staff app v1.3. Get the APK file from the office.")
                            .setPositiveButton("OK", null).show();
                    return;
                }
                if (on && !CallPopup.hasState(StaffMain.this)) { askCallPerms(); return; }
                if (on && !CallPopup.canOverlay(StaffMain.this)) {
                    try {
                        startActivity(new android.content.Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                                android.net.Uri.parse("package:" + getPackageName())));
                        toast("Turn on the switch for Sanzari Staff");
                    } catch (Throwable t) { toast("Could not open Settings"); }
                    return;
                }
                String[] o = on ? new String[]{"Show test popup", "Turn popup off"} : new String[]{"Turn popup on"};
                choose("Call cut popup", o, new Pick() {
                    public void pick(String x) {
                        if (x.startsWith("Test")) {
                            CallPopup.open(StaffMain.this, "9876501234", "", android.provider.CallLog.Calls.INCOMING_TYPE, 192, System.currentTimeMillis(), true);
                            return;
                        }
                        CallPopup.setOn(StaffMain.this, x.equals("Turn popup on"));
                        redraw();
                    }
                });
            }
        });
    }

    static String ago(long ms) {
        long m = (System.currentTimeMillis() - ms) / 60000L;
        if (m < 1) return "just now";
        if (m < 60) return m + " min ago";
        if (m < 1440) return (m / 60) + " h ago";
        return (m / 1440) + (m < 2880 ? " day ago" : " days ago");
    }

    View settingRow(String icon, String title, String sub, View.OnClickListener l) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(12), 0, dp(12));
        r.addView(iconTile(icon, Px.INK, Px.GREY_SOFT, 40, 12, 18));
        LinearLayout t = U.col(this);
        t.setPadding(dp(12), 0, 0, 0);
        t.addView(b15(title));
        t.addView(s12(sub));
        r.addView(t, w(1));
        r.setBackground(U.ripple(new GradientDrawable(), 0x14EF7B10));
        r.setOnClickListener(l);
        return r;
    }

    @Override
    void openAdmin() {
        Live.prefs(this).edit().putLong("admin_until", System.currentTimeMillis() + 3650L * 86400000L).apply();
        startActivity(screenIntent(AdminScreen.class));
    }
}
