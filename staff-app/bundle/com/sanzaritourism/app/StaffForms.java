package com.sanzaritourism.app;

import android.graphics.Color;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Create screens: new booking (same rules as the Accounts app's Add Booking), new inquiry, and
 * "Payment lo" (pick a booking, then the payment keypad). Only adds data, never deletes.
 */
abstract class StaffForms extends StaffPages {

    // ---------------- small form kit ----------------

    interface Text { void set(String v); }

    EditText field(String hint, String value, int type, final Text out) {
        EditText e = new EditText(this);
        e.setHint(hint);
        e.setText(value == null ? "" : value);
        e.setInputType(type);
        e.setTypeface(Px.REG);
        e.setTextSize(15);
        e.setTextColor(Px.INK);
        e.setHintTextColor(Px.INK3);
        e.setSingleLine((type & InputType.TYPE_TEXT_FLAG_MULTI_LINE) == 0);
        e.setBackground(Px.stroke(Color.WHITE, dp(14), dp(1), Px.LINE2));
        e.setPadding(dp(16), dp(12), dp(16), dp(12));
        e.setMinHeight(dp(48));
        e.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable s) { out.set(s.toString()); }
        });
        return e;
    }

    void label(LinearLayout col, String s) { col.addView(sec(s), m(0, 16, 0, 8)); }

    static final int TXT = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS;
    static final int NUM = InputType.TYPE_CLASS_NUMBER;
    static final int PHONE = InputType.TYPE_CLASS_PHONE;

    /** Stepper: − value + */
    View stepper(String title, String sub, final int value, final int min, final Text out) {
        LinearLayout r = U.row(this);
        r.setPadding(0, dp(8), 0, dp(8));
        LinearLayout t = U.col(this);
        t.addView(b15(title));
        if (sub != null) t.addView(s12(sub));
        r.addView(t, w(1));
        FrameLayout minus = roundBtn("minus", false, new View.OnClickListener() { public void onClick(View v) { if (value > min) out.set(String.valueOf(value - 1)); } });
        r.addView(minus);
        TextView n = tx(String.valueOf(value), 17, Px.INK, Px.SEMI);
        n.setGravity(Gravity.CENTER);
        r.addView(n, new LinearLayout.LayoutParams(dp(44), -2));
        r.addView(roundBtn("plus", true, new View.OnClickListener() { public void onClick(View v) { out.set(String.valueOf(value + 1)); } }));
        return r;
    }

    // ---------------- new booking ----------------

    /** Form state survives redraws (chips) while the form is open. */
    static class Pax { String name = "", age = "30", gender = "Male"; Pax(String n, String a, String g) { name = n; age = a; gender = g; } }

    String nbType, nbBatch, nbDest, nbDate, nbName, nbPhone, nbCity, nbClass, nbCat, nbTotal, nbAdv, nbMode, nbWallet, nbNotes;
    int nbCouples;
    boolean nbManual;
    List<Pax> nbPax;
    double[] pricing;

    void resetBooking(JSONObject batch) {
        nbType = "Group Tour"; nbBatch = batch == null ? "" : StaffData.str(batch, "_id");
        nbDest = batch == null ? "Kashmir" : shortDest(StaffData.str(batch, "destination"));
        nbDate = batch == null ? "" : StaffData.str(batch, "departureDate");
        nbName = ""; nbPhone = ""; nbCity = "Bhuj"; nbClass = "AC Train"; nbCat = "Deluxe";
        nbTotal = ""; nbAdv = ""; nbMode = "UPI"; nbWallet = null; nbNotes = "";
        nbCouples = 0; nbManual = false;
        nbPax = new ArrayList<Pax>();
        nbPax.add(new Pax("", "30", "Male"));
    }

    static boolean kid(String age) {
        try { double a = Double.parseDouble(age.trim()); return a >= 0 && a < 12; } catch (Exception e) { return false; }
    }

    /** Same as calculatedTotal in AddTourBookingModal. */
    double autoTotal() {
        double[] p = pricing != null ? pricing : new double[]{13999, 15999, 3000, 50, 75};
        double base = "Sleeper Train".equals(nbClass) ? p[0] : p[1];
        double t = 0;
        int eligible = 0;
        for (Pax x : nbPax) {
            double a = 30;
            try { a = Double.parseDouble(x.age.trim()); } catch (Exception ignored) {}
            if (a >= 8 || x.age.trim().length() == 0) eligible++;
            if (!kid(x.age)) t += base;
            else if (a < 5) t += 0;
            else if (a <= 7) t += Math.round(base * p[3] / 100);
            else t += Math.round(base * p[4] / 100);
        }
        double room = eligible >= 4 ? 0 : eligible == 3 ? Math.round(p[2] / 2) : p[2];
        return t + nbCouples * room;
    }

    Runnable newBooking(final JSONObject batch) {
        resetBooking(batch);
        if (pricing == null) new Thread(new Runnable() { public void run() { pricing = StaffWrite.pricing(); } }).start();
        return new Runnable() {
            public void run() {
                if (nbWallet == null) {
                    List<String> ws = tourWallets();
                    nbWallet = ws.get(0);
                    for (String n : ws) if (n.toLowerCase(Locale.US).contains("rizwan")) nbWallet = n;
                    for (String n : ws) if (who().toLowerCase(Locale.US).contains("sahil") && n.toLowerCase(Locale.US).contains("sahil")) nbWallet = n;
                }
                final LinearLayout col = page(false);
                backRow(col, "Nayi booking");
                col.addView(h28("Nayi booking"), m(0, 0, 0, 4));
                col.addView(s12("Sanzari Accounts me turant save hogi"), m(0, 0, 0, 8));

                label(col, "Tour");
                col.addView(segment(new String[]{"Group Tour", "Private Tour"}, nbType, new Pick() { public void pick(String v) { nbType = v; redraw(); } }));
                if ("Group Tour".equals(nbType)) {
                    label(col, "Tour date");
                    List<JSONObject> up = upcomingBatches();
                    List<String> keys = new ArrayList<String>();
                    for (JSONObject b : up) keys.add(StaffData.str(b, "_id") + "|" + StaffData.nice(StaffData.str(b, "departureDate")) + " · " + seatsLeft(b));
                    if (keys.isEmpty()) col.addView(s12("Koi aane wala tour date nahi"));
                    else col.addView(chips(keys.toArray(new String[0]), nbBatch, new Pick() {
                        public void pick(String v) {
                            nbBatch = v;
                            for (JSONObject b : StaffData.get("tourBatches")) if (v.equals(StaffData.str(b, "_id"))) {
                                nbDest = shortDest(StaffData.str(b, "destination"));
                                nbDate = StaffData.str(b, "departureDate");
                            }
                            redraw();
                        }
                    }));
                } else {
                    label(col, "Destination");
                    col.addView(field("Jaise Kashmir", nbDest, TXT, new Text() { public void set(String v) { nbDest = v; } }));
                    label(col, "Tour date");
                    TextView d = button(nbDate.length() >= 10 ? StaffData.nice(nbDate.substring(0, 10)) : "Date chuno", "calendar", 2);
                    d.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pickDate(); } });
                    col.addView(d, new LinearLayout.LayoutParams(-1, dp(48)));
                }

                label(col, "Customer");
                col.addView(field("Naam", nbName, TXT, new Text() { public void set(String v) { nbName = v; } }), m(0, 0, 0, 8));
                col.addView(field("Mobile number", nbPhone, PHONE, new Text() { public void set(String v) { nbPhone = v; } }), m(0, 0, 0, 8));
                col.addView(field("Shehar", nbCity, TXT, new Text() { public void set(String v) { nbCity = v; } }));

                label(col, "Travel");
                col.addView(segment(new String[]{"AC Train", "Sleeper Train"}, nbClass, new Pick() { public void pick(String v) { nbClass = v; redraw(); } }), m(0, 0, 0, 8));
                col.addView(chips(new String[]{"Standard", "Deluxe", "Super Deluxe", "Luxury"}, nbCat, new Pick() { public void pick(String v) { nbCat = v; redraw(); } }));

                label(col, "Passengers · " + nbPax.size());
                final LinearLayout pl = U.col(StaffForms.this);
                col.addView(pl);
                for (int i = 0; i < nbPax.size(); i++) pl.addView(paxRow(i), m(0, 0, 0, 8));
                TextView add = mini("Passenger add karo", "plus", Px.INK, Color.WHITE, true);
                add.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { nbPax.add(new Pax("", "30", "Female")); redraw(); } });
                col.addView(add, new LinearLayout.LayoutParams(-1, dp(44)));
                col.addView(stepper("Couple room", "Alag room ka charge", nbCouples, 0, new Text() { public void set(String v) { nbCouples = Integer.parseInt(v); redraw(); } }), m(0, 8, 0, 0));

                label(col, "Amount");
                final double auto = autoTotal();
                if (!nbManual) nbTotal = String.valueOf(Math.round(auto));
                LinearLayout tc = card();
                LinearLayout tr = U.row(StaffForms.this);
                LinearLayout tl = U.col(StaffForms.this);
                tl.addView(s12(nbManual ? "Total (aapne badla)" : "Total (apne aap)"));
                final TextView tv = num(StaffData.money(parse(nbTotal)), 28, Px.INK);
                nbTotalView = nbManual ? null : tv;
                tl.addView(tv);
                tr.addView(tl, w(1));
                TextView ch = mini(nbManual ? "Auto" : "Badlo", nbManual ? "refresh" : "pencil", Px.OR_TXT, Px.OR_SOFT, false);
                ch.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        if (nbManual) { nbManual = false; redraw(); return; }
                        ask("Total amount (₹)", "Jaise 32000", nbTotal, NUM, new Pick() { public void pick(String v) { if (parse(v) > 0) { nbTotal = String.valueOf(Math.round(parse(v))); nbManual = true; } redraw(); } });
                    }
                });
                tr.addView(ch);
                tc.addView(tr);
                tc.addView(s12(nbPax.size() + " passengers · " + nbClass + (nbCouples > 0 ? " · " + nbCouples + " couple room" : "")), m(0, 4, 0, 0));
                col.addView(tc);

                label(col, "Advance (abhi mila)");
                col.addView(field("₹ 0", nbAdv, NUM, new Text() { public void set(String v) { nbAdv = v; } }), m(0, 0, 0, 8));
                col.addView(chips(new String[]{"UPI", "Cash", "Online", "Offline"}, nbMode, new Pick() { public void pick(String v) { nbMode = v; redraw(); } }), m(0, 0, 0, 8));
                TextView wl = button("Wallet: " + nbWallet, "wallet", 2);
                wl.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) { choose("Kis wallet me?", tourWallets().toArray(new String[0]), new Pick() { public void pick(String v) { nbWallet = v; redraw(); } }); }
                });
                col.addView(wl, new LinearLayout.LayoutParams(-1, dp(48)));

                label(col, "Note");
                col.addView(field("Koi khaas baat (optional)", nbNotes, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_MULTI_LINE,
                        new Text() { public void set(String v) { nbNotes = v; } }));

                TextView go = button("Booking save karo", "check", 0);
                go.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { confirmBooking(); } });
                bottomButton(go);
            }
        };
    }

    String seatsLeft(JSONObject b) {
        long seats = Math.round(StaffData.num(b, "totalSeats"));
        double[] s = batchSums(StaffData.str(b, "_id"));
        if (seats <= 0) return (int) s[0] + " pax";
        long left = seats - (long) s[0];
        return left > 0 ? left + " seat khali" : "Full";
    }

    View paxRow(final int i) {
        final Pax p = nbPax.get(i);
        LinearLayout r = U.row(this);
        EditText n = field(i == 0 ? "Passenger 1 (customer)" : "Passenger " + (i + 1), p.name, TXT, new Text() { public void set(String v) { p.name = v; } });
        r.addView(n, new LinearLayout.LayoutParams(0, -2, 1));
        EditText a = field("Umar", p.age, NUM, new Text() { public void set(String v) { p.age = v; if (!nbManual && nbTotalView != null) { nbTotal = String.valueOf(Math.round(autoTotal())); nbTotalView.setText(StaffData.money(autoTotal())); } } });
        a.setGravity(Gravity.CENTER);
        a.setPadding(dp(4), dp(12), dp(4), dp(12));
        LinearLayout.LayoutParams al = new LinearLayout.LayoutParams(dp(64), -2);
        al.leftMargin = dp(8);
        r.addView(a, al);
        final String g = p.gender;
        TextView gb = tx(g.startsWith("F") ? "F" : "M", 15, Px.INK, Px.SEMI);
        gb.setGravity(Gravity.CENTER);
        gb.setBackground(Px.stroke(Color.WHITE, dp(14), dp(1), Px.LINE2));
        gb.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { p.gender = g.startsWith("F") ? "Male" : "Female"; redraw(); } });
        LinearLayout.LayoutParams gl = new LinearLayout.LayoutParams(dp(48), dp(48));
        gl.leftMargin = dp(8);
        r.addView(gb, gl);
        if (i > 0) {
            FrameLayout x = roundBtn("x", false, new View.OnClickListener() { public void onClick(View v) { nbPax.remove(i); redraw(); } });
            LinearLayout.LayoutParams xl = (LinearLayout.LayoutParams) x.getLayoutParams();
            xl.leftMargin = dp(8);
            r.addView(x);
        }
        return r;
    }

    TextView nbTotalView;

    void pickDate() {
        java.util.Calendar cl = java.util.Calendar.getInstance();
        new android.app.DatePickerDialog(getActivity(), new android.app.DatePickerDialog.OnDateSetListener() {
            public void onDateSet(android.widget.DatePicker p, int y, int mo, int da) {
                nbDate = String.format(Locale.US, "%04d-%02d-%02d", y, mo + 1, da);
                redraw();
            }
        }, cl.get(java.util.Calendar.YEAR), cl.get(java.util.Calendar.MONTH), cl.get(java.util.Calendar.DAY_OF_MONTH)).show();
    }

    void confirmBooking() {
        String err = null;
        if (nbName.trim().length() == 0) err = "Customer ka naam daalo";
        else if (nbPhone.replaceAll("[^0-9]", "").length() < 10) err = "Mobile number sahi daalo";
        else if ("Group Tour".equals(nbType) && nbBatch.length() == 0) err = "Tour date chuno";
        else if (!"Group Tour".equals(nbType) && (nbDest.trim().length() == 0 || nbDate.length() < 10)) err = "Destination aur date daalo";
        else if (!nbManual && autoTotal() <= 0 || parse(nbTotal) <= 0) err = "Total amount sahi nahi";
        else if (parse(nbAdv) > parse(nbTotal)) err = "Advance total se zyada hai";
        if (err != null) { toast(err); return; }
        final double total = nbManual ? parse(nbTotal) : autoTotal(), adv = parse(nbAdv);
        new android.app.AlertDialog.Builder(getActivity()).setTitle("Booking save karein?")
                .setMessage(nbName.trim() + " · " + nbPax.size() + " passengers\nTotal " + StaffData.money(total)
                        + (adv > 0 ? "\nAdvance " + StaffData.money(adv) + " · " + nbMode + " · " + nbWallet : "\nAdvance nahi"))
                .setPositiveButton("Haan, save", new android.content.DialogInterface.OnClickListener() {
                    public void onClick(android.content.DialogInterface d, int w) { saveBooking(total, adv); }
                }).setNegativeButton("Ruko", null).show();
    }

    void saveBooking(final double total, final double adv) {
        final JSONObject d = new JSONObject();
        final String[] newId = new String[1];
        try {
            JSONObject batch = null;
            for (JSONObject b : StaffData.get("tourBatches")) if (nbBatch.equals(StaffData.str(b, "_id"))) batch = b;
            boolean group = "Group Tour".equals(nbType) && batch != null;
            String date = group ? StaffData.str(batch, "departureDate") : nbDate;
            date = date.length() >= 10 ? date.substring(0, 10) : StaffData.today();
            JSONArray members = new JSONArray();
            int kids = 0;
            for (Pax p : nbPax) {
                if (p.name.trim().length() == 0) continue;
                boolean k = kid(p.age);
                if (k) kids++;
                members.put(new JSONObject().put("name", p.name.trim()).put("age", p.age.trim().length() > 0 ? p.age.trim() : "30")
                        .put("gender", p.gender.length() > 0 ? p.gender : k ? "Child" : "Male"));
            }
            if (members.length() == 0) members.put(new JSONObject().put("name", nbName.trim()).put("age", nbPax.get(0).age).put("gender", nbPax.get(0).gender));
            String dest = nbDest.trim().length() > 0 ? nbDest.trim() : "Kashmir";
            d.put("customerName", nbName.trim()).put("customerPhone", nbPhone.trim())
                    .put("city", nbCity.trim().length() > 0 ? nbCity.trim() : "Bhuj")
                    .put("destination", dest).put("tourTitle", dest + " Tour")
                    .put("tourBatchTitle", group ? StaffData.str(batch, "title") : "Private Tour - " + date)
                    .put("tourBatchId", group ? nbBatch : "")
                    .put("tourDate", date).put("tourType", group ? "Group Tour" : "Private Tour")
                    .put("travelClass", nbClass).put("packageCategory", nbCat)
                    .put("membersCount", members.length()).put("adultsCount", members.length() - kids).put("kidsCount", kids)
                    .put("couplesCount", nbCouples).put("members", members)
                    .put("totalAmount", total).put("advancePaid", adv)
                    .put("paymentMode", nbMode).put("walletName", nbWallet)
                    .put("bookedBy", who()).put("specialNotes", nbNotes.trim());
        } catch (Exception e) { toast("Form me galti: " + e.getMessage()); return; }
        save("Booking save ho rahi hai...", new String[]{"tourBookings", "tourBatches", "wallets"}, new Work() {
            public void run() throws Exception { newId[0] = StaffWrite.addBooking(d, who()); }
        }, new Runnable() {
            public void run() {
                JSONObject made = null;
                for (JSONObject b : StaffData.get("tourBookings")) if (StaffData.str(b, "_id").equals(newId[0])) made = b;
                if (!stack.isEmpty()) stack.remove(stack.size() - 1);
                if (made != null) show(booking(made)); else backFresh();
            }
        });
    }

    // ---------------- new inquiry ----------------

    String niName, niPhone, niFrom, niDest, niSource, niNote, niDate, niFollow;
    int niAdults, niKids;

    Runnable newInquiry() {
        niName = ""; niPhone = ""; niFrom = "Bhuj"; niDest = "Kashmir"; niSource = "Phone Call"; niNote = "";
        niDate = ""; niFollow = plusDays(2); niAdults = 2; niKids = 0;
        return new Runnable() {
            public void run() {
                final LinearLayout col = page(false);
                backRow(col, "Nayi inquiry");
                col.addView(h28("Nayi inquiry"), m(0, 0, 0, 8));
                label(col, "Customer");
                col.addView(field("Naam", niName, TXT, new Text() { public void set(String v) { niName = v; } }), m(0, 0, 0, 8));
                col.addView(field("Mobile / WhatsApp", niPhone, PHONE, new Text() { public void set(String v) { niPhone = v; } }), m(0, 0, 0, 8));
                col.addView(field("Kahan se", niFrom, TXT, new Text() { public void set(String v) { niFrom = v; } }));
                label(col, "Kahan se aaya");
                col.addView(chips(new String[]{"Phone Call", "WhatsApp", "Instagram", "Walk-in", "Reference", "Other"}, niSource, new Pick() { public void pick(String v) { niSource = v; redraw(); } }));
                label(col, "Trip");
                col.addView(field("Destination", niDest, TXT, new Text() { public void set(String v) { niDest = v; } }), m(0, 0, 0, 4));
                col.addView(stepper("Adults", "12+ yrs", niAdults, 1, new Text() { public void set(String v) { niAdults = Integer.parseInt(v); redraw(); } }));
                col.addView(stepper("Kids", "0-11 yrs", niKids, 0, new Text() { public void set(String v) { niKids = Integer.parseInt(v); redraw(); } }));
                label(col, "Kya baat hui");
                col.addView(field("Customer ne kya kaha", niNote, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_MULTI_LINE,
                        new Text() { public void set(String v) { niNote = v; } }));
                label(col, "Follow-up kab");
                String a = plusDays(1), b = plusDays(3), c = plusDays(7);
                String cur = niFollow.equals(a) ? a : niFollow.equals(b) ? b : niFollow.equals(c) ? c : niFollow.equals(plusDays(2)) ? plusDays(2) : "x";
                col.addView(chips(new String[]{a + "|Kal", plusDays(2) + "|2 din", b + "|3 din", c + "|1 hafta", "x|" + ("x".equals(cur) ? StaffData.nice(niFollow) : "Date chuno")}, cur, new Pick() {
                    public void pick(String v) {
                        if (!"x".equals(v)) { niFollow = v; redraw(); return; }
                        java.util.Calendar cl = java.util.Calendar.getInstance();
                        new android.app.DatePickerDialog(getActivity(), new android.app.DatePickerDialog.OnDateSetListener() {
                            public void onDateSet(android.widget.DatePicker p, int y, int mo, int da) { niFollow = String.format(Locale.US, "%04d-%02d-%02d", y, mo + 1, da); redraw(); }
                        }, cl.get(java.util.Calendar.YEAR), cl.get(java.util.Calendar.MONTH), cl.get(java.util.Calendar.DAY_OF_MONTH)).show();
                    }
                }));
                TextView go = button("Inquiry save karo", "check", 0);
                go.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        if (niName.trim().length() == 0) { toast("Naam daalo"); return; }
                        if (niPhone.replaceAll("[^0-9]", "").length() < 10) { toast("Mobile number sahi daalo"); return; }
                        final JSONObject d = new JSONObject();
                        try {
                            d.put("customerName", niName.trim()).put("customerPhone", niPhone.trim()).put("source", niSource)
                                    .put("destination", niDest.trim()).put("fromCity", niFrom.trim())
                                    .put("discussionSummary", niNote.trim()).put("paxAdults", niAdults).put("paxChildren", niKids)
                                    .put("totalPax", niAdults + niKids).put("travelMode", "Train").put("travelClass", "AC Train")
                                    .put("preferredDate", "").put("budget", "").put("packageCategory", "Deluxe").put("notes", "")
                                    .put("status", "New").put("followUpDate", niFollow).put("assignedTo", who());
                        } catch (Exception ignored) {}
                        save("Inquiry save ho rahi hai...", new String[]{"tourInquiries"}, new Work() {
                            public void run() throws Exception { StaffWrite.addInquiry(d, who()); }
                        }, new Runnable() { public void run() { backFresh(); } });
                    }
                });
                bottomButton(go);
            }
        };
    }

    // ---------------- payment lo: pick a booking ----------------

    String payQ = "";

    Runnable payPick() {
        payQ = "";
        return new Runnable() {
            public void run() {
                final LinearLayout col = page(false);
                backRow(col, "Payment lo");
                col.addView(h28("Kiska payment?"), m(0, 0, 0, 4));
                col.addView(s12("Jinka paisa baaki hai, sabse pehle aane wale tour"), m(0, 0, 0, 12));
                final LinearLayout list = U.col(StaffForms.this);
                EditText q = field("Naam, mobile ya booking no.", payQ, InputType.TYPE_CLASS_TEXT, new Text() {
                    public void set(String v) { payQ = v; fillPay(list); }
                });
                col.addView(q, m(0, 0, 0, 12));
                col.addView(list);
                fillPay(list);
            }
        };
    }

    void fillPay(LinearLayout list) {
        list.removeAllViews();
        String q = payQ.trim().toLowerCase(Locale.US);
        List<JSONObject> due = new ArrayList<JSONObject>();
        for (JSONObject b : StaffData.get("tourBookings")) {
            if (StaffData.cancelled(b) || StaffData.due(b) <= 0) continue;
            if (q.length() > 0) {
                String hay = (StaffData.str(b, "customerName") + " " + StaffData.str(b, "customerPhone") + " " + StaffData.str(b, "bookingNumber")).toLowerCase(Locale.US);
                if (!hay.contains(q)) continue;
            }
            due.add(b);
        }
        final String today = StaffData.today();
        java.util.Collections.sort(due, new java.util.Comparator<JSONObject>() {
            public int compare(JSONObject a, JSONObject b) {
                String da = StaffData.str(a, "tourDate"), db = StaffData.str(b, "tourDate");
                boolean pa = da.compareTo(today) < 0, pb = db.compareTo(today) < 0;
                if (pa != pb) return pa ? 1 : -1;
                return pa ? db.compareTo(da) : da.compareTo(db);
            }
        });
        if (due.isEmpty()) { empty(list, "Koi baaki payment nahi mila"); return; }
        LinearLayout lc = listCard();
        int n = 0;
        for (final JSONObject b : due) {
            if (n >= 60) break;
            if (n++ > 0) lc.addView(line());
            LinearLayout r = U.row(this);
            r.setPadding(0, dp(12), 0, dp(12));
            r.addView(avatar(StaffData.str(b, "customerName"), 40));
            LinearLayout t = U.col(this);
            t.setPadding(dp(12), 0, dp(8), 0);
            t.addView(one(b15(cap(StaffData.str(b, "customerName")))));
            t.addView(one(s12(StaffData.nice(StaffData.str(b, "tourDate")) + " · " + pax(b) + " pax · " + StaffData.str(b, "bookingNumber"))));
            r.addView(t, w(1));
            LinearLayout v = U.col(this);
            v.setGravity(Gravity.END);
            v.addView(tx(amt(StaffData.due(b)), 15, Px.RED, Px.SEMI));
            v.addView(s12("baaki"));
            r.addView(v);
            r.setBackground(U.ripple(new android.graphics.drawable.GradientDrawable(), 0x14EF7B10));
            r.setOnClickListener(new View.OnClickListener() {
                public void onClick(View x) { payAmount = String.valueOf(Math.round(StaffData.due(b))); payNote = ""; payWallet = null; payMode = "UPI"; go(payForm(b)); }
            });
            lc.addView(r);
        }
        list.addView(lc);
    }
}
