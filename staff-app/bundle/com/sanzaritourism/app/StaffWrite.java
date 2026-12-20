package com.sanzaritourism.app;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Iterator;
import java.util.Locale;
import java.util.TimeZone;

/**
 * The only three writes the staff app makes to Sanzari Accounts. Each one copies exactly what the
 * Accounts app does (src/services/db.ts) so both apps stay in step:
 *   1. receive a tour payment  = recordTourBookingPayment (booking + wallet balance + confirmed_bookings + auditLogs)
 *   2. add a lead follow-up    = TourInquiriesView handleFollowUp + updateTourInquiry
 *   3. missed call status      = updateMissedCallStatus
 * NOTHING is ever deleted. Every change is also written to auditLogs, like the Accounts app does.
 * Updates use Firestore preconditions, so two people saving at the same moment can not overwrite each other.
 */
public final class StaffWrite {
    static final String PROJECT = "projects/gen-lang-client-0782309990/databases/(default)/documents";
    static final String DOCS = "https://firestore.googleapis.com/v1/" + PROJECT + "/";
    static final String COMMIT = "https://firestore.googleapis.com/v1/" + PROJECT + ":commit?key=" + Fire.CRM_KEY;

    private StaffWrite() {}

    static String isoNow() {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return f.format(new Date());
    }

    /** Raw Firestore document (typed fields + updateTime). */
    static JSONObject raw(String path) throws Exception {
        return new JSONObject(Fire.get(DOCS + path + "?key=" + Fire.CRM_KEY));
    }

    static double rawNum(JSONObject fields, String k) {
        try {
            Object v = Fire.value(fields.getJSONObject(k));
            if (v instanceof Number) return ((Number) v).doubleValue();
            return Double.parseDouble(String.valueOf(v).replace(",", "").trim());
        } catch (Exception e) { return 0; }
    }

    static String rawStr(JSONObject fields, String k) {
        try { Object v = Fire.value(fields.getJSONObject(k)); return v == null || v == JSONObject.NULL ? "" : String.valueOf(v); }
        catch (Exception e) { return ""; }
    }

    /** Whole numbers are written as integers, like JavaScript numbers in the Accounts app. */
    static Object n(double v) { return v == Math.rint(v) ? (Object) Long.valueOf((long) v) : (Object) Double.valueOf(v); }

    /** One update write: only the given fields, only if the document is unchanged since we read it. */
    static JSONObject update(String name, JSONObject typedFields, String updateTime) throws Exception {
        JSONArray paths = new JSONArray();
        Iterator<String> it = typedFields.keys();
        while (it.hasNext()) paths.put(it.next());
        JSONObject w = new JSONObject()
                .put("update", new JSONObject().put("name", name).put("fields", typedFields))
                .put("updateMask", new JSONObject().put("fieldPaths", paths));
        w.put("currentDocument", updateTime != null ? new JSONObject().put("updateTime", updateTime) : new JSONObject().put("exists", true));
        return w;
    }

    /** Tests only: record writes instead of sending them. */
    public static java.util.List<String> dryRun = null;

    /** While a save runs on this thread: the documents it wrote, so only those are read back (1 read each). */
    static final ThreadLocal<java.util.List<String>> TOUCHED = new ThreadLocal<java.util.List<String>>();

    static void commit(JSONArray writes) throws Exception {
        if (dryRun != null) { dryRun.add("COMMIT " + writes.toString(1)); return; }
        Fire.send(COMMIT, "POST", new JSONObject().put("writes", writes).toString());
        java.util.List<String> t = TOUCHED.get();
        if (t != null) {
            for (int i = 0; i < writes.length(); i++) {
                JSONObject u = writes.getJSONObject(i).optJSONObject("update");
                if (u != null && u.optString("name").length() > 0 && !t.contains(u.optString("name"))) t.add(u.optString("name"));
            }
        }
    }

    static void audit(String user, String action, String type, String id, JSONObject newValue) {
        if (dryRun != null) { dryRun.add("AUDIT " + action + " " + newValue); return; }
        try {
            JSONObject f = new JSONObject()
                    .put("userEmail", Fire.s(user))
                    .put("action", Fire.s(action))
                    .put("recordType", Fire.s(type))
                    .put("recordId", Fire.s(id))
                    .put("newValue", Fire.s(newValue.toString()))
                    .put("timestamp", Fire.s(isoNow()));
            Fire.send(DOCS + "auditLogs?key=" + Fire.CRM_KEY, "POST", new JSONObject().put("fields", f).toString());
        } catch (Throwable ignored) {}
    }

