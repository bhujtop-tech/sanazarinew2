package com.sanzaritourism.app;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * One way cab for drivers: register once (office approves), post one way trips, confirm or refuse
 * seat requests in the app, then run the trip with live location and OTP boarding.
 * Modes (extra "mode"): entry (default), register, post, trip, live.
 */
public class CabDriverScreen extends CabUi {
    String mode;
    JSONObject me;

    @Override
    public void onCreate(Bundle state) {
        mode = getIntent().getStringExtra("mode");
        if (mode == null) mode = "entry";
        root();
        Ga.screen(this, "Cab driver " + mode);
        if ("register".equals(mode)) register(null);
        else if ("post".equals(mode)) post();
        else if ("trip".equals(mode)) trip();
        else if ("live".equals(mode)) live();
        else entry();
    }

    Intent go(String m) { return screenIntent(CabDriverScreen.class).putExtra("mode", m); }

    // =============== entry ===============

    void entry() {
        clear();
        final String phone = Cab.driverPhone(this);
        if (phone.length() != 10) { register(null); return; }
        header(null, "Driver panel", null, 16);
        page.addView(loading("Aapki details aa rahi hain…"));
        final JSONObject[] d = {null};
        bg(new Work() { public void call() throws Exception { d[0] = Cab.driver(phone); } }, new Done() {
            public void done(String err) {
                if (err != null) { clear(); header(null, "Driver panel", null, 16); page.addView(empty("📶", "Load nahi hua", err), U.lpm(CabDriverScreen.this, -1, -2, 14, 14, 14, 0)); return; }
                me = d[0];
                if (me == null) { register(null); return; }
                String st = me.optString("status", "pending");
                if ("approved".equals(st)) home();
                else waiting(st);
            }
        });
    }

    // =============== register / edit ===============

    String photo = "", carPhoto = "", license = "", rc = "";
    int typeIdx = 1;
    boolean ac = true;
    String city = "Bhuj";

