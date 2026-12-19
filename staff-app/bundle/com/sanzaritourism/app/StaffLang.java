package com.sanzaritourism.app;

import android.content.Context;

import java.util.HashMap;
import java.util.Map;

/**
 * Language of everything that goes to a customer: receipt image, receipt text and the WhatsApp due reminder.
 * The app screens are in English. Saved on the phone (More > Message language), English by default,
 * and can be changed for one receipt in the share sheet.
 */
final class StaffLang {
    static final String[] CODES = {"en", "hi", "gu", "hl"};
    static final String[] NAMES = {"English", "हिंदी", "ગુજરાતી", "Hinglish"};
    static final String[] LABELS = {"English", "Hindi", "Gujarati", "Hinglish"};

    private StaffLang() {}

    static String get(Context c) {
        String v = c.getSharedPreferences("sanzari_staff", Context.MODE_PRIVATE).getString("msgLang", "en");
        return idx(v) >= 0 ? v : "en";
    }

    static void set(Context c, String code) {
        c.getSharedPreferences("sanzari_staff", Context.MODE_PRIVATE).edit().putString("msgLang", code).apply();
    }

    static int idx(String code) {
        for (int i = 0; i < CODES.length; i++) if (CODES[i].equals(code)) return i;
        return -1;
    }

    static String label(String code) { int i = idx(code); return i < 0 ? "English" : LABELS[i]; }

    // English -> {Hindi, Gujarati, Hinglish}
    static final Map<String, String[]> T = new HashMap<String, String[]>();
    static void put(String en, String hi, String gu, String hl) { T.put(en, new String[]{hi, gu, hl}); }
    static {
        put("PAYMENT RECEIPT", "भुगतान रसीद", "ચુકવણી રસીદ", "PAYMENT RECEIPT");
        put("Total received", "कुल प्राप्त राशि", "કુલ મળેલ રકમ", "Total mila");
        put("FULLY PAID", "पूरा भुगतान", "પૂરી ચુકવણી", "PURA PAID");
        put("DUE ", "बाकी ", "બાકી ", "BAAKI ");
        put("Customer", "ग्राहक", "ગ્રાહક", "Customer");
        put("Booking no.", "बुकिंग नं.", "બુકિંગ નં.", "Booking no.");
        put("Tour", "टूर", "ટૂર", "Tour");
        put("Tour date", "टूर की तारीख", "ટૂરની તારીખ", "Tour date");
        put("Passengers", "यात्री", "મુસાફરો", "Passengers");
        put(" pax", " यात्री", " મુસાફર", " log");
        put("PAYMENTS", "भुगतान", "ચુકવણીઓ", "PAYMENTS");
        put("Payments", "भुगतान", "ચુકવણીઓ", "Payments");
        put("No payments yet", "अभी कोई भुगतान नहीं", "હજુ કોઈ ચુકવણી નથી", "Abhi koi payment nahi");
        put("Total", "कुल", "કુલ", "Total");
        put("Received", "प्राप्त", "મળેલ", "Mila");
        put("Due", "बाकी", "બાકી", "Baaki");
        put("Due ", "बाकी ", "બાકી ", "Baaki ");
        put("Due: ₹0", "बाकी: ₹0", "બાકી: ₹0", "Baaki: ₹0");
        put("Thank you! Have a great trip.", "धन्यवाद! आपकी यात्रा शुभ हो।", "આભાર! આપની યાત્રા શુભ રહે.", "Thank you! Aapki trip mast rahe.");
        put("Please clear the due amount before the tour. Thank you!", "कृपया टूर से पहले बाकी राशि जमा करें। धन्यवाद!", "કૃપા કરીને ટૂર પહેલાં બાકી રકમ જમા કરાવો. આભાર!", "Tour se pehle baaki amount jama kar dein. Thank you!");
        put("PAYMENT PASS", "भुगतान पास", "ચુકવણી પાસ", "PAYMENT PASS");
        put("PART PAID", "आंशिक भुगतान", "આંશિક ચુકવણી", "PART PAID");
        put("PASSENGER", "यात्री", "મુસાફર", "PASSENGER");
        put("BOOKING NO.", "बुकिंग नं.", "બુકિંગ નં.", "BOOKING NO.");
        put("TOUR DATE", "टूर की तारीख", "ટૂરની તારીખ", "TOUR DATE");
        put("PAX · CLASS", "यात्री · क्लास", "મુસાફર · ક્લાસ", "LOG · CLASS");
        put("TOTAL", "कुल", "કુલ", "TOTAL");
        put("RECEIVED", "प्राप्त", "મળેલ", "MILA");
        put("DUE", "बाकी", "બાકી", "BAAKI");
        put("TRIP INVOICE", "यात्रा बिल", "યાત્રા બિલ", "TRIP INVOICE");
        put("Per person", "प्रति व्यक्ति", "વ્યક્તિ દીઠ", "Per person");
        put("Payment status", "भुगतान की स्थिति", "ચુકવણીની સ્થિતિ", "Payment status");
        put("PAID", "पूरा भुगतान", "ચૂકવાયેલ", "PAID");
        put("UNPAID", "बाकी", "બાકી", "BAAKI");
        put("Booked", "बुक", "બુક", "Booked");
        put("Advance", "एडवांस", "એડવાન્સ", "Advance");
        put("50% paid", "50% भुगतान", "50% ચૂકવેલ", "50% paid");
        put("Full paid", "पूरा भुगतान", "પૂરું ચૂકવેલ", "Full paid");
        put("Paid", "भुगतान", "ચૂકવેલ", "Paid");
        put("Unpaid", "बाकी", "બાકી", "Baaki");
        put("Payment", "भुगतान", "ચુકવણી", "Payment");
        put("Full payment received", "पूरा भुगतान मिल गया", "પૂરી ચુકવણી મળી ગઈ", "Puri payment mil gayi");
        put("Please clear before the tour", "कृपया टूर से पहले जमा करें", "કૃપા કરીને ટૂર પહેલાં જમા કરાવો", "Tour se pehle jama kar dein");
        put("RECEIPT", "रसीद", "રસીદ", "RECEIPT");
        put("Payment received", "भुगतान मिला", "ચુકવણી મળી", "Payment mila");
        put("Thank you for travelling with Sanzari Tourism", "Sanzari Tourism के साथ यात्रा के लिए धन्यवाद", "Sanzari Tourism સાથે મુસાફરી બદલ આભાર", "Sanzari Tourism ke saath travel ke liye thank you");
        put("Please clear the due payment before the tour", "कृपया टूर से पहले बाकी भुगतान करें", "કૃપા કરીને ટૂર પહેલાં બાકી ચુકવણી કરો", "Tour se pehle baaki payment clear kar dein");
        put("% paid", "% भुगतान", "% ચૂકવેલ", "% paid");
        put("Tour Receipt", "टूर रसीद", "ટૂર રસીદ", "Tour Receipt");
    }