    static String user(String staff) { return staff + " (Staff app)"; }

    static boolean conflict(Exception e) {
        String m = String.valueOf(e.getMessage());
        return m.contains("FAILED_PRECONDITION") || m.contains("HTTP 409") || m.contains("ABORTED");
    }

    // ---------------- 1. tour payment ----------------

    /** Wallet doc for a wallet name, same rules as findTourWalletDoc in the Accounts app. */
    static JSONObject findTourWallet(JSONArray docs, String walletName) throws Exception {
        String target = walletName == null ? "" : walletName.toLowerCase(Locale.US).trim();
        if (target.length() == 0 || docs == null) return null;
        for (int i = 0; i < docs.length(); i++) {
            JSONObject d = docs.getJSONObject(i);
            if (rawStr(d.optJSONObject("fields"), "name").toLowerCase(Locale.US).trim().equals(target)) return d;
        }
        for (String kw : new String[]{"sahil", "rizwan", "bus"}) {
            if (!target.contains(kw)) continue;
            for (int i = 0; i < docs.length(); i++) {
                JSONObject d = docs.getJSONObject(i), f = d.optJSONObject("fields");
                String name = rawStr(f, "name").toLowerCase(Locale.US);
                boolean tour = "tourism".equals(rawStr(f, "scope")) || name.contains("(tour)");
                if (tour && (name.contains(kw) || kw.equals(rawStr(f, "partnerKey")))) return d;
            }
        }
        return null;
    }

