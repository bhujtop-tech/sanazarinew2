package com.sanzaritourism.app;

import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.provider.CallLog;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * The popup that opens over the dialer right after an office phone call ends.
 * Three kinds: new number (save as lead, quick form), existing lead (note + status + follow-up),
 * booked customer (money left, open booking / take payment). Only adds and updates, never deletes.
 */
public class CallPopupScreen extends StaffMain {
    String phone, name, kind, mode = "main";
    int type;
    long dur, date;
    boolean test;
    JSONObject lead, booking;
    FrameLayout rootP;
    LinearLayout sheet;

    // form state
    String fName = "", fDest = "Kashmir", fFu = "Tomorrow", fNote = "", fStatus = "";
    int fAdults = 2, fKids = 0;

    @Override
    public void onCreate(Bundle state) {
        Px.init(this);
        prefs = getSharedPreferences("sanzari_staff", MODE_PRIVATE);
        getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        Intent i = getIntent();
        phone = i.getStringExtra("phone");
        name = i.getStringExtra("name");
        type = i.getIntExtra("type", CallLog.Calls.INCOMING_TYPE);
        dur = i.getLongExtra("dur", 0);
        date = i.getLongExtra("date", System.currentTimeMillis());
        test = i.getBooleanExtra("test", false);
        if (phone == null) phone = "";
        if (name == null) name = "";
        fName = name;
        if (StaffData.loadedAt == 0) StaffData.loadCache(this);
        find();
        rootP = new FrameLayout(this);
        rootP.setBackgroundColor(0x8C0A0A0A);
        rootP.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { close(); } });
        setContentView(rootP);
        draw();
    }

    void find() {
        lead = null; booking = null;
        for (JSONObject b : StaffData.get("tourBookings"))
            if (!StaffData.cancelled(b) && phone.equals(StaffData.phone10(StaffData.str(b, "customerPhone")))) { booking = b; break; }
        if (booking == null) for (JSONObject q : StaffData.get("tourInquiries"))
            if (phone.equals(StaffData.phone10(StaffData.str(q, "customerPhone")))) { lead = q; break; }
        kind = booking != null ? "booked" : lead != null ? "lead" : "new";
        if (lead != null) fStatus = StaffData.str(lead, "status");
    }

    @Override public void onResume() {}
    @Override public void onBackPressed() { if ("form".equals(mode)) { mode = "main"; draw(); } else close(); }

    boolean missed() { return type == CallLog.Calls.MISSED_TYPE || type == 5; }

    String typeText() { return missed() ? "Missed" : type == CallLog.Calls.OUTGOING_TYPE ? "Outgoing" : "Incoming"; }

    String durText() {
        if (dur <= 0) return "0s";
        return dur < 60 ? dur + "s" : (dur / 60) + "m " + (dur % 60) + "s";
    }

    void draw() {
        rootP.removeAllViews();
        ScrollView sv = new ScrollView(this);
        sv.setFillViewport(false);
        sheet = U.col(this);
        sheet.setPadding(dp(20), dp(12), dp(20), dp(18));
        sheet.setBackground(Px.round(Color.WHITE, dp(28)));
        sheet.setClickable(true);   // taps inside do not close
        sheet.setElevation(dp(8));
        sv.addView(sheet);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM);
        lp.setMargins(dp(10), dp(40), dp(10), dp(10));
        rootP.addView(sv, lp);
        View grab = new View(this);
        grab.setBackground(Px.round(0xFFDDD8CF, dp(2)));
        LinearLayout.LayoutParams gl = new LinearLayout.LayoutParams(dp(40), dp(4));
        gl.gravity = Gravity.CENTER_HORIZONTAL;
        gl.bottomMargin = dp(12);
        sheet.addView(grab, gl);
        if ("form".equals(mode)) form();
        else if ("booked".equals(kind)) booked();
        else if ("lead".equals(kind)) leadView();
        else newView();
        if (Px.ANIM) { sheet.setTranslationY(dp(60)); sheet.setAlpha(0f); sheet.animate().translationY(0).alpha(1f).setDuration(220).start(); }
    }

    void brand(String title) {
        LinearLayout r = U.row(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        if (title == null) {
            Bitmap lg = Receipt.img("staffimg/logo.png");
            if (lg != null) {
                ImageView iv = new ImageView(this);
                iv.setImageBitmap(lg);
                iv.setAdjustViewBounds(true);
                r.addView(iv, new LinearLayout.LayoutParams(-2, dp(34)));
            }
        } else r.addView(tx(title, 17, Px.INK, Px.SEMI));
        r.addView(new View(this), w(1));
        if (test) r.addView(pill("TEST", Px.INK2, Px.GREY_SOFT));
        TextView x = tx("✕", 15, Px.INK2, Px.MED);
        x.setGravity(Gravity.CENTER);
        x.setBackground(Px.round(0xFFF2EFEA, dp(15)));
        x.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { close(); } });
        r.addView(x, mm(dp(30), dp(30), 8));
        sheet.addView(r, m(0, 0, 0, 14));
    }

    LinearLayout.LayoutParams mm(int w, int h, int leftDp) {
        LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(w, h);
        l.leftMargin = dp(leftDp);
        return l;
    }

    void headPill(String s, int fg, int bg) {
        LinearLayout r = U.row(this);
        r.addView(pill(s, fg, bg));
        sheet.addView(r);
    }

    void big(String s, String meta) {
        TextView t = tx(s, 26, Px.INK, Px.DISPLAY);
        t.setLetterSpacing(-0.02f);
        sheet.addView(t, m(0, 10, 0, 0));
        if (meta != null && meta.length() > 0) sheet.addView(s12(meta), m(0, 4, 0, 0));
    }

    void stats(String[][] k, int redIndex) {
        LinearLayout g = U.row(this);
        for (int i = 0; i < k.length; i++) {
            LinearLayout b = U.col(this);
            b.setPadding(dp(4), dp(10), dp(4), dp(10));
            boolean red = i == redIndex;
            b.setBackground(Px.round(red ? Px.RED_SOFT : 0xFFF7F6F3, dp(14)));
            TextView v = tx(k[i][0], 16, red ? Px.RED : Px.INK, Px.SEMI), l = s12(k[i][1]);
            v.setGravity(Gravity.CENTER);
            l.setGravity(Gravity.CENTER);
            v.setSingleLine(true);
            b.addView(v, new LinearLayout.LayoutParams(-1, -2));
            b.addView(l, new LinearLayout.LayoutParams(-1, -2));
            g.addView(b, wm(1, i == 0 ? 0 : 8));
        }
        sheet.addView(g, m(0, 14, 0, 14));
    }

    void note(String s) {
        TextView n = tx(s, 13, Px.INK2, Px.REG);
        n.setBackground(Px.round(0xFFF7F6F3, dp(14)));
        n.setPadding(dp(12), dp(10), dp(12), dp(10));
        n.setMaxLines(3);
        sheet.addView(n, m(0, 0, 0, 12));
    }

    TextView cta(String s) {
        TextView b = tx(s, 15, Color.WHITE, Px.SEMI);
        b.setGravity(Gravity.CENTER);
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.LEFT_RIGHT, new int[]{0xFFF28A1E, 0xFFE0640B});
        g.setCornerRadius(dp(25));
        b.setBackground(g);
        return b;
    }

    TextView ghost(String s) {
        TextView b = tx(s, 15, Px.INK, Px.SEMI);
        b.setGravity(Gravity.CENTER);
        b.setBackground(Px.stroke(Color.WHITE, dp(25), dp(1), Px.LINE2));
        return b;
    }

    void add(View v, int topDp) { sheet.addView(v, U.lpm(this, -1, -2, 0, topDp, 0, 0)); v.getLayoutParams().height = dp(50); }

    void two(View a, View b) {
        LinearLayout r = U.row(this);
        r.addView(a, new LinearLayout.LayoutParams(0, dp(50), 1));
        r.addView(b, wmh(1, 8, dp(50)));
        sheet.addView(r, m(0, 8, 0, 0));
    }

    LinearLayout.LayoutParams wmh(float weight, int leftDp, int h) {
        LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(0, h, weight);
        l.leftMargin = dp(leftDp);
        return l;
    }

    View.OnClickListener callBack() {
        return new View.OnClickListener() { public void onClick(View v) { U.call(CallPopupScreen.this, phone); close(); } };
    }

    String when() { return new SimpleDateFormat("h:mm a", Locale.US).format(new Date(date)); }

    // ---------------- new number ----------------

    void newView() {
        brand(null);
        headPill(missed() ? "● MISSED CALL · NEW NUMBER" : "● NEW NUMBER", missed() ? Px.RED : Px.OR_TXT, missed() ? Px.RED_SOFT : Px.OR_SOFT);
        big(name.length() > 0 ? name : "+91 " + pretty(phone), (name.length() > 0 ? "+91 " + pretty(phone) + " · " : "") + "First call · " + typeText() + " · " + when());
        stats(new String[][]{{durText(), "Talk"}, {typeText(), "Call"}, {name.length() > 0 ? "Saved" : "No", "Contact"}}, missed() ? 1 : -1);
        TextView save = cta("+  Save as lead");
        save.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { mode = "form"; draw(); } });
        add(save, 0);
        if (missed()) { TextView cb = ghost("Call back"); cb.setOnClickListener(callBack()); add(cb, 8); }
        TextView later = ghost("Later"), no = ghost("Not a lead");
        later.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { close(); } });
        no.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { notLead(); } });
        two(later, no);
        TextView hint = s12("Even if you tap \"Later\", an Auto lead is added in Leads");
        hint.setGravity(Gravity.CENTER);
        sheet.addView(hint, m(0, 10, 0, 0));
    }

    static String pretty(String p10) { return p10.length() == 10 ? p10.substring(0, 5) + " " + p10.substring(5) : p10; }

    void form() {
        brand("New lead");
        label(sheet, "Name");
        sheet.addView(field("Customer name", fName, TXT, new Text() { public void set(String s) { fName = s; } }));
        label(sheet, "Destination");
        sheet.addView(chips(new String[]{"Kashmir", "Kerala", "Goa", "Rajasthan", "Custom"}, fDest, new Pick() { public void pick(String v) { fDest = v; draw(); } }));
        sheet.addView(stepper("Adults", null, fAdults, 1, new Text() { public void set(String s) { fAdults = Integer.parseInt(s); draw(); } }), m(0, 8, 0, 0));
        sheet.addView(stepper("Kids", "5-11 years", fKids, 0, new Text() { public void set(String s) { fKids = Integer.parseInt(s); draw(); } }));
        label(sheet, "Follow-up");
        sheet.addView(chips(new String[]{"Today", "Tomorrow", "3 days", "7 days"}, fFu, new Pick() { public void pick(String v) { fFu = v; draw(); } }));
        label(sheet, "What was discussed");
        sheet.addView(field("Date, train / flight, budget...", fNote, TXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE, new Text() { public void set(String s) { fNote = s; } }));
        TextView save = cta("Save");
        save.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { saveNew(); } });
        add(save, 16);
    }

    String fuDate(String label) {
        int d = "Today".equals(label) ? 0 : "Tomorrow".equals(label) ? 1 : "3 days".equals(label) ? 3 : "7 days".equals(label) ? 7 : "Sunday".equals(label) ? daysToSunday() : 1;
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(System.currentTimeMillis() + d * 86400000L));
    }

    static int daysToSunday() {
        java.util.Calendar c = java.util.Calendar.getInstance();
        int d = (java.util.Calendar.SUNDAY - c.get(java.util.Calendar.DAY_OF_WEEK) + 7) % 7;
        return d == 0 ? 7 : d;
    }

    void saveNew() {
        if (test) { toast("Test popup: nothing was saved"); finish(); return; }
        final String nm = fName.trim(), dest = fDest, fu = fuDate(fFu), nt = fNote.trim();
        final int ad = fAdults, kd = fKids;
        save("Saving lead...", new String[]{"tourInquiries"}, new Work() {
            public void run() throws Exception {
                CallLeads.sync(CallPopupScreen.this);          // makes the auto lead with call numbers, if not there yet
                String id = CallLeads.p(CallPopupScreen.this).getString("lead_" + phone, "");
                for (JSONObject q : StaffData.get("tourInquiries"))
                    if (phone.equals(StaffData.phone10(StaffData.str(q, "customerPhone")))) { id = StaffData.str(q, "_id"); break; }
                JSONObject f = new JSONObject()
                        .put("customerName", nm.length() > 0 ? nm : name.length() > 0 ? name : "Call " + phone)
                        .put("destination", dest).put("paxAdults", ad).put("paxChildren", kd).put("totalPax", ad + kd)
                        .put("followUpDate", fu).put("source", "Phone Call");
                if (id.length() == 0) {
                    f.put("customerPhone", phone).put("status", "New").put("assignedTo", "Office Staff").put("fromCity", "")
                            .put("preferredDate", "").put("budget", "").put("notes", "")
                            .put("discussionSummary", nt.length() > 0 ? nt : "Office phone call. Lead from popup.");
                    id = StaffWrite.addInquiry(f, who().length() > 0 ? who() : CallLeads.WHO);
                    CallLeads.p(CallPopupScreen.this).edit().putString("lead_" + phone, id).apply();
                    JSONObject local = new JSONObject(f.toString()).put("_id", id).put("createdAt", StaffWrite.isoNow());
                    List<JSONObject> l = StaffData.DATA.get("tourInquiries");
                    if (l != null) l.add(0, local);
                } else {
                    JSONObject typed = new JSONObject();
                    java.util.Iterator<String> it = f.keys();
                    while (it.hasNext()) { String k = it.next(); typed.put(k, Fire.enc(f.get(k))); }
                    typed.put("updatedAt", Fire.s(StaffWrite.isoNow()));
                    StaffWrite.commit(new org.json.JSONArray().put(StaffWrite.update(StaffWrite.PROJECT + "/tourInquiries/" + id, typed, null)));
                    if (nt.length() > 0) StaffWrite.addFollowUp(id, nt, fu, "In Discussion", who().length() > 0 ? who() : CallLeads.WHO);
                    for (JSONObject q : StaffData.get("tourInquiries")) if (id.equals(StaffData.str(q, "_id"))) {
                        java.util.Iterator<String> k2 = f.keys();
                        while (k2.hasNext()) { String k = k2.next(); q.put(k, f.get(k)); }
                    }
                }
                StaffData.saveCache(CallPopupScreen.this);   // the app shows it right away, even if Firebase reads are used up
            }
        }, new Runnable() { public void run() { ui.postDelayed(new Runnable() { public void run() { finish(); } }, 1000); } });
    }

    // ---------------- existing lead ----------------

    void leadView() {
        brand(null);
        headPill("● LEAD · " + StaffData.str(lead, "inquiryNumber"), Px.GREEN, Px.GREEN_SOFT);
        String city = StaffData.str(lead, "fromCity"), dest = shortDest(StaffData.str(lead, "destination"));
        long pax = Math.round(StaffData.num(lead, "totalPax"));
        StringBuilder meta = new StringBuilder();
        if (city.length() > 0) meta.append(cap(city));
        if (pax > 0) meta.append(meta.length() > 0 ? " · " : "").append(pax).append(" pax");
        if (dest.length() > 0) meta.append(meta.length() > 0 ? " · " : "").append(dest);
        String fu = StaffData.str(lead, "followUpDate");
        if (fu.length() >= 10) meta.append(meta.length() > 0 ? " · " : "").append("Follow-up ").append(StaffData.nice(fu));
        big(cap(StaffData.str(lead, "customerName")), meta.toString());
        String last = lastNote(lead);
        if (last.length() > 0) { sheet.addView(new View(this), m(0, 10, 0, 0)); note("Last time: \"" + last + "\""); }
        long calls = Math.round(StaffData.num(lead, "callCount")) + 1;
        long talk = Math.round(StaffData.num(lead, "talkSeconds")) + dur;
        stats(new String[][]{{String.valueOf(calls), "Calls"}, {CallLeads.talk(talk), "Total talk"}, {missed() ? "Missed" : durText(), "This call"}}, missed() ? 2 : -1);
        label(sheet, "Status");
        sheet.addView(chips(StaffWrite.INQUIRY_STATUS, fStatus, new Pick() { public void pick(String v) { fStatus = v; draw(); } }));
        label(sheet, "What was discussed");
        sheet.addView(field("Write a note", fNote, TXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE, new Text() { public void set(String s) { fNote = s; } }));
        label(sheet, "Next follow-up");
        if (fFu.equals("Tomorrow") && fNote.length() == 0) { /* default stays Tomorrow */ }
        sheet.addView(chips(new String[]{"Today", "Tomorrow", "3 days", "Sunday", "7 days"}, fFu, new Pick() { public void pick(String v) { fFu = v; draw(); } }));
        TextView save = cta("Save");
        save.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { saveLead(); } });
        add(save, 16);
        if (missed()) { TextView cb = ghost("Call back"); cb.setOnClickListener(callBack()); add(cb, 8); }
    }

    void saveLead() {
        if (test) { toast("Test popup: nothing was saved"); finish(); return; }
        final String id = StaffData.str(lead, "_id"), nt = fNote.trim(), fu = fuDate(fFu), st = fStatus;
        save("Saving...", new String[]{"tourInquiries"}, new Work() {
            public void run() throws Exception {
                StaffWrite.addFollowUp(id, nt.length() > 0 ? nt : "Call done (" + typeText().toLowerCase(Locale.US) + ", " + durText() + ")", fu, st, who().length() > 0 ? who() : CallLeads.WHO);
                try { CallLeads.sync(CallPopupScreen.this); } catch (Throwable ignored) {}
            }
        }, new Runnable() { public void run() { ui.postDelayed(new Runnable() { public void run() { finish(); } }, 1000); } });
    }

    // ---------------- booked customer ----------------

    void booked() {
        brand(null);
        headPill("● BOOKED · " + StaffData.str(booking, "bookingNumber"), Color.WHITE, Px.DARK);
        String td = StaffData.str(booking, "tourDate");
        long pax = Math.round(StaffData.num(booking, "membersCount"));
        String meta = shortDest(StaffData.str(booking, "destination"));
        if (td.length() >= 10) meta += (meta.length() > 0 ? " · " : "") + StaffData.nice(StaffData.day(td));
        if (pax > 0) meta += " · " + pax + " pax";
        String tc = StaffData.str(booking, "travelClass");
        if (tc.length() > 0) meta += " · " + tc;
        big(cap(StaffData.str(booking, "customerName")), meta);
        final double total = StaffData.num(booking, "totalAmount"), due = StaffData.due(booking), got = Math.max(0, total - due);
        stats(new String[][]{{StaffData.money(total), "Total"}, {StaffData.money(got), "Received"}, {StaffData.money(due), "Due"}}, due > 0 ? 2 : -1);
        if (due > 0 && td.length() >= 10) {
            long d = daysTo(StaffData.day(td));
            if (d >= 0 && d <= 30) note("Tour " + (d == 0 ? "is today" : d == 1 ? "is tomorrow" : "in " + d + " days") + ". Remind them about the due payment.");
        } else if (due <= 0) note("Full payment received.");
        if (due > 0) {
            TextView pay = cta("₹  Take payment");
            pay.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openMain("pay"); } });
            add(pay, 0);
        }
        TextView open = ghost("Open booking"), rc = ghost(missed() ? "Call back" : "Send receipt");
        open.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { openMain("open"); } });
        rc.setOnClickListener(missed() ? callBack() : new View.OnClickListener() { public void onClick(View v) { openMain("receipt"); } });
        two(open, rc);
    }

    /** Opens the full Staff app on this booking. */
    void openMain(String what) {
        if (test) { toast("Test popup"); finish(); return; }
        Intent i = new Intent().setClassName(getPackageName(), "com.sanzaritourism.shell.HostActivity")
                .putExtra("openBooking", StaffData.str(booking, "_id")).putExtra("openWhat", what)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        startActivity(i);
        finish();
    }

    // ---------------- closing ----------------

    void notLead() {
        if (!test) {
            CallPopup.hide(this, phone);
            final String made = CallLeads.p(this).getString("lead_" + phone, "");
            if (made.length() > 0) {   // an auto lead was already made for it: mark it Lost (never deleted)
                new Thread(new Runnable() { public void run() {
                    try { StaffWrite.addFollowUp(made, "Not a lead (office phone)", StaffData.today(), "Lost", CallLeads.WHO); } catch (Throwable ignored) {}
                } }).start();
            }
        }
        toast("This number will not become a lead");
        finish();
    }

    void close() {
        if (!test) {
            final android.content.Context app = getApplicationContext();
            new Thread(new Runnable() { public void run() { try { CallLeads.sync(app); } catch (Throwable ignored) {} } }).start();
        }
        finish();
    }

    @Override
    void start() {}
}