    void register(JSONObject existing) {
        clear();
        boolean edit = existing != null;
        header("Free", edit ? "Details badlo" : "Driver registration", edit ? "Office dobara check karega" : "Ek baar register, phir har trip 1 minute me", 52);
        LinearLayout c = overlapCard(38);
        form = c;
        c.addView(steps(0), U.lpm(this, -1, -2, 0, 0, 0, 2));
        if (!edit) {
            TextView already = U.text(this, "Pehle se registered ho? Number se kholo ›", 12, BRAND_GREEN, U.BOLD);
            already.setPadding(dp(2), dp(8), 0, 0);
            already.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { login(); } });
            c.addView(already);
        }
        if (edit) {
            photo = existing.optString("photo"); carPhoto = existing.optString("carPhoto");
            license = existing.optString("license"); rc = existing.optString("rc");
            city = existing.optString("city", "Bhuj");
            ac = existing.optBoolean("ac", true);
            for (int i = 0; i < Cab.TYPES.length; i++) if (Cab.TYPES[i][0].equals(existing.optString("carType"))) typeIdx = i;
        }
        group("Driver");
        LinearLayout[] r1 = two(c);
        final EditText name = input(r1[0], "Poora naam", "Jaise: Imran Khan", edit ? existing.optString("name") : "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        final TextView[] cityTv = new TextView[1];
        cityTv[0] = pickBox(r1[1], "Shehar", city, R.drawable.ic_place, new Runnable() {
            public void run() { pickCity("Aapka shehar", new Pick() { public void pick(String v) { city = v; cityTv[0].setText(v); } }); }
        });
        final EditText mobile = input(c, "Mobile (WhatsApp)", "10 digit", edit ? existing.optString("phone") : Cab.driverPhone(this), InputType.TYPE_CLASS_PHONE);
        if (edit) mobile.setEnabled(false);
        group("Gaadi");
        LinearLayout[] r2 = two(c);
        final EditText model = input(r2[0], "Gaadi model", "Maruti Ertiga", edit ? existing.optString("carModel") : "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        final EditText number = input(r2[1], "Gaadi number", "GJ 12 AB 4521", edit ? existing.optString("carNo") : "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS);
        c.addView(label("Gaadi type"));
        String[][] types = new String[Cab.TYPES.length][];
        for (int i = 0; i < types.length; i++) types[i] = new String[]{Cab.TYPES[i][0], L.f("%s seats", Cab.TYPES[i][1])};
        c.addView(choiceRow(types, typeIdx, new Chose() { public void chose(int i) { typeIdx = i; } }));
        c.addView(label("AC"));
        c.addView(choiceRow(new String[][]{{"❄ AC"}, {"Non AC"}}, ac ? 0 : 1, new Chose() { public void chose(int i) { ac = i == 0; } }));
        final EditText routes = input(c, "Roz kis route pe chalte ho?", "Jaise: Bhuj ⇄ Ahmedabad", edit ? existing.optString("routes") : "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        group("Photos aur documents");
        final LinearLayout docs = U.row(this);
        c.addView(docs, U.lpm(this, -1, -2, 0, 4, 0, 0));
        final LinearLayout docs2 = U.row(this);
        c.addView(docs2, U.lpm(this, -1, -2, 0, 6, 0, 0));
        final Runnable[] paintDocs = new Runnable[1];
        paintDocs[0] = new Runnable() {
            public void run() {
                docs.removeAllViews();
                docs2.removeAllViews();
                docs.addView(docTile("Aapki photo", photo, new ImageDone() { public void done(String r) { photo = r; paintDocs[0].run(); } }), tileLp(0));
                docs.addView(docTile("Gaadi photo", carPhoto, new ImageDone() { public void done(String r) { carPhoto = r; paintDocs[0].run(); } }), tileLp(1));
                docs2.addView(docTile("Driving license", license, new ImageDone() { public void done(String r) { license = r; paintDocs[0].run(); } }), tileLp(0));
                docs2.addView(docTile("RC book", rc, new ImageDone() { public void done(String r) { rc = r; paintDocs[0].run(); } }), tileLp(1));
            }
        };
        paintDocs[0].run();
        final TextView save = U.button(this, edit ? "Save karo" : "Register karo", SAFFRON, Color.WHITE, R.drawable.ic_check);
        c.addView(save, U.lpm(this, -1, -2, 0, 14, 0, 0));
        c.addView(note("Office license aur RC check karke ✓ Verified lagayega. Uske baad aap trip daal sakte ho."));
        save.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                final String p = Fire.phone10(mobile.getText().toString());
                if (name.getText().toString().trim().length() < 2) { name.setError(L.t(CabDriverScreen.this, "Naam likho")); return; }
                if (p.length() != 10) { mobile.setError("10 digit"); return; }
                if (model.getText().toString().trim().length() < 2) { model.setError(L.t(CabDriverScreen.this, "Gaadi model")); return; }
                if (number.getText().toString().trim().length() < 6) { number.setError(L.t(CabDriverScreen.this, "Gaadi number")); return; }
                if (photo.length() == 0 || license.length() == 0) { toast("Apni photo aur driving license ki photo zaroori hai"); return; }
                save.setEnabled(false);
                save.setAlpha(0.6f);
                bg(new Work() {
                    public void call() throws Exception {
                        JSONObject old = Cab.driver(p);
                        JSONObject f = new JSONObject().put("name", name.getText().toString().trim()).put("phone", p).put("city", city)
                                .put("carModel", model.getText().toString().trim()).put("carNo", number.getText().toString().trim().toUpperCase())
                                .put("carType", Cab.TYPES[typeIdx][0]).put("seats", Integer.parseInt(Cab.TYPES[typeIdx][1])).put("ac", ac)
                                .put("routes", routes.getText().toString().trim())
                                .put("photo", photo).put("carPhoto", carPhoto).put("license", license).put("rc", rc);
                        if (old == null) f.put("status", "pending").put("rating", 5.0).put("trips", 0).put("createdAt", new Fire.Ts());
                        Fire.setFields("cabDrivers/" + p, f);
                    }
                }, new Done() {
                    public void done(String err) {
                        save.setEnabled(true);
                        save.setAlpha(1f);
                        if (err != null) { toast(err); return; }
                        Ga.event(CabDriverScreen.this, "cab_driver_register");
                        Cab.saveDriver(CabDriverScreen.this, p);
                        toast("✓ Details save ho gayi");
                        entry();
                    }
                });
            }
        });
    }

    LinearLayout.LayoutParams tileLp(int i) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(92), 1);
        if (i > 0) lp.leftMargin = dp(8);
        return lp;
    }

    View docTile(String name, String ref, final ImageDone done) {
        FrameLayout f = new FrameLayout(this);
        boolean has = ref != null && ref.length() > 0;
        f.setBackground(has ? U.roundStroke(GREEN_SOFT, dp(12), dp(2), BRAND_GREEN) : U.roundStroke(0xFFFBFBFA, dp(12), dp(1), 0xFFD5D9D2));
        if (has) {
            ImageView iv = new ImageView(this);
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            U.clip(iv, dp(11));
            iv.setAlpha(0.35f);
            Img.load(iv, ref, 300);
            f.addView(iv, new FrameLayout.LayoutParams(-1, -1));
        }
        LinearLayout t = U.col(this);
        t.setGravity(Gravity.CENTER);
        TextView ic = U.text(this, has ? "✓" : "＋", 18, has ? BRAND_GREEN : U.MUTED, U.BOLD);
        ic.setGravity(Gravity.CENTER);
        t.addView(ic, new LinearLayout.LayoutParams(-1, -2));
        TextView n = U.text(this, name, 11.5f, U.INK, U.BOLD);
        n.setGravity(Gravity.CENTER);
        t.addView(n, new LinearLayout.LayoutParams(-1, -2));
        TextView s = U.text(this, has ? "Badlo" : "Photo lo", 10, has ? BRAND_GREEN : U.MUTED, U.MEDIUM);
        s.setGravity(Gravity.CENTER);
        t.addView(s, new LinearLayout.LayoutParams(-1, -2));
        f.addView(t, new FrameLayout.LayoutParams(-1, -1));
        f.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pickImage(done); } });
        return f;
    }

    void login() {
        final EditText e = new EditText(this);
        e.setHint(L.t(this, "10 digit mobile"));
        e.setInputType(InputType.TYPE_CLASS_PHONE);
        new android.app.AlertDialog.Builder(getActivity()).setTitle(L.t(this, "Registered mobile number")).setView(e)
                .setPositiveButton("OK", new android.content.DialogInterface.OnClickListener() {
                    public void onClick(android.content.DialogInterface d, int w) {
                        final String p = Fire.phone10(e.getText().toString());
                        if (p.length() != 10) { toast("10 digit number likho"); return; }
                        final JSONObject[] got = {null};
                        bg(new Work() { public void call() throws Exception { got[0] = Cab.driver(p); } }, new Done() {
                            public void done(String err) {
                                if (err != null) { toast(err); return; }
                                if (got[0] == null) { toast("Is number se koi driver registered nahi"); return; }
                                Cab.saveDriver(CabDriverScreen.this, p);
                                entry();
                            }
                        });
                    }
                }).setNegativeButton(L.t(this, "Nahi"), null).show();
    }

    void waiting(String st) {
        clear();
        boolean blocked = "blocked".equals(st);
        header(blocked ? "Band" : "Check ho raha hai", "Driver panel", me.optString("name"), 52);
        LinearLayout c = overlapCard(38);
        c.addView(steps(blocked ? 0 : 1));
        c.addView(empty(blocked ? "⛔" : "⏳", blocked ? "Aapka account band hai" : "Office aapke documents check kar raha hai",
                blocked ? "Sanzari office se baat karo" : "Aam taur pe 24 ghante. ✓ Verified hote hi aap trip daal sakoge."), U.lpm(this, -1, -2, 0, 12, 0, 0));
        c.addView(driverSummary(), U.lpm(this, -1, -2, 0, 10, 0, 0));
        LinearLayout acts = U.row(this);
        acts.setPadding(0, dp(12), 0, 0);
        TextView ref = smallBtn("↻ Dobara check karo", GREEN_SOFT, BRAND_GREEN);
        ref.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { entry(); } });
        acts.addView(ref, new LinearLayout.LayoutParams(0, -2, 1));
        acts.addView(new View(this), new LinearLayout.LayoutParams(dp(8), 1));
        TextView call = smallBtn("💬 Office", 0xFFFFF4E8, SAFFRON);
        call.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { U.whatsapp(CabDriverScreen.this, U.WA_OFFICE, "One way cab driver registration: " + me.optString("name") + " " + me.optString("phone")); }
        });
        acts.addView(call, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(acts);
        TextView edit = U.text(this, "Details badlo ›", 12.5f, BRAND_GREEN, U.BOLD);
        edit.setGravity(Gravity.CENTER);
        edit.setPadding(0, dp(14), 0, 0);
        edit.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { register(me); } });
        page.addView(edit);
    }

    View driverSummary() {
        LinearLayout sum = U.row(this);
        sum.setGravity(Gravity.CENTER_VERTICAL);
        sum.setBackground(U.round(GREEN_SOFT, dp(14)));
        sum.setPadding(dp(10), dp(8), dp(12), dp(8));
        sum.addView(avatar(me.optString("photo"), me.optString("phone"), 34));
        LinearLayout st2 = U.col(this);
        st2.setPadding(dp(10), 0, 0, 0);
        LinearLayout nm = U.row(this);
        nm.setGravity(Gravity.CENTER_VERTICAL);
        nm.addView(U.text(this, me.optString("name"), 13.5f, U.INK, U.BOLD));
        if ("approved".equals(me.optString("status"))) nm.addView(tag("✓ Verified", BRAND_GREEN, Color.WHITE), U.lpm(this, -2, -2, 6, 0, 0, 0));
        st2.addView(nm);
        st2.addView(U.text(this, me.optString("carModel") + " · " + me.optString("carNo") + " · " + me.optInt("seats", 6) + " " + L.t(this, "seats")
                + ("approved".equals(me.optString("status")) ? " · ★ " + String.format(java.util.Locale.US, "%.1f", me.optDouble("rating", 5)) : ""), 11, INK2, U.MEDIUM));
        sum.addView(st2, new LinearLayout.LayoutParams(0, -2, 1));
        return sum;
    }

    // =============== home ===============

    void home() {
        clear();
        header("✓ Verified", "Driver panel", "Trip daalo, bookings confirm karo", 52);
        LinearLayout c = overlapCard(38);
        c.addView(driverSummary());
        TextView edit = U.text(this, "Details badlo", 12, BRAND_GREEN, U.BOLD);
        edit.setPadding(dp(2), dp(8), 0, 0);
        edit.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { register(me); } });
        c.addView(edit);
        TextView post = U.button(this, "Nayi trip daalo", SAFFRON, Color.WHITE, R.drawable.ic_send);
        post.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { startActivity(go("post")); } });
        c.addView(post, U.lpm(this, -1, -2, 0, 12, 0, 0));
        sectionTitle("Meri trips", null);
        final LinearLayout box = U.col(this);
        page.addView(box);
        box.addView(loading("Trips aa rahi hain…"));
        final List<Cab.Trip>[] ts = new List[]{null};
        final Map<String, int[]> counts = new HashMap<String, int[]>();
        bg(new Work() {
            public void call() throws Exception {
                ts[0] = Cab.driverTrips(me.optString("phone"));
                for (Cab.Booking b : Cab.bookings()) {
                    int[] k = counts.get(b.tripId);
                    if (k == null) counts.put(b.tripId, k = new int[2]);
                    if ("requested".equals(b.status)) k[0]++;
                    if ("confirmed".equals(b.status) || "boarded".equals(b.status)) k[1]++;
                }
            }
        }, new Done() {
            public void done(String err) {
                box.removeAllViews();
                if (err != null) { box.addView(empty("📶", "Load nahi hua", err), U.lpm(CabDriverScreen.this, -1, -2, 14, 0, 14, 0)); return; }
                if (ts[0].isEmpty()) { box.addView(empty("🛣️", "Abhi koi trip nahi", "'Nayi trip daalo' dabao. Trip turant customers ko dikhegi."), U.lpm(CabDriverScreen.this, -1, -2, 14, 0, 14, 0)); return; }
                for (final Cab.Trip t : ts[0]) {
                    int[] k = counts.get(t.id);
                    box.addView(tripRow(t, k == null ? 0 : k[0], k == null ? 0 : k[1]), U.lpm(CabDriverScreen.this, -1, -2, 14, 0, 14, 8));
                }
            }
        });
    }

    View tripRow(final Cab.Trip t, int req, int conf) {
        LinearLayout r = U.col(this);
        r.setBackground(U.ripple(U.round(Color.WHITE, dp(16)), 0x11035E43));
        U.soft(r);
        r.setPadding(dp(14), dp(10), dp(14), dp(10));
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.addView(U.text(this, t.from + " → " + t.to, 14, U.INK, U.BOLD), new LinearLayout.LayoutParams(0, -2, 1));
        if ("started".equals(t.status)) top.addView(tag("● Live", 0xFFFDECEC, RED));
        else if ("done".equals(t.status)) top.addView(tag("Poori", FIELD, U.MUTED));
        else if (req > 0) top.addView(tag(L.f("%d naye request", req), 0xFFFFF1E2, 0xFFB45309));
        else top.addView(tag("Open", GREEN_SOFT, BRAND_GREEN));
        r.addView(top);
        r.addView(U.text(this, Cab.dateLabel(t.date) + " · " + Cab.time12(t.time) + " · " + Cab.rs(t.price) + "/seat · " + L.f("%d confirmed", conf), 11.5f, U.MUTED, U.MEDIUM));
        r.addView(seatStrip(t), U.lpm(this, -1, -2, 0, 8, 0, 0));
        r.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { startActivity(go("started".equals(t.status) ? "live" : "trip").putExtra("trip", t.id)); }
        });
        return r;
    }

    @Override
    public void onResume() {
        if ("entry".equals(mode) && me != null && "approved".equals(me.optString("status"))) home();
        if ("trip".equals(mode) && trip != null) loadTrip();
    }

    // =============== post a trip ===============

    String pFrom = "", pTo = "", pDate = Cab.plusDays(1), pTime = "", pArrive = "";
    int pSeats = 0;

    void post() {
        clear();
        header("Driver", "Nayi trip daalo", "Trip turant customers ko dikhegi", 52);
        final LinearLayout c = overlapCard(38);
        c.addView(loading("…"));
        final JSONObject[] d = {null};
        bg(new Work() { public void call() throws Exception { d[0] = Cab.driver(Cab.driverPhone(CabDriverScreen.this)); } }, new Done() {
            public void done(String err) {
                c.removeAllViews();
                me = d[0];
                if (err != null || me == null || !"approved".equals(me.optString("status"))) { c.addView(empty("⏳", "Pehle office approval", "Approve hote hi trip daal sakoge")); return; }
                fillPost(c);
            }
        });
    }

    void fillPost(LinearLayout c) {
        form = c;
        c.addView(steps(2), U.lpm(this, -1, -2, 0, 0, 0, 10));
        c.addView(driverSummary());
        String home = me.optString("city", "");
        if (pFrom.length() == 0) pFrom = home;
        group("Route");
        c.addView(routeBlock(pFrom, pTo, new Runnable() {
            public void run() { pickCity("Kahan se?", new Pick() { public void pick(String v) { pFrom = v; setPlace(fromTv, v); } }); }
        }, new Runnable() {
            public void run() { pickCity("Kahan tak?", new Pick() { public void pick(String v) { pTo = v; setPlace(toTv, v); } }); }
        }, new Runnable() {
            public void run() { String t = pFrom; pFrom = pTo; pTo = t; fromTv.setText(pFrom.length() == 0 ? L.t(CabDriverScreen.this, "Kahan se?") : pFrom); toTv.setText(pTo.length() == 0 ? L.t(CabDriverScreen.this, "Kahan tak?") : pTo); }
        }), U.lpm(this, -1, -2, 0, 4, 0, 0));
        LinearLayout[] r1 = two(c);
        final TextView[] dateTv = new TextView[1], timeTv = new TextView[1], arrTv = new TextView[1];
        dateTv[0] = pickBox(r1[0], "Date", Cab.dateLabel(pDate), R.drawable.ic_calendar, new Runnable() {
            public void run() { pickDate(pDate, new Pick() { public void pick(String v) { pDate = v; dateTv[0].setText(Cab.dateLabel(v)); } }); }
        });
        timeTv[0] = pickBox(r1[1], "Nikalne ka time", pTime.length() == 0 ? L.t(this, "Chuno") : Cab.time12(pTime), 0, new Runnable() {
            public void run() { pickTime(pTime, new Pick() { public void pick(String v) { pTime = v; timeTv[0].setText(Cab.time12(v)); } }); }
        });
        LinearLayout[] r2 = two(c);
        arrTv[0] = pickBox(r2[0], "Pahunchne ka time", pArrive.length() == 0 ? L.t(this, "Andaaza") : Cab.time12(pArrive), 0, new Runnable() {
            public void run() { pickTime(pArrive.length() == 0 ? pTime : pArrive, new Pick() { public void pick(String v) { pArrive = v; arrTv[0].setText(Cab.time12(v)); } }); }
        });
        final EditText bags = input(r2[1], "Bags", "4", "4", InputType.TYPE_CLASS_NUMBER);
        LinearLayout[] r3 = two(c);
        final EditText pickup = input(r3[0], "Pickup point", "Jaise: Paldi char rasta", "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        final EditText via = input(r3[1], "Raste me", "Bavla, Malia", "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        final int total = me.optInt("seats", 6);
        if (pSeats == 0 || pSeats > total) pSeats = Math.min(4, total);
        c.addView(label("Kitni seats khali hain?"));
        final LinearLayout seats = U.row(this);
        c.addView(seats);
        final Runnable[] paint = new Runnable[1];
        paint[0] = new Runnable() {
            public void run() {
                seats.removeAllViews();
                for (int i = 1; i <= total; i++) {
                    final int k = i;
                    TextView t = U.text(CabDriverScreen.this, String.valueOf(i), 14, i == pSeats ? BRAND_GREEN : INK2, U.BOLD);
                    t.setGravity(Gravity.CENTER);
                    t.setBackground(i == pSeats ? U.roundStroke(GREEN_SOFT, dp(10), dp(2), BRAND_GREEN) : U.roundStroke(FIELD, dp(10), dp(1), LINE));
                    t.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pSeats = k; paint[0].run(); } });
                    LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(36), 1);
                    if (i > 1) lp.leftMargin = dp(5);
                    seats.addView(t, lp);
                }
            }
        };
        paint[0].run();
        LinearLayout[] r4 = two(c);
        final EditText price = input(r4[0], "Ek seat ka daam (₹)", "900", "", InputType.TYPE_CLASS_NUMBER);
        final EditText priceFull = input(r4[1], "Poori cab (₹, optional)", "3800", "", InputType.TYPE_CLASS_NUMBER);
        final TextView postBtn = U.button(this, "Trip post karo", SAFFRON, Color.WHITE, R.drawable.ic_send);
        c.addView(postBtn, U.lpm(this, -1, -2, 0, 14, 0, 0));
        c.addView(note("Seat bhar jaye to request me 'Mana karo' dabao. Trip ke din 'Trip shuru karo' dabana, savari ko gaadi live dikhegi."));
        postBtn.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (pFrom.length() == 0 || pTo.length() == 0 || pFrom.equalsIgnoreCase(pTo)) { toast("Kahan se aur kahan tak chuno"); return; }
                if (pTime.length() == 0) { toast("Nikalne ka time chuno"); return; }
                final int pr = num(price), pf = num(priceFull), bg = Math.max(0, num(bags));
                if (pr < 50) { price.setError(L.t(CabDriverScreen.this, "Seat ka daam likho")); return; }
                if (pickup.getText().toString().trim().length() < 2) { pickup.setError(L.t(CabDriverScreen.this, "Pickup point likho")); return; }
                StringBuilder taken = new StringBuilder();
                for (int s = pSeats + 1; s <= total; s++) { if (taken.length() > 0) taken.append(","); taken.append(s); }
                final JSONObject f = new JSONObject();
                try {
                    f.put("driverId", me.optString("phone")).put("driverName", me.optString("name")).put("driverPhoto", me.optString("photo"))
                            .put("driverRating", me.optDouble("rating", 5)).put("driverTrips", me.optInt("trips", 0))
                            .put("carModel", me.optString("carModel")).put("carNo", me.optString("carNo")).put("carType", me.optString("carType", "SUV"))
                            .put("ac", me.optBoolean("ac", true)).put("seats", total)
                            .put("from", pFrom).put("to", pTo).put("date", pDate).put("time", pTime).put("arrive", pArrive)
                            .put("pickup", pickup.getText().toString().trim()).put("via", via.getText().toString().trim())
                            .put("price", pr).put("priceFull", pf).put("bags", bg)
                            .put("taken", taken.toString()).put("held", "").put("status", "open");
                } catch (Exception ignored) {}
                postBtn.setEnabled(false);
                postBtn.setAlpha(0.6f);
                final String[] id = {null};
                bg(new Work() { public void call() throws Exception { id[0] = Fire.addDoc("cabTrips", f); } }, new Done() {
                    public void done(String err) {
                        postBtn.setEnabled(true);
                        postBtn.setAlpha(1f);
                        if (err != null) { toast(err); return; }
                        Ga.event(CabDriverScreen.this, "cab_trip_post");
                        toast("✓ Trip live ho gayi");
                        startActivity(go("trip").putExtra("trip", id[0]));
                        finish();
                    }
                });
            }
        });
    }

    static int num(EditText e) {
        try { return Integer.parseInt(e.getText().toString().replaceAll("[^0-9]", "")); } catch (Exception x) { return 0; }
    }

    // =============== one trip: requests ===============

    Cab.Trip trip;
    List<Cab.Booking> books = new ArrayList<Cab.Booking>();
    final Runnable poll = new Runnable() { public void run() { loadTrip(); } };

    void trip() {
        clear();
        header(null, "Trip", null, 16);
        page.addView(loading("Trip khul rahi hai…"));
        loadTrip();
    }

    void loadTrip() {
        final String id = getIntent().getStringExtra("trip");
        final Cab.Trip[] t = {null};
        final List<Cab.Booking>[] b = new List[]{null};
        bg(new Work() { public void call() throws Exception { t[0] = Cab.tripById(id); b[0] = Cab.tripBookings(id); } }, new Done() {
            public void done(String err) {
                if (err == null && t[0] != null) { trip = t[0]; books = b[0]; if ("live".equals(mode)) paintLive(); else paintTrip(); }
                else if (trip == null) { clear(); header(null, "Trip", null, 16); page.addView(empty("📶", "Trip load nahi hui", err), U.lpm(CabDriverScreen.this, -1, -2, 14, 14, 14, 0)); }
                ui.removeCallbacks(poll);
                ui.postDelayed(poll, "live".equals(mode) ? 30000 : 20000);
            }
        });
    }

    void paintTrip() {
        int y = scroll.getScrollY();
        clear();
        final Cab.Trip t = trip;
        int reqSeats = 0, confSeats = 0, reqN = 0;
        for (Cab.Booking b : books) {
            if ("requested".equals(b.status)) { reqSeats += b.seats.size(); reqN++; }
            if ("confirmed".equals(b.status) || "boarded".equals(b.status)) confSeats += b.seats.size();
        }
        header(reqN > 0 ? L.f("%d naye", reqN) : null, t.from + " → " + t.to, Cab.dateLabel(t.date) + " · " + Cab.time12(t.time) + " · " + t.carModel, 16);
        LinearLayout sum = U.row(this);
        sum.setPadding(dp(14), dp(12), dp(14), dp(2));
        String[][] ss = {{String.valueOf(t.seats), "Kul seats"}, {String.valueOf(confSeats), "Confirmed"}, {String.valueOf(reqSeats), "Request"}, {String.valueOf(t.left()), "Khali"}};
        for (int i = 0; i < ss.length; i++) {
            LinearLayout b = U.col(this);
            b.setGravity(Gravity.CENTER);
            b.setBackground(U.round(i == 2 && reqSeats > 0 ? 0xFFFFF1E2 : Color.WHITE, dp(14)));
            U.soft(b);
            b.setPadding(0, dp(8), 0, dp(8));
            TextView a = U.text(this, ss[i][0], 18, i == 2 ? SAFFRON : i == 1 ? BRAND_GREEN : U.INK, U.BOLD);
            a.setGravity(Gravity.CENTER);
            b.addView(a, new LinearLayout.LayoutParams(-1, -2));
            TextView l = U.text(this, ss[i][1], 10.5f, U.MUTED, U.BOLD);
            l.setGravity(Gravity.CENTER);
            b.addView(l, new LinearLayout.LayoutParams(-1, -2));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.leftMargin = dp(6);
            sum.addView(b, lp);
        }
        page.addView(sum);
        page.addView(seatStrip(t), U.lpm(this, -1, -2, 14, 10, 14, 0));

        sectionTitle("Naye requests", reqN > 0 ? "Jaldi jawab do" : null);
        int shown = 0;
        for (final Cab.Booking b : books) {
            if (!"requested".equals(b.status)) continue;
            shown++;
            LinearLayout c = card();
            c.addView(personRow(b, 0xFF2563EB));
            LinearLayout acts = U.row(this);
            acts.setPadding(0, dp(10), 0, 0);
            TextView no = smallBtn("✕  Mana karo", 0xFFFDECEC, RED);
            acts.addView(no, new LinearLayout.LayoutParams(0, -2, 1));
            TextView yes = smallBtn("✓  Confirm karo", BRAND_GREEN, Color.WHITE);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1.4f);
            lp.leftMargin = dp(8);
            acts.addView(yes, lp);
            c.addView(acts);
            no.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    ask("Request mana karein?", L.f("%s ki seats wapas khali ho jayengi.", b.name), "Haan, mana", new Runnable() {
                        public void run() { act(new Work() { public void call() throws Exception { Cab.reject(b); } }, "Request mana kar di"); }
                    });
                }
            });
            yes.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { act(new Work() { public void call() throws Exception { Cab.confirm(b); } }, "✓ Booking confirm. Customer ko dikh gaya."); }
            });
        }
        if (shown == 0) page.addView(empty("📭", "Koi naya request nahi", "Customer book karega to yahan aayega"), U.lpm(this, -1, -2, 14, 0, 14, 0));

        sectionTitle("Confirmed savari", confSeats + " " + L.t(this, "seats"));
        int cs = 0;
        LinearLayout cc = null;
        for (final Cab.Booking b : books) {
            if (!("confirmed".equals(b.status) || "boarded".equals(b.status))) continue;
            if (cc == null) cc = card();
            if (cs++ > 0) { View sp = new View(this); sp.setBackgroundColor(0xFFF0F2EE); cc.addView(sp, U.lpm(this, -1, 1, 0, 8, 0, 8)); }
            cc.addView(personRow(b, BRAND_GREEN));
        }
        if (cs == 0) page.addView(note("Abhi koi confirmed savari nahi"));
        if ("open".equals(t.status)) {
            TextView start = U.button(this, "Trip shuru karo · live location on", SAFFRON, Color.WHITE, R.drawable.ic_car);
            start.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    ask("Trip shuru karein?", "Confirmed savari ko aapki gaadi map pe live dikhegi.", "Haan, shuru", new Runnable() {
                        public void run() {
                            bg(new Work() { public void call() throws Exception { Cab.setTrip(t.id, new JSONObject().put("status", "started")); } }, new Done() {
                                public void done(String err) {
                                    if (err != null) { toast(err); return; }
                                    startActivity(go("live").putExtra("trip", t.id));
                                    finish();
                                }
                            });
                        }
                    });
                }
            });
            page.addView(start, U.lpm(this, -1, -2, 14, 14, 14, 0));
            if (confSeats == 0) {
                TextView cancel = U.text(this, "Trip cancel karo", 12.5f, RED, U.BOLD);
                cancel.setGravity(Gravity.CENTER);
                cancel.setPadding(0, dp(14), 0, 0);
                cancel.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        ask("Trip cancel karein?", "Trip list se hat jayegi. Pending requests mana ho jayengi.", "Haan, cancel", new Runnable() {
                            public void run() {
                                act(new Work() {
                                    public void call() throws Exception {
                                        for (Cab.Booking b : books) if ("requested".equals(b.status)) Cab.setBooking(b.id, "rejected");
                                        Cab.setTrip(t.id, new JSONObject().put("status", "cancelled").put("held", ""));
                                    }
                                }, "Trip cancel ho gayi");
                            }
                        });
                    }
                });
                page.addView(cancel);
            }
        } else if ("started".equals(t.status)) {
            TextView live = U.button(this, "Live trip kholo", SAFFRON, Color.WHITE, R.drawable.ic_car);
            live.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { startActivity(go("live").putExtra("trip", t.id)); } });
            page.addView(live, U.lpm(this, -1, -2, 14, 14, 14, 0));
        }
        final int sy = y;
        scroll.post(new Runnable() { public void run() { scroll.scrollTo(0, sy); } });
    }

    View personRow(final Cab.Booking b, int color) {
        LinearLayout top = U.row(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        TextView av = U.text(this, b.name.length() > 0 ? b.name.substring(0, 1).toUpperCase() : "?", 13, Color.WHITE, U.BOLD);
        av.setGravity(Gravity.CENTER);
        av.setBackground(U.round(color, dp(16)));
        top.addView(av, new LinearLayout.LayoutParams(dp(32), dp(32)));
        LinearLayout nm = U.col(this);
        nm.setPadding(dp(10), 0, 0, 0);
        nm.addView(U.text(this, b.name + " · " + (b.full ? L.t(this, "Poori cab") : L.t(this, "Seat") + " " + Cab.join(b.seats).replace(",", ", ")), 13.5f, U.INK, U.BOLD));
        TextView pk = U.text(this, (b.lat != 0 ? "📍 " : "") + b.pickup + ("boarded".equals(b.status) ? " · ✓ " + L.t(this, "Baith gaye") : ""), 11.5f, b.lat != 0 ? 0xFF2563EB : U.MUTED, U.MEDIUM);
        nm.addView(pk);
        if (b.lat != 0) pk.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:" + b.lat + "," + b.lng + "?q=" + b.lat + "," + b.lng + "(" + Uri.encode(b.name) + ")"))); } catch (Exception ignored) {}
            }
        });
        top.addView(nm, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout pr = U.col(this);
        pr.setGravity(Gravity.END);
        pr.addView(U.text(this, Cab.rs(b.amount), 15, BRAND_GREEN, U.BOLD));
        pr.addView(U.text(this, "cash".equals(b.pay) ? L.t(this, "Cash/UPI lena") : L.t(this, "Online (test)"), 10, U.MUTED, U.MEDIUM));
        top.addView(pr);
        if ("confirmed".equals(b.status) || "boarded".equals(b.status)) {
            TextView wa = U.text(this, "💬", 15, Color.WHITE, U.BOLD);
            wa.setGravity(Gravity.CENTER);
            wa.setBackground(U.ripple(U.round(U.WA, dp(15)), 0x33000000));
            wa.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { U.whatsapp(CabDriverScreen.this, "91" + Fire.phone10(b.phone), "Sanzari cab: " + b.from + " → " + b.to + ", " + Cab.time12(b.time) + ". Pickup: " + b.pickup); }
            });
            top.addView(wa, U.lpm(this, dp(30), dp(30), 8, 0, 0, 0));
        }
        return top;
    }

    void act(Work w, final String ok) {
        bg(w, new Done() { public void done(String err) { toast(err != null ? err : ok); loadTrip(); } });
    }

    // =============== live trip ===============

    LocationManager lm;
    LocationListener listener;
    Location last;
    long lastPush;
    String pushInfo = "";
    CabMap map;

    void live() {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        clear();
        header("● Live", "Trip chal rahi hai", null, 16);
        page.addView(loading("…"));
        startLocation();
        loadTrip();
    }

    @SuppressWarnings("MissingPermission")
    void startLocation() {
        if (!locDeclared() || listener != null) return;
        if (!locGranted()) { askLoc(); return; }
        lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        listener = new LocationListener() {
            public void onLocationChanged(Location l) { onLoc(l); }
            public void onStatusChanged(String p, int s, Bundle e) {}
            public void onProviderEnabled(String p) {}
            public void onProviderDisabled(String p) {}
        };
        try {
            for (String p : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER})
                if (lm.getAllProviders().contains(p)) lm.requestLocationUpdates(p, 10000, 25, listener);
        } catch (Exception e) { toast(L.t(this, "Location shuru nahi hui: ") + e.getMessage()); }
        Location l = lastLocation();
        if (l != null) onLoc(l);
    }

    void onLoc(final Location l) {
        if (last != null && l.getAccuracy() > 200 && last.getAccuracy() < l.getAccuracy() && l.getTime() - last.getTime() < 60000) return;
        last = l;
        if (map != null) { map.setCar(l.getLatitude(), l.getLongitude(), L.t(this, "Aap yahan ho")); }
        if (trip == null || System.currentTimeMillis() - lastPush < 20000) return;
        lastPush = System.currentTimeMillis();
        new Thread(new Runnable() {
            public void run() {
                try {
                    Cab.pushLive(trip.id, l.getLatitude(), l.getLongitude(), l.getSpeed(), l.getAccuracy());
                    pushInfo = "ok";
                } catch (Exception e) { pushInfo = String.valueOf(e.getMessage()); }
            }
        }).start();
    }

    void stopLocation() {
        try { if (lm != null && listener != null) lm.removeUpdates(listener); } catch (Exception ignored) {}
        listener = null;
    }

    void paintLive() {
        int y = scroll.getScrollY();
        clear();
        final Cab.Trip t = trip;
        if (!"started".equals(t.status)) { stopLocation(); paintTrip(); return; }
        int n = 0;
        for (Cab.Booking b : books) if ("confirmed".equals(b.status) || "boarded".equals(b.status)) n++;
        header("● Live", "Trip chal rahi hai", t.from + " → " + t.to + " · " + L.f("%d savari", n), 16);
        if (!locDeclared()) page.addView(updateCard(), U.lpm(this, -1, -2, 14, 12, 14, 0));
        FrameLayout mf = new FrameLayout(this);
        mf.setBackground(U.round(FIELD, dp(16)));
        mf.setClipToOutline(true);
        map = new CabMap(this);
        if (last != null) map.setCar(last.getLatitude(), last.getLongitude(), L.t(this, "Aap yahan ho"));
        for (Cab.Booking b : books) if ("confirmed".equals(b.status) && b.lat != 0) { map.setPin(b.lat, b.lng, b.name); break; }
        mf.addView(map, new FrameLayout.LayoutParams(-1, dp(210)));
        if (last == null) {
            TextView w = U.text(this, locDeclared() ? (locGranted() ? "GPS dhoondh raha hai…" : "Location permission do") : "Location ke liye app update karo", 12.5f, INK2, U.BOLD);
            w.setGravity(Gravity.CENTER);
            w.setBackground(U.round(0xEEFFFFFF, dp(10)));
            w.setPadding(dp(10), dp(6), dp(10), dp(6));
            FrameLayout.LayoutParams wl = new FrameLayout.LayoutParams(-2, -2);
            wl.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
            wl.topMargin = dp(12);
            mf.addView(w, wl);
            if (locDeclared() && !locGranted()) w.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { askLoc(); } });
        }
        page.addView(mf, U.lpm(this, -1, -2, 14, 12, 14, 0));
        LinearLayout sh = U.row(this);
        sh.setGravity(Gravity.CENTER_VERTICAL);
        boolean on = listener != null;
        sh.setBackground(U.round(on ? GREEN_SOFT : 0xFFFDECEC, dp(14)));
        sh.setPadding(dp(12), dp(10), dp(12), dp(10));
        LinearLayout tx = U.col(this);
        tx.addView(U.text(this, on ? "📡 Live location ON" : "📡 Live location OFF", 13.5f, on ? BRAND_GREEN : RED, U.BOLD));
        tx.addView(U.text(this, on ? (pushInfo.length() > 0 && !"ok".equals(pushInfo) ? L.t(this, "Bhejne me dikkat: ") + pushInfo : L.t(this, "Har 20 second update · ye screen khuli rakho"))
                : L.t(this, "Permission do aur GPS on karo"), 11, INK2, U.MEDIUM));
        sh.addView(tx, new LinearLayout.LayoutParams(0, -2, 1));
        if (!on && locDeclared()) {
            TextView b = smallBtn("On karo", RED, Color.WHITE);
            b.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { startLocation(); paintLive(); } });
            sh.addView(b);
        }
        page.addView(sh, U.lpm(this, -1, -2, 14, 10, 14, 0));

        sectionTitle("Pickup list", null);
        int shown = 0;
        for (final Cab.Booking b : books) {
            if (!("confirmed".equals(b.status) || "boarded".equals(b.status))) continue;
            shown++;
            LinearLayout c = card();
            LinearLayout r = U.row(this);
            r.setGravity(Gravity.CENTER_VERTICAL);
            r.addView(personRow(b, "boarded".equals(b.status) ? BRAND_GREEN : 0xFF2563EB), new LinearLayout.LayoutParams(0, -2, 1));
            c.addView(r);
            if ("confirmed".equals(b.status)) {
                TextView otp = smallBtn("OTP daalo · baith gaye", SAFFRON, Color.WHITE);
                otp.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { otpDialog(b); } });
                c.addView(otp, U.lpm(this, -1, -2, 0, 10, 0, 0));
            }
        }
        if (shown == 0) page.addView(note("Is trip me koi confirmed savari nahi"));
        TextView end = U.button(this, t.to + " " + L.t(this, "pahunch gaye · Trip khatam"), BRAND_GREEN, Color.WHITE, R.drawable.ic_check);
        end.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                ask("Trip khatam karein?", "Live location band ho jayegi aur savari ko 'Safar poora' dikhega.", "Haan, khatam", new Runnable() {
                    public void run() {
                        bg(new Work() {
                            public void call() throws Exception {
                                for (Cab.Booking b : books) if ("boarded".equals(b.status) || "confirmed".equals(b.status)) Cab.setBooking(b.id, "done");
                                for (Cab.Booking b : books) if ("requested".equals(b.status)) Cab.setBooking(b.id, "rejected");
                                Cab.setTrip(t.id, new JSONObject().put("status", "done"));
                                JSONObject d = Cab.driver(t.driverId);
                                if (d != null) Fire.setFields("cabDrivers/" + t.driverId, new JSONObject().put("trips", d.optInt("trips", 0) + 1));
                            }
                        }, new Done() {
                            public void done(String err) {
                                if (err != null) { toast(err); return; }
                                stopLocation();
                                toast("✓ Trip poori hui. Shukriya!");
                                finish();
                            }
                        });
                    }
                });
            }
        });
        page.addView(end, U.lpm(this, -1, -2, 14, 10, 14, 0));
        final int sy = y;
        scroll.post(new Runnable() { public void run() { scroll.scrollTo(0, sy); } });
    }

    void otpDialog(final Cab.Booking b) {
        final EditText e = new EditText(this);
        e.setHint("4 digit OTP");
        e.setInputType(InputType.TYPE_CLASS_NUMBER);
        new android.app.AlertDialog.Builder(getActivity()).setTitle(b.name + ": OTP").setMessage(L.t(this, "Savari ke app me dikha OTP daalo")).setView(e)
                .setPositiveButton("OK", new android.content.DialogInterface.OnClickListener() {
                    public void onClick(android.content.DialogInterface d, int w) {
                        if (!e.getText().toString().trim().equals(b.otp)) { toast("OTP galat hai"); return; }
                        bg(new Work() { public void call() throws Exception { Cab.setBooking(b.id, "boarded"); } }, new Done() {
                            public void done(String err) { toast(err != null ? err : L.f("✓ %s baith gaye", b.name)); loadTrip(); }
                        });
                    }
                }).setNegativeButton(L.t(this, "Nahi"), null).show();
    }

    @Override public void onPause() { if (!"live".equals(mode)) ui.removeCallbacks(poll); }

    @Override
    public void onDestroy() {
        stopLocation();
        super.onDestroy();
    }
}