    /**
     * Receive a payment on a tour booking. paymentMode: UPI, Cash, Online or Offline.
     * Returns the booking's new balance due.
     */
    public static double receivePayment(String bookingId, double amount, String walletName, String paymentMode,
                                        String notes, String staff) throws Exception {
        if (amount <= 0) throw new Exception("Enter a valid amount");
        String method = "UPI".equals(paymentMode) || "Online".equals(paymentMode) ? "UPI" : "Cash".equals(paymentMode) ? "Cash" : "Other";
        String payTime = isoNow();
        double newPending = 0;
        JSONObject bookingFields = null;
        for (int attempt = 0; ; attempt++) {
            JSONObject b = raw("tourBookings/" + bookingId);
            JSONObject bf = b.getJSONObject("fields");
            JSONObject walletDoc = findTourWallet(new JSONObject(Fire.get(DOCS + "wallets?pageSize=300&key=" + Fire.CRM_KEY)).optJSONArray("documents"), walletName);

            double oldTotal = rawNum(bf, "totalAmount"), oldAdvance = rawNum(bf, "advancePaid");
            double oldDiscount = rawNum(bf, "discountAmount");
            double newTotal = Math.max(0, oldTotal);
            double newAdvance = oldAdvance + amount;
            newPending = Math.max(0, newTotal - newAdvance);
            String status = newPending == 0 && (newTotal > 0 || oldDiscount > 0) ? "Paid" : newAdvance > 0 ? "Partial" : "Pending";
            if (amount > Math.max(0, rawNum(bf, "balanceDue")) + 0.5 && bf.has("balanceDue"))
                throw new Exception("Amount is more than due (" + StaffData.money(rawNum(bf, "balanceDue")) + ")");

            // payment history: keep the old entries exactly as stored, add the new one
            JSONArray hist = new JSONArray();
            JSONObject ph = bf.optJSONObject("paymentHistory");
            JSONArray old = ph != null && ph.optJSONObject("arrayValue") != null ? ph.getJSONObject("arrayValue").optJSONArray("values") : null;
            int count = old != null ? old.length() : 0;
            if (count > 0) {
                for (int i = 0; i < old.length(); i++) hist.put(old.get(i));
            } else if (oldAdvance > 0) {
                String created = rawStr(bf, "createdAt");
                JSONObject init = new JSONObject()
                        .put("id", "init-adv").put("amount", n(oldAdvance))
                        .put("date", created.length() > 0 ? created : rawStr(bf, "tourDate").length() > 0 ? rawStr(bf, "tourDate") : payTime)
                        .put("walletName", rawStr(bf, "walletName").length() > 0 ? rawStr(bf, "walletName") : walletName)
                        .put("paymentMode", rawStr(bf, "paymentMode").length() > 0 ? rawStr(bf, "paymentMode") : "Online")
                        .put("paymentMethod", rawStr(bf, "paymentMethod").length() > 0 ? rawStr(bf, "paymentMethod") : "UPI")
                        .put("notes", "Initial Booking Advance")
                        .put("receivedBy", rawStr(bf, "bookedBy").length() > 0 ? rawStr(bf, "bookedBy") : "Office Staff");
                hist.put(Fire.enc(init));
                count = 1;
            }
            String note = notes != null && notes.trim().length() > 0 ? notes.trim()
                    : newPending == 0 ? "Full & Final Balance Received" : "Installment #" + (count + 1) + " Received";
            JSONObject entry = new JSONObject()
                    .put("id", "pay-" + System.currentTimeMillis())
                    .put("amount", n(amount)).put("date", payTime).put("walletName", walletName)
                    .put("paymentMode", paymentMode).put("paymentMethod", method)
                    .put("notes", note).put("receivedBy", staff);
            hist.put(Fire.enc(entry));

            JSONObject upd = new JSONObject()
                    .put("totalAmount", Fire.enc(n(newTotal)))
                    .put("advancePaid", Fire.enc(n(newAdvance)))
                    .put("pendingAmount", Fire.enc(n(newPending)))
                    .put("balanceDue", Fire.enc(n(newPending)))
                    .put("paymentStatus", Fire.s(status))
                    .put("paymentHistory", new JSONObject().put("arrayValue", new JSONObject().put("values", hist)))
                    .put("updatedAt", Fire.s(payTime))
                    .put("lastPaymentDate", Fire.s(payTime));
            JSONArray writes = new JSONArray();
            writes.put(update(b.getString("name"), upd, b.getString("updateTime")));
            if (walletDoc != null) {
                double bal = rawNum(walletDoc.getJSONObject("fields"), "currentBalance");
                writes.put(update(walletDoc.getString("name"), new JSONObject()
                        .put("currentBalance", Fire.enc(n(bal + amount)))
                        .put("updatedAt", Fire.s(isoNow())), walletDoc.getString("updateTime")));
            }
            try {
                commit(writes);
                bookingFields = Fire.plain(bf);
                bookingFields.put("totalAmount", newTotal).put("advancePaid", newAdvance);
                break;
            } catch (Exception e) {
                if (conflict(e) && attempt < 3) continue; // someone else saved at the same moment: read again
                throw e;
            }
        }
        syncConfirmed(bookingId, bookingFields, notes);
        audit(user(staff), "TOUR_PAYMENT_COLLECTED", "tourBookings", bookingId, new JSONObject()
                .put("amount", n(amount)).put("wallet", walletName).put("paymentMode", paymentMode)
                .put("notes", notes == null ? "" : notes).put("source", "Sanzari Staff app"));
        return newPending;
    }