    /** The text in the given language (English when there is no translation). */
    static String t(String lang, String en) {
        int i = idx(lang);
        if (i <= 0) return en;
        String[] r = T.get(en);
        return r == null ? en : r[i - 1];
    }

    // ---------------- WhatsApp texts ----------------

    /** Polite due reminder for WhatsApp. */
    static String reminder(String lang, String name, String tour, String date, String booking, String due) {
        String office = "\nOffice: +91 63551 35992";
        if ("hi".equals(lang))
            return "*Sanzari Tourism*\nप्रिय " + name + " जी, आपकी " + tour + " टूर (" + date + ", बुकिंग " + booking + ") का *" + due
                    + "* बाकी है। कृपया टूर से पहले जमा कर दें। धन्यवाद!" + office;
        if ("gu".equals(lang))
            return "*Sanzari Tourism*\n" + name + " જી, આપની " + tour + " ટૂર (" + date + ", બુકિંગ " + booking + ") ના *" + due
                    + "* બાકી છે. કૃપા કરીને ટૂર પહેલાં જમા કરાવી દેશો. આભાર!" + office;
        if ("hl".equals(lang))
            return "*Sanzari Tourism*\n" + name + " ji, aapki " + tour + " tour (" + date + ", booking " + booking + ") ka *" + due
                    + "* baaki hai. Kripya tour se pehle jama kar dein. Thank you!" + office;
        return "*Sanzari Tourism*\nDear " + name + ", for your " + tour + " tour (" + date + ", booking " + booking + "), *" + due
                + "* is still due. Please clear it before the tour. Thank you!" + office;
    }

    /** Short booking summary for WhatsApp ("Send as text"). */
    static String summary(String lang, String booking, String name, String tour, String date, long pax, String total, String paid, String due) {
        boolean full = due == null;
        if ("hi".equals(lang))
            return "*Sanzari Tourism · बुकिंग " + booking + "*\n" + name + "\n" + tour + " · " + date + " · " + pax + " यात्री\n"
                    + "कुल " + total + " · जमा " + paid + (full ? " · पूरा भुगतान" : " · बाकी " + due);
        if ("gu".equals(lang))
            return "*Sanzari Tourism · બુકિંગ " + booking + "*\n" + name + "\n" + tour + " · " + date + " · " + pax + " મુસાફર\n"
                    + "કુલ " + total + " · જમા " + paid + (full ? " · પૂરી ચુકવણી" : " · બાકી " + due);
        if ("hl".equals(lang))
            return "*Sanzari Tourism · Booking " + booking + "*\n" + name + "\n" + tour + " · " + date + " · " + pax + " log\n"
                    + "Total " + total + " · Jama " + paid + (full ? " · Pura paid" : " · Baaki " + due);
        return "*Sanzari Tourism · Booking " + booking + "*\n" + name + "\n" + tour + " · " + date + " · " + pax + " passengers\n"
                + "Total " + total + " · Paid " + paid + (full ? " · Fully paid" : " · Due " + due);
    }
}