    /** Same as syncConfirmedBookingToFirestore: merge the booking's money into confirmed_bookings. */
    static void syncConfirmed(String id, JSONObject b, String notes) {
        try {
            String num = StaffData.str(b, "bookingNumber");
            String bookingId = num.length() == 0 ? "BK-" + String.valueOf(System.currentTimeMillis()).substring(7)
                    : num.startsWith("BK-") ? num : "BK-" + num.replaceFirst("^SZ-TOUR-", "");
            String phone = StaffData.str(b, "customerPhone").trim();
            if (phone.length() > 0 && !phone.startsWith("+")) {
                String d = phone.replaceAll("[^0-9]", "");
                if (d.length() == 10) phone = "+91" + d; else if (d.length() > 10) phone = "+" + d;
            }
            double total = StaffData.num(b, "totalAmount"), adv = StaffData.num(b, "advancePaid"), pend = Math.max(0, total - adv);
            String raw = (StaffData.str(b, "paymentMode") + StaffData.str(b, "paymentMethod")).toLowerCase(Locale.US);
            String mode = raw.contains("cash") || raw.startsWith("offline") ? "Cash" : raw.contains("bank") || raw.contains("netbanking") ? "NetBanking" : "UPI";
            long created = System.currentTimeMillis();
            try {
                SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
                f.setTimeZone(TimeZone.getTimeZone("UTC"));
                String c = StaffData.str(b, "createdAt");
                if (c.length() >= 19) created = f.parse(c.substring(0, 19)).getTime();
            } catch (Exception ignored) {}
            String dest = StaffData.str(b, "destination");
            String pkg = StaffData.str(b, "tourBatchTitle").length() > 0 ? StaffData.str(b, "tourBatchTitle")
                    : StaffData.str(b, "tourTitle").length() > 0 ? StaffData.str(b, "tourTitle") : (dest.length() > 0 ? dest : "Kashmir") + " Deluxe Tour";
            long pax = Math.round(StaffData.num(b, "membersCount"));
            JSONObject p = new JSONObject()
                    .put("bookingId", bookingId)
                    .put("customerName", StaffData.str(b, "customerName").length() > 0 ? StaffData.str(b, "customerName") : "Customer")
                    .put("customerPhone", phone.length() > 0 ? phone : "+910000000000")
                    .put("customerEmail", StaffData.str(b, "customerEmail"))
                    .put("destination", dest.length() > 0 ? dest : "Kashmir")
                    .put("packageName", pkg)
                    .put("travelDate", StaffData.str(b, "tourDate"))
                    .put("numPassengers", pax > 0 ? pax : 1)
                    .put("totalAmount", n(total)).put("advancePaid", n(adv)).put("pendingAmount", n(pend))
                    .put("paymentStatus", pend == 0 ? "FULLY_PAID" : "PARTIALLY_PAID")
                    .put("bookingStatus", "CONFIRMED")
                    .put("paymentMode", mode)
                    .put("transactionId", notes != null && notes.trim().length() > 0 ? notes.trim() : "TXN-PAY-" + String.valueOf(System.currentTimeMillis()).substring(9))
                    .put("notes", StaffData.str(b, "specialNotes"))
                    .put("createdAt", created)
                    .put("updatedAt", isoNow());
            JSONObject typed = new JSONObject();
            StringBuilder mask = new StringBuilder();
            Iterator<String> it = p.keys();
            while (it.hasNext()) {
                String k = it.next();
                typed.put(k, Fire.enc(p.get(k)));
                mask.append("&updateMask.fieldPaths=").append(k);
            }
            if (dryRun != null) { dryRun.add("CONFIRMED " + mask + " " + p.toString(1)); return; }
            Fire.send(DOCS + "confirmed_bookings/" + id + "?key=" + Fire.CRM_KEY + mask, "PATCH", new JSONObject().put("fields", typed).toString());
        } catch (Throwable ignored) {}
    }

    // ---------------- 2. lead follow-up ----------------

    public static final String[] INQUIRY_STATUS = {"New", "In Discussion", "Package Sent", "Follow-up", "Converted", "Lost"};

    public static void addFollowUp(String inquiryId, String note, String nextDate, String status, String staff) throws Exception {
        for (int attempt = 0; ; attempt++) {
            JSONObject q = raw("tourInquiries/" + inquiryId);
            JSONObject qf = q.getJSONObject("fields");
            String now = isoNow();
            String oldStatus = rawStr(qf, "status");
            String newStatus = status != null && status.length() > 0 ? status : "New".equals(oldStatus) ? "Follow-up" : oldStatus;
            JSONArray hist = new JSONArray();
            JSONObject fh = qf.optJSONObject("followUpHistory");
            JSONArray old = fh != null && fh.optJSONObject("arrayValue") != null ? fh.getJSONObject("arrayValue").optJSONArray("values") : null;
            if (old != null && old.length() > 0) {
                for (int i = 0; i < old.length(); i++) hist.put(old.get(i));
            } else if (rawStr(qf, "discussionSummary").length() > 0) {
                String created = rawStr(qf, "createdAt").length() > 0 ? rawStr(qf, "createdAt") : rawStr(qf, "updatedAt").length() > 0 ? rawStr(qf, "updatedAt") : now;
                JSONObject init = new JSONObject().put("id", "init_" + inquiryId).put("date", created)
                        .put("note", rawStr(qf, "discussionSummary")).put("status", oldStatus)
                        .put("loggedBy", rawStr(qf, "assignedTo").length() > 0 ? rawStr(qf, "assignedTo") : "Office Staff");
                if (rawStr(qf, "followUpDate").length() > 0) init.put("nextFollowUpDate", rawStr(qf, "followUpDate"));
                hist.put(Fire.enc(init));
            }
            String text = note != null && note.trim().length() > 0 ? note.trim() : "Follow-up updated for " + nextDate;
            JSONObject entry = new JSONObject().put("id", "fup_" + System.currentTimeMillis()).put("date", now)
                    .put("note", text).put("nextFollowUpDate", nextDate).put("status", newStatus).put("loggedBy", staff);
            hist.put(Fire.enc(entry));
            String summary = note != null && note.trim().length() > 0 ? note.trim() : rawStr(qf, "discussionSummary");
            JSONObject upd = new JSONObject()
                    .put("discussionSummary", Fire.s(summary))
                    .put("followUpDate", Fire.s(nextDate))
                    .put("status", Fire.s(newStatus))
                    .put("followUpHistory", new JSONObject().put("arrayValue", new JSONObject().put("values", hist)))
                    .put("updatedAt", Fire.s(now));
            try {
                commit(new JSONArray().put(update(q.getString("name"), upd, q.getString("updateTime"))));
                break;
            } catch (Exception e) {
                if (conflict(e) && attempt < 3) continue;
                throw e;
            }
        }
        audit(user(staff), "UPDATE_TOUR_INQUIRY", "tourInquiries", inquiryId, new JSONObject()
                .put("discussionSummary", note).put("followUpDate", nextDate).put("status", status).put("source", "Sanzari Staff app"));
    }

    // ---------------- 3. missed call status ----------------

    public static final String[] CALL_STATUS = {"PENDING", "CALLED BACK", "CONVERTED", "NOT INTERESTED"};

    public static void missedCallStatus(String docId, String status, String staff) throws Exception {
        String now = isoNow();
        JSONObject upd = new JSONObject().put("status", Fire.s(status)).put("updatedAt", Fire.s(now));
        commit(new JSONArray().put(update(PROJECT + "/missed_calls/" + docId, upd, null)));
        audit(user(staff), "UPDATE_MISSED_CALL_STATUS", "missed_calls", docId, new JSONObject().put("status", status));
    }

    // ---------------- 4. new booking / new inquiry (create only) ----------------

    static String newId() {
        String a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
        java.security.SecureRandom r = new java.security.SecureRandom();
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < 20; i++) b.append(a.charAt(r.nextInt(a.length())));
        return b.toString();
    }

    /** A create write: fails if a document with this id is already there, so nothing is ever overwritten. */
    static JSONObject create(String name, JSONObject plain) throws Exception {
        JSONObject f = new JSONObject();
        Iterator<String> it = plain.keys();
        while (it.hasNext()) { String k = it.next(); f.put(k, Fire.enc(plain.get(k))); }
        return new JSONObject().put("update", new JSONObject().put("name", name).put("fields", f))
                .put("currentDocument", new JSONObject().put("exists", false));
    }

    /** Pricing settings of the Accounts app (settings/tourPricing), with its defaults. */
    public static double[] pricing() {
        double[] p = {13999, 15999, 3000, 50, 75};
        try {
            JSONObject f = raw("settings/tourPricing").getJSONObject("fields");
            String[] k = {"sleeperPrice", "acTrainPrice", "coupleRoomSurcharge", "child5To7Percent", "child8To11Percent"};
            for (int i = 0; i < k.length; i++) if (f.has(k[i])) p[i] = rawNum(f, k[i]);
        } catch (Exception ignored) {}
        return p;
    }

    /**
     * Same as addTourBooking in the Accounts app: new tourBookings doc + batch bookedSeats + wallet balance
     * (one commit, all or nothing) + confirmed_bookings sync + audit log. Returns the new booking id.
     */
    public static String addBooking(JSONObject d, String staff) throws Exception {
        String id = newId();
        String now = isoNow();
        double total = d.optDouble("totalAmount", 0), adv = d.optDouble("advancePaid", 0);
        if (total <= 0) throw new Exception("Enter total amount");
        double pending = Math.max(0, total - adv);
        String number = "SZ-TOUR-" + (1000 + new java.util.Random().nextInt(9000));
        String mode = d.optString("paymentMode", "Online");
        String walletName = d.optString("walletName", "Rizwan (Tour)");
        JSONObject b = new JSONObject(d.toString());
        b.put("bookingNumber", number)
                .put("monthKey", d.optString("tourDate", now).substring(0, 7))
                .put("totalAmount", n(total)).put("advancePaid", n(adv))
                .put("pendingAmount", n(pending)).put("balanceDue", n(pending))
                .put("paymentStatus", pending == 0 ? "Paid" : adv > 0 ? "Partial" : "Due")
                .put("paymentMethod", "Online".equals(mode) || "UPI".equals(mode) ? "UPI" : "Cash")
                .put("bookingStatus", "Confirmed")
                .put("createdAt", now).put("updatedAt", now);
        if (!b.has("packageCategory")) b.put("packageCategory", "Deluxe");
        JSONArray hist = new JSONArray();
        if (adv > 0) {
            hist.put(new JSONObject().put("id", "adv-" + System.currentTimeMillis()).put("amount", n(adv)).put("date", now)
                    .put("walletName", walletName).put("paymentMode", mode)
                    .put("paymentMethod", "Online".equals(mode) || "UPI".equals(mode) ? "UPI" : "Cash")
                    .put("notes", "Initial Booking Advance").put("receivedBy", d.optString("bookedBy", staff)));
            b.put("lastPaymentDate", now);
        }
        b.put("paymentHistory", hist);
        for (int attempt = 0; ; attempt++) {
            JSONArray writes = new JSONArray();
            writes.put(create(PROJECT + "/tourBookings/" + id, b));
            String batchId = d.optString("tourBatchId", "");
            if (batchId.length() > 0) {
                JSONObject bt = raw("tourBatches/" + batchId);
                double booked = rawNum(bt.getJSONObject("fields"), "bookedSeats");
                writes.put(update(bt.getString("name"), new JSONObject()
                        .put("bookedSeats", Fire.enc(n(booked + d.optDouble("membersCount", 1))))
                        .put("updatedAt", Fire.s(now)), bt.getString("updateTime")));
            }
            if (adv > 0) {
                JSONObject w = findTourWallet(new JSONObject(Fire.get(DOCS + "wallets?pageSize=300&key=" + Fire.CRM_KEY)).optJSONArray("documents"), walletName);
                if (w != null) {
                    double bal = rawNum(w.getJSONObject("fields"), "currentBalance");
                    writes.put(update(w.getString("name"), new JSONObject()
                            .put("currentBalance", Fire.enc(n(bal + adv)))
                            .put("updatedAt", Fire.s(now)), w.getString("updateTime")));
                }
            }
            try { commit(writes); break; }
            catch (Exception e) {
                if (conflict(e) && attempt < 3) continue;
                throw e;
            }
        }
        syncConfirmed(id, b, null);
        audit(user(staff), "CREATE_TOUR_BOOKING", "tourBookings", id, new JSONObject()
                .put("bookingNumber", number).put("customerName", d.optString("customerName"))
                .put("tourBatchTitle", d.optString("tourBatchTitle")).put("membersCount", d.optInt("membersCount", 1))
                .put("totalAmount", n(total)).put("advancePaid", n(adv)).put("walletName", walletName)
                .put("source", "Sanzari Staff app"));
        return id;
    }

    /** Same as addTourInquiry: a new tourInquiries doc + audit log. */
    public static String addInquiry(JSONObject d, String staff) throws Exception {
        String id = newId();
        String now = isoNow();
        JSONObject q = new JSONObject(d.toString());
        String ms = String.valueOf(System.currentTimeMillis());
        q.put("inquiryNumber", "INQ-" + ms.substring(ms.length() - 4)).put("createdAt", now).put("updatedAt", now);
        commit(new JSONArray().put(create(PROJECT + "/tourInquiries/" + id, q)));
        audit(user(staff), "ADD_TOUR_INQUIRY", "tourInquiries", id, q);
        return id;
    }
}
