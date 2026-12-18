package com.sanzaritourism.app;

import android.content.Context;
import android.graphics.Typeface;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * App language: English (default), Gujarati or Hinglish.
 * Screens are written with Hinglish/English text; U.text() passes every string through t(),
 * which looks it up here. Text that is not in the table (names, data from the website) shows as is.
 */
public final class L {
    public static final int EN = 0, GU = 1, HN = 2;
    public static int lang = EN;
    static boolean loaded = false;
    private L() {}

    static final Map<String, String[]> M = new HashMap<String, String[]>();
    /** Admin panel edits (appConfig/texts): src -> [en, gu, hn]; empty entries fall back to the table. */
    static final Map<String, String[]> OV = new HashMap<String, String[]>();

    public static void setOverrides(org.json.JSONObject o) {
        OV.clear();
        if (o == null) return;
        java.util.Iterator<String> it = o.keys();
        while (it.hasNext()) {
            String k = it.next();
            org.json.JSONArray a = o.optJSONArray(k);
            if (a != null) OV.put(k, new String[]{a.optString(0, ""), a.optString(1, ""), a.optString(2, "")});
        }
    }

    /** Every text in the app, sorted by its source text (admin editor). */
    public static java.util.List<String> keys() {
        java.util.List<String> k = new java.util.ArrayList<String>(M.keySet());
        java.util.Collections.sort(k, String.CASE_INSENSITIVE_ORDER);
        return k;
    }

    /** Built-in [en, gu, hn] for a text (hn falls back to src). */
    public static String[] builtIn(String src) {
        String[] v = M.get(src);
        if (v == null) return new String[]{src, "", src};
        return new String[]{v[0] == null ? src : v[0], v[1] == null ? "" : v[1], v[2] == null ? src : v[2]};
    }

    /** src, English, Gujarati, Hinglish (null = same as src). */
    static void e(String src, String en, String gu) { M.put(src, new String[]{en, gu, null}); }
    static void e(String src, String en, String gu, String hn) { M.put(src, new String[]{en, gu, hn}); }

    public static void ensure(Context c) {
        if (loaded || c == null) return;
        loaded = true;
        try { lang = Live.prefs(c).getInt("lang", EN); } catch (Throwable ignored) {}
    }

    public static void set(Context c, int l) {
        lang = l;
        loaded = true;
        Live.prefs(c).edit().putInt("lang", l).apply();
    }

    public static String t(Context c, String s) { ensure(c); return t(s); }

    public static String t(String s) {
        if (s == null) return null;
        String[] ov = OV.get(s);
        if (ov != null) {
            String o = ov[lang == EN ? 0 : lang == GU ? 1 : 2];
            if (o != null && o.length() > 0) return o;
        }
        String[] v = M.get(s);
        if (v == null) return s;
        String out = lang == EN ? v[0] : lang == GU ? v[1] : v[2];
        return out == null ? s : out;
    }

    /** Translated format string, e.g. f("%d din baaki", 5). */
    public static String f(String key, Object... args) {
        return String.format(Locale.US, t(key), args);
    }

    public static Locale locale() {
        return lang == GU ? new Locale("gu", "IN") : Locale.ENGLISH;
    }

    static boolean gujarati(String s) {
        if (s == null) return false;
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch >= 0x0A80 && ch <= 0x0AFF) return true;
        }
        return false;
    }

    /** Hind Vadodara for Gujarati text, the normal font for everything else. */
    public static Typeface face(Context c, String s, Typeface normal) {
        if (!gujarati(s)) return normal;
        Fonts.init(c);
        return Fonts.GU;
    }

    static {
        LCab.load();
        // ---------- My Trip notifications ----------
        e("%s, your Kashmir trip on %s is saved", "%s, your Kashmir trip on %s is saved", "%s, તમારી %s ની કાશ્મીર ટ્રિપ સેવ થઈ ગઈ", "%s, aapki %s ki Kashmir trip save ho gayi");
        e("All tour updates and tickets will come here.", "All tour updates and tickets will come here.", "ટૂરના બધા અપડેટ અને ટિકિટ અહીં આવશે.", "Tour ke saare updates aur tickets yahan aayenge.");
        e("Kashmir in 15 days, %s!", "Kashmir in 15 days, %s!", "%s, 15 દિવસમાં કાશ્મીર!", "%s, 15 din me Kashmir!");
        e("Start your packing checklist in My Trip.", "Start your packing checklist in My Trip.", "મારી ટ્રિપમાં પેકિંગ ચેકલિસ્ટ શરૂ કરો.", "My Trip me packing checklist shuru karo.");
        e("1 week to go, %s!", "1 week to go, %s!", "%s, હવે ફક્ત 1 અઠવાડિયું!", "%s, bas 1 hafta baaki!");
        e("Warm clothes, ID card and medicines ready?", "Warm clothes, ID card and medicines ready?", "ગરમ કપડાં, ID કાર્ડ અને દવા તૈયાર?", "Garam kapde, ID card aur dawai ready?");
        e("Kashmir is cold right now", "Kashmir is cold right now", "કાશ્મીરમાં અત્યારે ઠંડી છે", "Kashmir me abhi thand hai");
        e("Pack thermals, gloves, cap and grip shoes.", "Pack thermals, gloves, cap and grip shoes.", "થર્મલ, હાથમોજાં, ટોપી અને ગ્રિપ શૂઝ રાખજો.", "Thermal, gloves, topi aur grip shoes rakhna.");
        e("Your tour starts in 2 days, %s!", "Your tour starts in 2 days, %s!", "%s, તમારી ટૂર 2 દિવસમાં શરૂ!", "%s, aapka tour 2 din me shuru!");
        e("Kashmir Group Tour · %s", "Kashmir Group Tour · %s", "કાશ્મીર ગ્રુપ ટૂર · %s", "Kashmir Group Tour · %s");
        e("Tomorrow is the day, %s!", "Tomorrow is the day, %s!", "%s, કાલે નીકળવાનું છે!", "%s, kal nikalna hai!");
        e("Download your tickets so they open without internet.", "Download your tickets so they open without internet.", "ટિકિટ ડાઉનલોડ કરી લો, જેથી ઇન્ટરનેટ વગર પણ ખુલે.", "Tickets download kar lo, bina internet bhi khulenge.");
        e("Your Kashmir tour starts today", "Your Kashmir tour starts today", "આજે તમારી કાશ્મીર ટૂર શરૂ", "Aaj aapka Kashmir tour shuru");
        e("Trip Helpline: Rizwan. Have a great trip!", "Trip Helpline: Rizwan. Have a great trip!", "ટ્રિપ હેલ્પલાઇન: રિઝવાન. શુભ યાત્રા!", "Trip Helpline: Rizwan. Safar shubh ho!");
        e("Day %d: %s today", "Day %d: %s today", "દિવસ %d: આજે %s", "Din %d: aaj %s");
        e("Welcome home, %s!", "Welcome home, %s!", "%s, ઘરે સ્વાગત છે!", "%s, ghar me swagat hai!");
        e("How was your trip? Tap to give us a Google review.", "How was your trip? Tap to give us a Google review.", "ટ્રિપ કેવી રહી? Google review આપવા ટેપ કરો.", "Trip kaisi rahi? Google review dene ke liye tap karo.");
        e("Your flight ticket is ready", "Your flight ticket is ready", "તમારી ફ્લાઇટ ટિકિટ તૈયાર છે", "Aapka flight ticket ready hai");
        e("Your return train ticket is ready", "Your return train ticket is ready", "તમારી રિટર્ન ટ્રેન ટિકિટ તૈયાર છે", "Aapka return train ticket ready hai");
        e("Your train ticket %s is ready", "Your train ticket %s is ready", "તમારી ટ્રેન ટિકિટ (%s) તૈયાર છે", "Aapka train ticket (%s) ready hai");
        e("to %s", "to %s", "%s સુધી", "%s tak");
        e("from %s", "from %s", "%s થી", "%s se");
        e("Seat confirmed!", "Seat confirmed!", "સીટ કન્ફર્મ થઈ ગઈ!", "Seat confirm ho gayi!");
        e("Seat status changed", "Seat status changed", "સીટનું સ્ટેટસ બદલાયું", "Seat ka status badla");
        e("Tap to download.", "Tap to download.", "ડાઉનલોડ કરવા ટેપ કરો.", "Download ke liye tap karo.");
        e("Your return train is tomorrow", "Your return train is tomorrow", "તમારી રિટર્ન ટ્રેન કાલે છે", "Aapki return train kal hai");
        e("Your ticket PDF will be removed in 7 days", "Your ticket PDF will be removed in 7 days", "તમારી ટિકિટ PDF 7 દિવસમાં હટી જશે", "Aapki ticket PDF 7 din me hat jayegi");
        e("Download it now if you want to keep it.", "Download it now if you want to keep it.", "રાખવી હોય તો હમણાં ડાઉનલોડ કરી લો.", "Rakhni hai to abhi download kar lo.");
        e("Tour updates", "Tour updates", "ટૂર અપડેટ", "Tour updates");
        e("Your trip, tickets and office updates", "Your trip, tickets and office updates", "તમારી ટ્રિપ, ટિકિટ અને ઓફિસના અપડેટ", "Aapki trip, tickets aur office ke updates");
        e("Tour update", "Tour update", "ટૂર અપડેટ", "Tour update");
        e("%d NEW", "%d NEW", "%d નવા", "%d NAYE");
        e("See all", "See all", "બધા જુઓ", "Sab dekho");
        e("Mark all read", "Mark all read", "બધું વાંચ્યું", "Sab padh liya");
        e("All", "All", "બધા", "Sab");
        e("Reminders", "Reminders", "રિમાઇન્ડર", "Reminders");
        e("Office updates, tickets and reminders for your tour will show here.", "Office updates, tickets and reminders for your tour will show here.", "ઓફિસના અપડેટ, ટિકિટ અને ટૂરના રિમાઇન્ડર અહીં દેખાશે.", "Office ke updates, tickets aur tour ke reminders yahan dikhenge.");
        e("Update the app from Play Store to get these on your phone.", "Update the app from Play Store to get these on your phone.", "ફોન પર મેળવવા Play Store થી એપ અપડેટ કરો.", "Phone pe paane ke liye Play Store se app update karo.");
        e("Update the app to get these as phone notifications.", "Update the app to get these as phone notifications.", "ફોન નોટિફિકેશન માટે એપ અપડેટ કરો.", "Phone notification ke liye app update karo.");
        e("Notifications are off. Tap to turn on.", "Notifications are off. Tap to turn on.", "નોટિફિકેશન બંધ છે. ચાલુ કરવા ટેપ કરો.", "Notifications band hain. Chalu karne ke liye tap karo.");
        e("Time change", "Time change", "સમય બદલાયો", "Time change");
        e("Bus / Train", "Bus / Train", "બસ / ટ્રેન", "Bus / Train");
        e("Weather", "Weather", "હવામાન", "Mausam");
        e("Payment", "Payment", "પેમેન્ટ", "Payment");
        e("Update", "Update", "અપડેટ", "Update");
        e("Your group, tickets and reminders", "Your group, tickets and reminders", "તમારું ગ્રુપ, ટિકિટ અને રિમાઇન્ડર", "Aapka group, tickets aur reminders");
        e("Coach", "Coach", "કોચ", "Coach");
        e("Seat", "Seat", "સીટ", "Seat");
        e("Hotel", "Hotel", "હોટેલ", "Hotel");
        // ---------- tabs, common ----------
        e("Home", "Home", "હોમ");
        e("Tours", "Tours", "ટૂર્સ");
        e("My Trip", "My Trip", "મારી ટ્રિપ");
        e("Contact", "Contact", "સંપર્ક");
        e("Call", "Call", "કૉલ");
        e("WhatsApp", "WhatsApp", "WhatsApp");
        e("Enquiry", "Enquiry", "પૂછપરછ");
        e("Map", "Map", "નકશો");
        e("Share", "Share", "શેર");
        e("Price", "Price", "કિંમત");
        e("Route", "Route", "રૂટ");
        e("Photos", "Photos", "ફોટા");
        e("Duration", "Duration", "સમયગાળો");
        e("Group", "Group", "ગ્રુપ");
        e("Office", "Office", "ઑફિસ");
        e("Download", "Download", "ડાઉનલોડ");
        e("Din", "Days", "દિવસ");
        e("Ghante", "Hours", "કલાક");
        e("Min", "Min", "મિનિટ");
        e("Sec", "Sec", "સેકન્ડ");
        e("Good morning", "Good morning", "સુપ્રભાત");
        e("Good afternoon", "Good afternoon", "નમસ્તે");
        e("Good evening", "Good evening", "શુભ સાંજ");
        e("Baad me", "Later", "પછી");
        e("Haan, abhi", "Yes, now", "હા, હમણાં");
        e("App update ready ✨", "App update ready ✨", "એપ અપડેટ તૈયાર છે ✨");
        e("Naya update download ho gaya hai. Abhi dekhna hai?", "A new update has been downloaded. See it now?", "નવું અપડેટ ડાઉનલોડ થઈ ગયું છે. હમણાં જોવું છે?");
        e("Update check ho raha hai…", "Checking for updates…", "અપડેટ ચેક થઈ રહ્યું છે…");
        e("Bahar jaane ke liye dobara Back dabayein", "Press Back again to exit", "બહાર જવા માટે ફરી Back દબાવો");
        e("App latest hai ✔", "The app is up to date ✔", "એપ લેટેસ્ટ છે ✔");
        e("Naya update aaya hai 🎉", "A new update is here 🎉", "નવું અપડેટ આવ્યું છે 🎉");
        e("Naye features aur sudhar.", "New features and fixes.", "નવા ફીચર્સ અને સુધારા.");
        e("Update karo", "Update", "અપડેટ કરો");
        e("Naya version aa gaya hai", "A new version is out", "નવું વર્ઝન આવી ગયું છે");
        e("Purane version me kuch cheezein sahi kaam nahi karengi. Abhi update karo, 1 minute lagega.", "Some things may not work in this old version. Update now, it takes a minute.", "જૂના વર્ઝનમાં અમુક વસ્તુઓ બરાબર નહીં ચાલે. હમણાં અપડેટ કરો, 1 મિનિટ લાગશે.");
        e("Ye update zaroori hai. App chalane ke liye update karo.", "This update is required. Please update to keep using the app.", "આ અપડેટ જરૂરી છે. એપ વાપરવા માટે અપડેટ કરો.");
        e("Abhi update karo", "Update now", "હમણાં અપડેટ કરો");
        e("Aapka version", "Your version", "તમારું વર્ઝન");
        e("Naya version", "New version", "નવું વર્ઝન");
        e("Google Play se free update", "Free update from Google Play", "Google Play પરથી ફ્રી અપડેટ");
        e("Kya naya hai", "What's new", "નવું શું છે");
        e("Update check nahi ho paya. Internet check karo.", "Couldn't check for updates. Check your internet.", "અપડેટ ચેક ન થયું. ઇન્ટરનેટ ચેક કરો.");
        e("Download nahi hua. Dobara try karo.", "Download failed. Please try again.", "ડાઉનલોડ ન થયું. ફરી પ્રયત્ન કરો.");
        e("Install nahi khula: ", "Couldn't open the installer: ", "ઇન્સ્ટોલ ન ખૂલ્યું: ");
        e("Is link ke liye koi app nahi mila", "No app found to open this link", "આ લિંક માટે કોઈ એપ ન મળી");
        e("Video nahi chal raha. Internet check karo.", "Video won't play. Check your internet.", "વિડિયો નથી ચાલતો. ઇન્ટરનેટ ચેક કરો.");
        e("Dobara try karo", "Try again", "ફરી પ્રયત્ન કરો");
        e("WhatsApp karo", "WhatsApp us", "WhatsApp કરો");

        // ---------- home ----------
        e("Kahan ghoomne chalein?", "Where shall we travel?", "ક્યાં ફરવા જઈશું?");
        e("Agle group departures", "Next group departures", "આગામી ગ્રુપ પ્રસ્થાન");
        e("Bhuj se Kashmir. Date chuno aur WhatsApp pe seat book karo.", "Bhuj to Kashmir. Pick a date and book your seat on WhatsApp.", "ભુજથી કાશ્મીર. તારીખ પસંદ કરો અને WhatsApp પર સીટ બુક કરો.");
        e("Naye group dates jald aa rahe hain. WhatsApp karke pooch lo.", "New group dates are coming soon. Ask us on WhatsApp.", "નવી ગ્રુપ તારીખો જલ્દી આવે છે. WhatsApp પર પૂછી લો.");
        e("9 din, 15 jagah", "9 days, 15 places", "9 દિવસ, 15 જગ્યા");
        e("Kashmir Group Tour ka poora route", "The full Kashmir Group Tour route", "કાશ્મીર ગ્રુપ ટૂરનો આખો રૂટ");
        e("Aur packages", "More packages", "વધુ પેકેજ");
        e("Private aur family tours", "Private and family tours", "પ્રાઇવેટ અને ફેમિલી ટૂર");
        e("Guests kya kehte hain", "What guests say", "મહેમાનો શું કહે છે");
        e("Hamare Kashmir group ke asli guests", "Real guests from our Kashmir groups", "અમારા કાશ્મીર ગ્રુપના સાચા મહેમાનો");
        e("Kyun Sanzari?", "Why Sanzari?", "સનઝરી કેમ?");
        e("Since 1990", "Since 1990", "1990 થી");
        e("Mobile number se trip dhoondo", "Find your trip by mobile number", "મોબાઇલ નંબરથી ટ્રીપ શોધો");
        e("Booking wala number daalo. Aapka group, date aur ticket apne aap aa jayenge.", "Enter the number you booked with. Your group, date and ticket will show up on their own.", "બુકિંગ વાળો નંબર નાખો. તમારું ગ્રુપ, તારીખ અને ટિકિટ આપોઆપ આવી જશે.");
        e("Trip dhoondo", "Find my trip", "ટ્રીપ શોધો");
        e("Dhoondh rahe hain…", "Searching…", "શોધી રહ્યા છીએ…");
        e("10 digit ka number daalo", "Enter a 10 digit number", "10 આંકડાનો નંબર નાખો");
        e("Ye number list me nahi mila. Neeche khud add karo ya WhatsApp karo.", "We couldn't find this number. Add your trip below or message us on WhatsApp.", "આ નંબર લિસ્ટમાં ન મળ્યો. નીચે જાતે ઉમેરો અથવા WhatsApp કરો.");
        e("Internet check karke dobara try karo.", "Check your internet and try again.", "ઇન્ટરનેટ ચેક કરીને ફરી ટ્રાય કરો.");
        e("Ya khud add karo", "Or add it yourself", "અથવા જાતે ઉમેરો");
        e("Since 1990 · Bhuj, Kutch", "Since 1990 · Bhuj, Kutch", "1990 થી · ભુજ, કચ્છ");
        e("Made with ♥ in Kutch", "Made with ♥ in Kutch", "કચ્છમાં ♥ થી બનાવેલું");
        e("Safar ka din", "Travel day", "મુસાફરીનો દિવસ");
        e("Kashmir", "Kashmir", "કાશ્મીર");
        e("35+ saal ka bharosa", "35+ years of trust", "35+ વર્ષનો વિશ્વાસ");
        e("Family safe", "Family safe", "ફેમિલી માટે સલામત");
        e("Poora group saath", "The whole group together", "આખું ગ્રુપ સાથે");
        e("Bhuj office", "Bhuj office", "ભુજ ઑફિસ");
        e("Milne aa sakte ho", "Come and meet us", "મળવા આવી શકો છો");
        e("Sanzari Tourism · Office 210, Laxmi Chambers, New Station Road, Bhuj, Kutch", "Sanzari Tourism · Office 210, Laxmi Chambers, New Station Road, Bhuj, Kutch", "સનઝરી ટૂરિઝમ · ઑફિસ 210, લક્ષ્મી ચેમ્બર્સ, ન્યૂ સ્ટેશન રોડ, ભુજ, કચ્છ");
        e("❄  Winter 2026", "❄  Winter 2026", "❄  શિયાળો 2026");
        e("Agla group: %s · bas itna time baaki", "Next group: %s · time left", "આગામી ગ્રુપ: %s · બસ આટલો સમય બાકી");
        e("Seat book karo", "Book a seat", "સીટ બુક કરો");
        e("%s se", "From %s", "%s થી");
        e("Kutch Bus Timetable", "Kutch Bus Timetable", "કચ્છ બસ ટાઇમટેબલ");
        e("Har ST bus ka time", "Every ST bus time", "દરેક ST બસનો સમય");
        e("Where is my train", "Where is my train", "મારી ટ્રેન ક્યાં છે");
        e("Train kahan pahunchi", "Live train location", "ટ્રેન ક્યાં પહોંચી");
        e("PNR Check", "PNR Check", "PNR ચેક");
        e("Seat confirm hui?", "Is my seat confirmed?", "સીટ કન્ફર્મ થઈ?");
        e("10 digit PNR daalo, seat aur WL status turant", "Enter your 10 digit PNR for seat and WL status", "10 અંકનો PNR લખો, સીટ અને WL સ્ટેટસ તરત");
        e("Train number daalo, live jagah aur late time dekho", "Enter the train number to see where it is and how late", "ટ્રેન નંબર લખો, લાઇવ જગ્યા અને મોડું જુઓ");
        e("PNR number", "PNR number", "PNR નંબર");
        e("Train number", "Train number", "ટ્રેન નંબર");
        e("Mera PNR", "My PNR", "મારો PNR");
        e("Meri train", "My train", "મારી ટ્રેન");
        e("Status check karo", "Check status", "સ્ટેટસ ચેક કરો");
        e("Live status dekho", "See live status", "લાઇવ સ્ટેટસ જુઓ");
        e("PNR 10 digit ka hota hai. Ticket ke upar dekho.", "A PNR has 10 digits. Check the top of your ticket.", "PNR 10 અંકનો હોય છે. ટિકિટ ઉપર જુઓ.");
        e("Train number 5 digit ka hota hai, jaise 19116.", "A train number has 5 digits, like 19116.", "ટ્રેન નંબર 5 અંકનો હોય છે, જેમ કે 19116.");
        e("Status ConfirmTkt ki free service se aata hai. Final status IRCTC ka hi maana jayega.", "Status comes from ConfirmTkt's free service. IRCTC's status is final.", "સ્ટેટસ ConfirmTkt ની ફ્રી સેવાથી આવે છે. અંતિમ સ્ટેટસ IRCTC નું જ માન્ય.");
        e("Live status Indian Railways (NTES) ke free data se aata hai. Kabhi kabhi 5-10 min purana ho sakta hai.", "Live status comes from Indian Railways (NTES) free data. It can be 5-10 minutes old.", "લાઇવ સ્ટેટસ ભારતીય રેલવે (NTES) ના ફ્રી ડેટાથી આવે છે. ક્યારેક 5-10 મિનિટ જૂનું હોઈ શકે.");
        e("Live status", "Live status", "લાઇવ સ્ટેટસ");
        e("Browser", "Browser", "બ્રાઉઝર");
        e("PNR status la rahe hain...", "Getting PNR status...", "PNR સ્ટેટસ લાવી રહ્યા છીએ...");
        e("Ye PNR purana ho gaya hai (safar khatam), ab status nahi milta.", "This PNR has expired (journey over), so no status now.", "આ PNR જૂનો થઈ ગયો છે (મુસાફરી પૂરી), હવે સ્ટેટસ નથી મળતું.");
        e("Ye PNR galat lag raha hai. Ticket pe 10 digit PNR dobara dekho.", "This PNR looks wrong. Check the 10 digit PNR on your ticket.", "આ PNR ખોટો લાગે છે. ટિકિટ પર 10 અંકનો PNR ફરી જુઓ.");
        e("Abhi status nahi mil paya. Thodi der baad try karo ya ConfirmTkt pe dekho.", "Couldn't get the status right now. Try again soon or check on ConfirmTkt.", "હમણાં સ્ટેટસ ન મળ્યું. થોડી વાર પછી ફરી કરો અથવા ConfirmTkt પર જુઓ.");
        e("ConfirmTkt pe dekho", "Check on ConfirmTkt", "ConfirmTkt પર જુઓ");
        e("Chart ban gaya", "Chart prepared", "ચાર્ટ બની ગયો");
        e("Chart abhi nahi bana", "Chart not prepared yet", "ચાર્ટ હજી નથી બન્યો");
        e("Train cancel hai", "Train is cancelled", "ટ્રેન રદ છે");
        e("Passenger", "Passenger", "મુસાફર");
        e("Booking ke time", "At booking", "બુકિંગ વખતે");
        e("WhatsApp pe share karo", "Share on WhatsApp", "WhatsApp પર શેર કરો");
        e("Share karo", "Share", "શેર કરો");
        e("Dobara check karo", "Check again", "ફરી ચેક કરો");
        e("Train ki live jagah la rahe hain...", "Getting the train's live location...", "ટ્રેનની લાઇવ જગ્યા લાવી રહ્યા છીએ...");
        e("Is train ka live status abhi nahi mila. Number sahi hai na?", "No live status for this train right now. Is the number right?", "આ ટ્રેનનું લાઇવ સ્ટેટસ હમણાં ન મળ્યું. નંબર સાચો છે?");
        e("Abhi live status nahi mil paya. ixigo pe dekh lo.", "Couldn't get live status right now. Check on ixigo.", "હમણાં લાઇવ સ્ટેટસ ન મળ્યું. ixigo પર જુઓ.");
        e("ixigo pe live dekho", "See live on ixigo", "ixigo પર લાઇવ જુઓ");
        e("Time pe", "On time", "સમયસર");
        e("ghanta", "hr", "કલાક");
        e("late", "late", "મોડી");
        e("Abhi chali nahi", "Not started yet", "હજી ઉપડી નથી");
        e("Abhi yahan", "Now at", "હમણાં અહીં");
        e("Agla stop", "Next stop", "આગળનું સ્ટોપ");
        e("Har 1 minute me apne aap update hota hai", "Updates by itself every minute", "દર 1 મિનિટે આપમેળે અપડેટ થાય છે");
        e("LIVE TRAIN", "LIVE TRAIN", "લાઇવ ટ્રેન");
        e("Safar poora", "Journey done", "સફર પૂરી");
        e("Speed", "Speed", "સ્પીડ");
        e("Ruki hai", "Stopped", "ઊભી છે");
        e("Chal li", "Covered", "કાપ્યું");
        e("Baaki", "Left", "બાકી");
        e("pahunchegi", "arrives", "પહોંચશે");
        e("platform", "platform", "પ્લેટફોર્મ");
        e("time", "time", "સમય");
        e("Coach kahan lagega", "Where your coach stops", "કોચ ક્યાં આવશે");
        e("Engine ← aage", "Engine ← front", "એન્જિન ← આગળ");
        e("Aapka coach %s · engine se %d number", "Your coach %s · no. %d from engine", "તમારો કોચ %s · એન્જિનથી %d નંબર");
        e("Station by station", "Station by station", "સ્ટેશન પ્રમાણે");
        e("stops", "stops", "સ્ટોપ");
        e("stations nikal gayi", "stations passed", "સ્ટેશન પસાર થયા");
        e("Nikal gayi", "Passed", "પસાર");
        e("Aage", "Ahead", "આગળ");
        e("Arr", "Arr", "આગમન");
        e("Dep", "Dep", "ઉપડે");
        e("Train abhi %s pe hai. %s %s tak pahunchegi.", "Train is now at %s. Reaches %s by %s.", "ટ્રેન હમણાં %s પર છે. %s %s સુધી પહોંચશે.");
        e("(Time %s tha)", "(Scheduled %s)", "(સમય %s હતો)");
        e("PNR STATUS", "PNR STATUS", "PNR સ્ટેટસ");
        e("Class", "Class", "ક્લાસ");
        e("Quota", "Quota", "ક્વોટા");
        e("Yatri", "Passengers", "યાત્રી");
        e("log", "people", "લોકો");
        e("Berth", "Berth", "બર્થ");
        e("Confirm", "Likely", "શક્યતા વધુ");
        e("Probable", "Maybe", "કદાચ");
        e("No Chance", "Low", "ઓછી");
        e("Sab ki seat pakki", "All seats confirmed", "બધાની સીટ પાકી");
        e("Abhi koi seat pakki nahi", "No seat confirmed yet", "હજી કોઈ સીટ પાકી નથી");
        e("Seat pakki ho gayi", "Seats confirmed", "સીટ પાકી થઈ");
        e("Chart ban gaya, ab status final hai", "Chart is ready, status is final", "ચાર્ટ બની ગયો, સ્ટેટસ ફાઇનલ છે");
        e("Chart bante hi status final hoga", "Status becomes final when the chart is made", "ચાર્ટ બને ત્યારે સ્ટેટસ ફાઇનલ થશે");
        e("Abhi check kiya", "Checked", "હમણાં ચેક કર્યું");
        e("Status Indian Railways ke free data se aata hai.", "Status comes from Indian Railways free data.", "સ્ટેટસ ભારતીય રેલવેના ફ્રી ડેટામાંથી આવે છે.");
        e("RAC me aadhi seat pakki hai. Chart bante waqt poori ho sakti hai.", "RAC means a shared berth is sure. It can become a full berth when the chart is made.", "RAC માં અડધી સીટ પાકી છે. ચાર્ટ બને ત્યારે પૂરી થઈ શકે.");
        e("Waiting me hai. Chart tak confirm ho sakti hai.", "On waiting list. It can confirm by chart time.", "વેઇટિંગમાં છે. ચાર્ટ સુધી કન્ફર્મ થઈ શકે.");
        e("Confirm hone ka chance", "Chance to confirm", "કન્ફર્મ થવાની શક્યતા");
        e("andaza time", "expected time", "અંદાજિત સમય");
        e("Kutch bus timetable", "Kutch bus timetable", "કચ્છ બસ ટાઇમટેબલ");
        e("Bhuj, Mandvi, Mundra, Naliya... har ST bus ka time", "Bhuj, Mandvi, Mundra, Naliya... every ST bus time", "ભુજ, માંડવી, મુન્દ્રા, નલિયા... દરેક ST બસનો સમય");
        e("Kal/aaj nikal raha", "Leaves today/tomorrow", "આજે/કાલે નીકળે છે");
        e("%d din baaki", "%d days left", "%d દિવસ બાકી");
        e("Book karo →", "Book now →", "બુક કરો →");

        // ---------- tours ----------
        e("Group tours aur private packages", "Group tours and private packages", "ગ્રુપ ટૂર અને પ્રાઇવેટ પેકેજ");
        e("⭐ Sabse popular", "⭐ Most popular", "⭐ સૌથી લોકપ્રિય");
        e("Kashmir Group Tour 2026", "Kashmir Group Tour 2026", "કાશ્મીર ગ્રુપ ટૂર 2026");
        e("  per person se", "  per person", "  વ્યક્તિ દીઠ થી");
        e("Packages", "Packages", "પેકેજ");
        e("Apni family ke liye private tour", "Private tours for your family", "તમારા પરિવાર માટે પ્રાઇવેટ ટૂર");
        e("Packages load nahi hue. Internet check karke dobara try karo.", "Packages didn't load. Check your internet and try again.", "પેકેજ લોડ ન થયા. ઇન્ટરનેટ ચેક કરી ફરી પ્રયત્ન કરો.");
        e("Aur packages jald aa rahe hain. Apni pasand ka tour WhatsApp pe poocho.", "More packages coming soon. Ask for the tour you want on WhatsApp.", "વધુ પેકેજ જલ્દી આવે છે. તમને ગમતી ટૂર WhatsApp પર પૂછો.");

        // ---------- my trip: setup ----------
        e("Apni booking yahan add karo. Countdown, safar ka plan aur packing list milegi.", "Add your booking here. You'll get a countdown, the day-by-day plan, tickets and a packing list.", "તમારું બુકિંગ અહીં ઉમેરો. કાઉન્ટડાઉન, દિવસ પ્રમાણે પ્લાન, ટિકિટ અને પેકિંગ લિસ્ટ મળશે.");
        e("Booking details", "Booking details", "બુકિંગ વિગતો");
        e("Ye sirf aapke phone me save hota hai.", "This is saved only on your phone.", "આ ફક્ત તમારા ફોનમાં સેવ થાય છે.");
        e("Aapka naam", "Your name", "તમારું નામ");
        e("Mobile number", "Mobile number (same as booking)", "મોબાઇલ નંબર (બુકિંગ વાળો)", "Mobile number (booking wala)");
        e("Kitne log (jaise 4)", "How many people (e.g. 4)", "કેટલા લોકો (જેમ કે 4)");
        e("Departure date", "Departure date", "પ્રસ્થાન તારીખ");
        e("%s · Kashmir Group Tour", "%s · Kashmir Group Tour", "%s · કાશ્મીર ગ્રુપ ટૂર");
        e("Doosri date chuno…", "Pick another date…", "બીજી તારીખ પસંદ કરો…");
        e("Safar kaise", "Travel by", "મુસાફરી");
        e("Flight package", "Flight package", "ફ્લાઇટ પેકેજ");
        e("Private tour / other", "Private tour / other", "પ્રાઇવેટ ટૂર / અન્ય");
        e("Date: %s", "Date: %s", "તારીખ: %s");
        e("Save karo", "Save", "સેવ કરો");
        e("Naam likho", "Enter your name", "નામ લખો");
        e("Date chuno", "Pick a date", "તારીખ પસંદ કરો");
        e("Booking abhi nahi ki?", "Not booked yet?", "હજી બુકિંગ નથી કર્યું?");
        e("WhatsApp pe date aur kitne log hain bata do, hum seat confirm karenge.", "Send us the date and number of people on WhatsApp, we'll confirm your seat.", "WhatsApp પર તારીખ અને કેટલા લોકો છો તે જણાવો, અમે સીટ કન્ફર્મ કરીશું.");
        e("WhatsApp pe book karo", "Book on WhatsApp", "WhatsApp પર બુક કરો");

        // ---------- my trip: dashboard ----------
        e("Namaste, %s 🙏", "Namaste, %s 🙏", "નમસ્તે, %s 🙏");
        e("Aapki Kashmir trip", "Your Kashmir trip", "તમારી કાશ્મીર ટ્રિપ");
        e("KASHMIR GROUP TOUR", "KASHMIR GROUP TOUR", "કાશ્મીર ગ્રુપ ટૂર");
        e("Date badlo", "Change date", "તારીખ બદલો");
        e("BHUJ", "BHUJ", "ભુજ");
        e("Wapas %s", "Back %s", "પરત %s");
        e("Guest", "Guest", "મહેમાન");
        e("Log", "People", "લોકો");
        e("Safar", "Travel", "મુસાફરી");
        e("Sleeper", "Sleeper", "સ્લીપર");
        e("Flight", "Flight", "ફ્લાઇટ");
        e("Other", "Other", "અન્ય");
        e("Trip poori ho gayi 🎉", "Trip complete 🎉", "ટ્રિપ પૂરી થઈ 🎉");
        e("Umeed hai maza aaya! Apna feedback WhatsApp pe bhejo.", "Hope you loved it! Send us your feedback on WhatsApp.", "આશા છે મજા આવી! તમારો ફીડબેક WhatsApp પર મોકલો.");
        e("Aaj · Day %d", "Today · Day %d", "આજે · દિવસ %d");
        e("Kal: %s", "Tomorrow: %s", "કાલે: %s");
        e("Safar shuru hone me", "Your trip starts in", "મુસાફરી શરૂ થવામાં");
        e("Aapki tickets", "Your tickets", "તમારી ટિકિટ");
        e("Ticket aate hi yahan PDF milegi, download kar lo", "Your ticket PDFs show up here as soon as they're ready", "ટિકિટ તૈયાર થતાં જ અહીં PDF મળશે, ડાઉનલોડ કરી લો");
        e("Train ticket", "Train ticket", "ટ્રેન ટિકિટ");
        e("Tickets", "Tickets", "ટિકિટ");
        e("Flight ticket", "Flight ticket", "ફ્લાઇટ ટિકિટ");
        e("Download ke liye taiyar", "Ready to download", "ડાઉનલોડ માટે તૈયાર");
        e("Abhi nahi aayi", "Not added yet", "હજી નથી આવી");
        e("Ticket abhi upload nahi hui. Ticket bante hi yahan aa jayegi.", "No ticket uploaded yet. It will appear here as soon as it's booked.", "ટિકિટ હજી અપલોડ નથી થઈ. ટિકિટ બનતાં જ અહીં આવી જશે.");
        e("Train ticket abhi upload nahi hui. Ticket bante hi yahan aa jayegi.", "No train ticket uploaded yet. It will appear here as soon as it's booked.", "ટ્રેન ટિકિટ હજી અપલોડ નથી થઈ. ટિકિટ બનતાં જ અહીં આવી જશે.");
        e("Maango", "Ask", "માંગો");
        e("Coach · Seat", "Coach · Seat", "કોચ · સીટ");
        e("Ticket download ho rahi hai...", "Downloading ticket...", "ટિકિટ ડાઉનલોડ થઈ રહી છે...");
        e("Status", "Status", "સ્ટેટસ");
        e("Seat chart banne ke baad confirm hogi. Office aapko bata dega.", "Seat will be confirmed after the chart is prepared. The office will let you know.", "ચાર્ટ બન્યા પછી સીટ કન્ફર્મ થશે. ઓફિસ તમને જણાવશે.");
        e("Download ticket (PDF)", "Download ticket (PDF)", "ટિકિટ ડાઉનલોડ (PDF)");
        e("Download PDF", "Download PDF", "PDF ડાઉનલોડ");
        e("Check PNR", "Check PNR", "PNR ચેક કરો");
        e("Update ho gaya", "Updated", "અપડેટ થઈ ગયું");
        e("Status update hua", "Status updated", "સ્ટેટસ અપડેટ થયું");
        e("Status roz apne aap check hota hai. Seat chart banne ke baad final hogi.", "Status is checked automatically every day. The seat is final once the chart is prepared.", "સ્ટેટસ રોજ આપમેળે ચેક થાય છે. ચાર્ટ બન્યા પછી સીટ ફાઇનલ થશે.");
        e("Chart ban gaya, seat final hai", "Chart prepared, seat is final", "ચાર્ટ બની ગયો, સીટ ફાઇનલ છે");
        e("PNR copy ho gaya", "PNR copied", "PNR કોપી થઈ ગયો");
        e("Browser nahi khul paya", "Could not open the browser", "બ્રાઉઝર ખુલ્યું નહીં");
        e("Ticket Downloads me save ho gayi", "Ticket saved in Downloads", "ટિકિટ Downloads માં સેવ થઈ ગઈ");
        e("PDF nahi ban payi. Office se ticket maango.", "Could not make the PDF. Ask the office for the ticket.", "PDF બની નહીં. ઓફિસ પાસેથી ટિકિટ માંગો.");
        e("Download shuru. Notification se khol sakte ho.", "Download started. Open it from the notification.", "ડાઉનલોડ શરૂ. નોટિફિકેશનમાંથી ખોલી શકો છો.");
        e("Din ba din plan", "Day-by-day plan", "દિવસ પ્રમાણે પ્લાન");
        e("%s se %s tak, kis din kahan honge", "%s to %s, where you'll be each day", "%s થી %s સુધી, કયા દિવસે ક્યાં હશો");
        e("Day %d", "DAY %d", "દિવસ %d");
        e("Day %s · ", "Day %s · ", "દિવસ %s · ");
        e("Aaj", "Today", "આજે");
        e("Packing checklist", "Packing checklist", "પેકિંગ ચેકલિસ્ટ");
        e("Tick karte jao, yaad rahega", "Tick things off as you pack", "ટિક કરતા જાઓ, યાદ રહેશે");
        e("%d / %d packed", "%d / %d packed", "%d / %d પેક થયું");
        e("Zaroori contacts", "Important contacts", "જરૂરી સંપર્ક");
        e("Sanzari office", "Sanzari office", "સનઝરી ઑફિસ");
        e("Rizwan (tour manager)", "Rizwan (tour manager)", "રિઝવાન (ટૂર મેનેજર)");
        e("Booking badlo / hatao", "Change / remove booking", "બુકિંગ બદલો / હટાવો");
        e("Booking hatani hai?", "Remove this booking?", "બુકિંગ હટાવવું છે?");
        e("Phone se ye booking details hat jayengi. Aap dobara add kar sakte ho.", "These booking details will be removed from your phone. You can add them again.", "ફોનમાંથી આ બુકિંગ વિગતો હટી જશે. તમે ફરી ઉમેરી શકો છો.");
        e("Haan, hatao", "Yes, remove", "હા, હટાવો");
        e("Rehne do", "Keep it", "રહેવા દો");

        // day plan places and notes
        e("Bhuj", "Bhuj", "ભુજ");
        e("Jammu", "Jammu", "જમ્મુ");
        e("Sonmarg", "Sonmarg", "સોનમર્ગ");
        e("Gulmarg", "Gulmarg", "ગુલમર્ગ");
        e("Srinagar", "Srinagar", "શ્રીનગર");
        e("Pahalgam", "Pahalgam", "પહેલગામ");
        e("Sonamarg", "Sonamarg", "સોનમર્ગ");
        e("Dal Lake", "Dal Lake", "દાલ લેક");
        e("Shankaracharya, Hazratbal, Mughal gardens, Dal Lake", "Shankaracharya Temple, Hazratbal, Mughal gardens, Dal Lake", "શંકરાચાર્ય મંદિર, હઝરતબલ, મુઘલ ગાર્ડન, દાલ લેક");
        e("Train me", "On the train", "ટ્રેનમાં");
        e("Srinagar hotel", "Srinagar hotel", "શ્રીનગર હોટેલ");
        e("Pahalgam hotel", "Pahalgam hotel", "પહેલગામ હોટેલ");
        e("Jammu hotel", "Jammu hotel", "જમ્મુ હોટેલ");

        // ---------- My Trip v3 (boarding pass) ----------
        e("TRIP HELPLINE", "TRIP HELPLINE", "ટ્રિપ હેલ્પલાઇન", "TRIP HELPLINE");
        e("Koi bhi sawal? Hum saath hain", "Any question? We're with you", "કોઈ પ્રશ્ન? અમે સાથે છીએ", "Koi bhi sawal? Hum saath hain");
        e("Call ya WhatsApp karo, turant jawab milega", "Call or WhatsApp, we reply fast", "કૉલ કે WhatsApp કરો, તરત જવાબ મળશે", "Call ya WhatsApp karo, turant jawab milega");
        e("Tour manager", "Tour manager", "ટૂર મેનેજર", "Tour manager");
        e("Bhuj · since 1990", "Bhuj · since 1990", "ભુજ · 1990 થી", "Bhuj · since 1990");
        e("Chat", "Chat", "ચેટ", "Chat");
        e("Trip ke dauran emergency me pehle Rizwan ko call karo", "In an emergency on the trip, call Rizwan first", "ટ્રિપ દરમિયાન ઇમરજન્સીમાં પહેલા રિઝવાનને કૉલ કરો", "Trip ke dauran emergency me pehle Rizwan ko call karo");
        e("Plan dekho", "View plan", "પ્લાન જુઓ", "Plan dekho");
        e("+%d more", "+%d more", "+%d વધુ", "+%d aur");
        e("Family packages", "Family packages", "ફેમિલી પેકેજ", "Family packages");
        e("Private tour, aapki dates par", "Private tours, your dates", "પ્રાઇવેટ ટૂર, તમારી તારીખે", "Private tour, aapki dates par");
        e("Bhuj se AC sleeper bus", "AC sleeper bus from Bhuj", "ભુજથી AC સ્લીપર બસ", "Bhuj se AC sleeper bus");
        e("Sleeper / 3AC train, Jammu ki taraf", "Sleeper / 3AC train towards Jammu", "સ્લીપર / 3AC ટ્રેન, જમ્મુ તરફ", "Sleeper / 3AC train, Jammu ki taraf");
        e("Jammu se sleeper train, ghar ki taraf", "Sleeper train from Jammu, on the way home", "જમ્મુથી સ્લીપર ટ્રેન, ઘર તરફ", "Jammu se sleeper train, ghar ki taraf");
        e("Sleeper bus, Bhuj ki taraf", "Sleeper bus towards Bhuj", "સ્લીપર બસ, ભુજ તરફ", "Sleeper bus, Bhuj ki taraf");
        e("Ghar ki taraf", "On the way home", "ઘર તરફ", "Ghar ki taraf");
        e("On the train", "On the train", "ટ્રેન મુસાફરી", "Train safar");
        e("Back from Jammu", "Back from Jammu", "જમ્મુથી પરત", "Jammu se wapas");
        e("On the way home", "On the way home", "ઘર તરફ", "Ghar ki taraf");
        e("Group departure", "Group departure", "ગ્રુપ પ્રસ્થાન", "Group departure");
        e("BOARDING PASS", "BOARDING PASS", "બોર્ડિંગ પાસ", "BOARDING PASS");
        e("KASHMIR GROUP TOUR 2026", "KASHMIR GROUP TOUR 2026", "કાશ્મીર ગ્રુપ ટૂર 2026", "KASHMIR GROUP TOUR 2026");
        e("PASSENGER", "PASSENGER", "મુસાફર", "YATRI");
        e("PAX", "PAX", "લોકો", "LOG");
        e("DURATION", "DURATION", "સમય", "SAMAY");
        e("RETURN", "RETURN", "પરત", "WAPSI");
        e("CLASS", "CLASS", "ક્લાસ", "CLASS");
        e("COACH · SEAT", "COACH · SEAT", "કોચ · સીટ", "COACH · SEAT");
        e("BOOKING", "BOOKING", "બુકિંગ", "BOOKING");
        e("DEPARTS IN", "DEPARTS IN", "પ્રસ્થાનમાં બાકી", "NIKALNE ME");
        e("days", "days", "દિવસ", "din");
        e("hrs", "hrs", "કલાક", "ghante");
        e("min", "min", "મિનિટ", "min");
        e("sec", "sec", "સેકન્ડ", "sec");
        e("TRIP COMPLETE", "TRIP COMPLETE", "ટ્રિપ પૂરી", "TRIP POORI");
        e("ON TRIP", "ON TRIP", "ટ્રિપ ચાલુ", "TRIP CHALU");
        e("Welcome home", "Welcome home", "ઘરે સ્વાગત છે", "Ghar me swagat");
        e("Day %d of %d", "Day %d of %d", "દિવસ %d / %d", "Din %d / %d");
        e("%s people", "%s people", "%s લોકો", "%s log");
        e("%d days", "%d days", "%d દિવસ", "%d din");
        e("Coming soon", "Coming soon", "જલ્દી આવશે", "Jald aayega");
        e("Packing", "Packing", "પેકિંગ", "Packing");
        e("Rizwan", "Rizwan", "રિઝવાન", "Rizwan");
        e("Your hotels", "Your hotels", "તમારી હોટેલ", "Aapke hotel");
        e("5 nights · 2 star", "5 nights · 2 star", "5 રાત · 2 સ્ટાર", "5 raat · 2 star");
        e("Hotel · Deluxe 4-bed", "Hotel · Deluxe 4-bed", "હોટેલ · ડીલક્સ 4 બેડ", "Hotel · Deluxe 4 bed");
        e("Breakfast + dinner daily", "Breakfast + dinner daily", "રોજ નાસ્તો + રાત્રિભોજન", "Roz breakfast + dinner");
        e("Private car · 6 days", "Private car · 6 days", "પ્રાઈવેટ કાર · 6 દિવસ", "Private car · 6 din");
        e("Day by day", "Day by day", "દિવસ પ્રમાણે", "Din ba din");
        e("%d days · 15 places", "%d days · 15 places", "%d દિવસ · 15 જગ્યા", "%d din · 15 jagah");
        e("Not included:", "Not included:", "સામેલ નથી:", "Shamil nahi:");
        e("Shikara, gondola, horse ride, union cab", "Shikara, gondola, horse ride, union cab", "શિકારા, ગોંડોલા, ઘોડેસવારી, યુનિયન કેબ", "Shikara, gondola, horse ride, union cab");
        e("TODAY", "TODAY", "આજે", "AAJ");
        e("TOMORROW", "TOMORROW", "કાલે", "KAL");
        e("DAY 1 · START", "DAY 1 · START", "દિવસ 1 · શરૂઆત", "DIN 1 · SHURU");
        e("Bus", "Bus", "બસ", "Bus");
        e("Train", "Train", "ટ્રેન", "Train");
        e("B + D", "B + D", "નાસ્તો + જમવાનું", "B + D");
        e("Office will send the reporting time on WhatsApp. Train ticket appears here", "Office will send the reporting time on WhatsApp. Train ticket appears here", "રિપોર્ટિંગ ટાઈમ ઓફિસ WhatsApp પર મોકલશે. ટ્રેન ટિકિટ અહીં દેખાશે", "Reporting time office WhatsApp pe bhejega. Train ticket yahin milega");
        e("Leave Bhuj", "Leave Bhuj", "ભુજથી પ્રસ્થાન", "Bhuj se nikalna");
        e("Jammu → Srinagar", "Jammu → Srinagar", "જમ્મુ → શ્રીનગર", "Jammu → Srinagar");
        e("Srinagar → Pahalgam", "Srinagar → Pahalgam", "શ્રીનગર → પહેલગામ", "Srinagar → Pahalgam");
        e("Pahalgam → Jammu", "Pahalgam → Jammu", "પહેલગામ → જમ્મુ", "Pahalgam → Jammu");
        e("Home, Bhuj", "Home, Bhuj", "ઘરે, ભુજ", "Ghar, Bhuj");
        e("AC sleeper bus", "AC sleeper bus", "AC સ્લીપર બસ", "AC sleeper bus");
        e("Sleeper / 3AC train", "Sleeper / 3AC train", "સ્લીપર / 3AC ટ્રેન", "Sleeper / 3AC train");
        e("Rajasthan", "Rajasthan", "રાજસ્થાન", "Rajasthan");
        e("Punjab", "Punjab", "પંજાબ", "Punjab");
        e("Dal Lake walk", "Dal Lake walk", "દાલ લેક કિનારે", "Dal Lake kinare");
        e("Srinagar city", "Srinagar city", "શ્રીનગર સિટી", "Srinagar city");
        e("Sindh river", "Sindh river", "સિંધ નદી", "Sindh nadi");
        e("Glacier", "Glacier", "ગ્લેશિયર", "Glacier");
        e("Snow fields", "Snow fields", "બરફના મેદાન", "Barf ke maidan");
        e("Hazratbal", "Hazratbal", "હઝરતબલ", "Hazratbal");
        e("Shankaracharya", "Shankaracharya", "શંકરાચાર્ય", "Shankaracharya");
        e("Mughal gardens", "Mughal gardens", "મુગલ ગાર્ડન", "Mughal gardens");
        e("Kesar fields", "Kesar fields", "કેસરના ખેતર", "Kesar ke khet");
        e("Apple valley", "Apple valley", "એપલ વેલી", "Apple valley");
        e("Pahalgam valley", "Pahalgam valley", "પહેલગામ ખીણ", "Pahalgam valley");
        e("Aishmuqam", "Aishmuqam", "એશમુકામ", "Aishmuqam");
        e("Sleeper train", "Sleeper train", "સ્લીપર ટ્રેન", "Sleeper train");
        e("Sleeper bus", "Sleeper bus", "સ્લીપર બસ", "Sleeper bus");
        e("Welcome home", "Welcome home", "ઘરે સ્વાગત છે", "Ghar me swagat");
        e("Bus me", "On the bus", "બસમાં", "Bus me");
        // ---------- Kashmir itinerary 2026 (new PDF) ----------
        e("%d din · Jammu, Kashmir", "%d days · Jammu, Kashmir", "%d દિવસ · જમ્મુ, કાશ્મીર");
        e("Train safar", "On the train", "ટ્રેન મુસાફરી");
        e("Bhuj se AC sleeper bus, phir Sleeper / 3AC train se Jammu ki taraf", "AC sleeper bus from Bhuj, then the Sleeper or 3AC train towards Jammu", "ભુજથી AC સ્લીપર બસ, પછી સ્લીપર / 3AC ટ્રેનમાં જમ્મુ તરફ");
        e("Poora din train safar, Rajasthan aur Punjab hote hue Jammu ki taraf", "A full day on the train through Rajasthan and Punjab towards Jammu", "આખો દિવસ ટ્રેન મુસાફરી, રાજસ્થાન અને પંજાબ થઈને જમ્મુ તરફ");
        e("Jammu se private car me Srinagar. Shaam ko Dal Lake kinare ghoomna aur Srinagar city", "Private car from Jammu to Srinagar. Evening walk by Dal Lake and Srinagar city", "જમ્મુથી પ્રાઈવેટ કારમાં શ્રીનગર. સાંજે દાલ લેક કિનારે ફરવાનું અને શ્રીનગર સિટી");
        e("Gulmarg hill station, snow aur pahad. Shaam ko Hazratbal", "Gulmarg hill station, snow and mountains. Hazratbal in the evening", "ગુલમર્ગ હિલ સ્ટેશન, બરફ અને પહાડો. સાંજે હઝરતબલ");
        e("Ganderbal ki Sindh river ke kinare se Sonamarg aur glacier", "Along the Sindh river at Ganderbal to Sonamarg and the glacier", "ગંદરબલની સિંધ નદી કિનારે થઈને સોનમર્ગ અને ગ્લેશિયર");
        e("Shankaracharya, Shalimar, Nishat bagh, Mughal garden. Phir Kesar khet, Apple valley aur Bat factory hote hue Pahalgam", "Shankaracharya, Shalimar, Nishat Bagh, Mughal Garden. Then Kesar fields, Apple Valley and the bat factory on the way to Pahalgam", "શંકરાચાર્ય, શાલીમાર, નિશાત બાગ, મુગલ ગાર્ડન. પછી કેસરના ખેતર, એપલ વેલી અને બેટ ફેક્ટરી થઈને પહેલગામ");
        e("Pahalgam valley aur Aishmuqam, phir private car se Jammu", "Pahalgam valley and Aishmuqam, then by private car to Jammu", "પહેલગામની ખીણ અને એશમુકામ, પછી પ્રાઈવેટ કારમાં જમ્મુ");
        e("Jammu se sleeper train, wapas Bhuj ki taraf", "Sleeper train from Jammu back towards Bhuj", "જમ્મુથી સ્લીપર ટ્રેનમાં ભુજ તરફ પરત");
        e("Sleeper bus se Bhuj, ghar 🏠", "Sleeper bus into Bhuj, home 🏠", "સ્લીપર બસમાં ભુજ આગમન, ઘરે 🏠");
        e("Din %d", "Day %d", "દિવસ %d");
        e("Din ke hisaab se plan", "Day by day plan", "દિવસ પ્રમાણે કાર્યક્રમ");
        e("Mausam aur raste ke hisaab se kram badal sakta hai", "The order can change with the weather and the roads", "હવામાન અને રસ્તાની સ્થિતિ મુજબ ક્રમ બદલાઈ શકે છે");
        e("9 din · 15 jagah · Train, snow aur private car", "9 days · 15 places · Train, snow and a private car", "9 દિવસ · 15 જગ્યા · ટ્રેન, બરફ અને પ્રાઈવેટ કાર");
        e("2 star hotels", "2 star hotels", "2 સ્ટાર હોટેલ");
        e("Private car", "Private car", "પ્રાઈવેટ કાર");
        e("6 din Kashmir me", "6 days in Kashmir", "કાશ્મીરમાં 6 દિવસ");
        e("9 din · 15 jagah · Breakfast + dinner · Private car", "9 days · 15 places · Breakfast + dinner · Private car", "9 દિવસ · 15 જગ્યા · નાસ્તો + રાત્રિભોજન · પ્રાઈવેટ કાર");
        e("Couple ke liye private room: ₹4,000 extra per couple.", "Private room for couples: ₹4,000 extra per couple.", "કપલ માટે પ્રાઇવેટ રૂમ: કપલ દીઠ ₹4,000 વધારે.");
        e("Bhuj se · 9 din · 15 jagah · Train + private car", "From Bhuj · 9 days · 15 places · Train + private car", "ભુજથી · 9 દિવસ · 15 જગ્યા · ટ્રેન + પ્રાઈવેટ કાર");
        e("Train · Sleeper class (₹14,000)", "Train · Sleeper class (₹14,000)", "ટ્રેન · સ્લીપર ક્લાસ (₹14,000)");
        e("Train · 3AC (₹16,000)", "Train · 3AC (₹16,000)", "ટ્રેન · 3AC (₹16,000)");
        e("AC sleeper bus, then Sleeper or 3AC train", "AC sleeper bus, then Sleeper or 3AC train", "AC સ્લીપર બસ, પછી સ્લીપર / 3AC ટ્રેન", "AC sleeper bus, phir Sleeper ya 3AC train");
        e("City tour, evening by Dal Lake", "City tour, evening by Dal Lake", "સિટી ટૂર, દાલ લેક કિનારે સાંજ", "City tour, shaam Dal Lake kinare");
        e("Evening walk along the lake", "Evening walk along the lake", "સાંજે તળાવ કિનારે ફરવાનું", "Shaam ko lake kinare ghoomna");
        e("Snow hill station, Hazratbal in the evening", "Snow hill station, Hazratbal in the evening", "બરફવાળું હિલ સ્ટેશન, સાંજે હઝરતબલ", "Snow wala hill station, shaam ko Hazratbal");
        e("Shankaracharya Temple, Shalimar Garden, Nishat Bagh, Mughal Garden", "Shankaracharya Temple, Shalimar Garden, Nishat Bagh, Mughal Garden", "શંકરાચાર્ય મંદિર, શાલીમાર ગાર્ડન, નિશાત બાગ, મુગલ ગાર્ડન");
        e("Kesar fields, Apple Valley, Bat Factory", "Kesar fields, Apple Valley, Bat Factory", "કેસરના ખેતર, એપલ વેલી, બેટ ફેક્ટરી", "Kesar ke khet, Apple Valley, Bat Factory");
        e("Night in Jammu, sleeper train and bus back to Bhuj", "Night in Jammu, sleeper train and bus back to Bhuj", "જમ્મુમાં રાત, સ્લીપર ટ્રેન અને બસથી પાછા ભુજ", "Jammu me raat, sleeper train aur bus se wapas Bhuj");
        e("3 nights", "3 nights", "3 રાત", "3 raat");
        e("3 nights Srinagar, 1 night Pahalgam, 1 night Jammu", "3 nights Srinagar, 1 night Pahalgam, 1 night Jammu", "3 રાત શ્રીનગર, 1 રાત પહેલગામ, 1 રાત જમ્મુ", "3 raat Srinagar, 1 raat Pahalgam, 1 raat Jammu");
        e("2 star hotels, deluxe 4 bed rooms", "2 star hotels, deluxe 4 bed rooms", "2 સ્ટાર હોટેલ, ડીલક્સ 4 બેડ રૂમ", "2 star hotel, deluxe 4 bed room");
        e("Private car for 6 days in Kashmir", "Private car for 6 days in Kashmir", "કાશ્મીરમાં 6 દિવસ પ્રાઈવેટ કાર", "Kashmir me 6 din private car");
        e("Sightseeing of all 15 places", "Sightseeing of all 15 places", "15 જગ્યાની સાઈટસીઈંગ", "15 jagah ki sightseeing");
        e("Bhuj se. Group AC sleeper bus se nikalta hai, phir Sleeper ya 3AC train se Rajasthan aur Punjab hote hue Jammu. Hamara office 210 Laxmi Chambers, New Station Road, Bhuj me hai.",
                "From Bhuj. The group leaves by AC sleeper bus, then takes the Sleeper or 3AC train through Rajasthan and Punjab to Jammu. Our office is at 210 Laxmi Chambers, New Station Road, Bhuj.",
                "ભુજથી. ગ્રુપ AC સ્લીપર બસમાં નીકળે છે, પછી સ્લીપર કે 3AC ટ્રેનમાં રાજસ્થાન અને પંજાબ થઈને જમ્મુ. અમારી ઓફિસ 210 લક્ષ્મી ચેમ્બર્સ, ન્યૂ સ્ટેશન રોડ, ભુજ પર છે.");
        e("₹14,000 aur ₹16,000 me kya fark hai?", "What's the difference between ₹14,000 and ₹16,000?", "₹14,000 અને ₹16,000 માં શું ફરક છે?");
        e("Sirf train ka class. ₹14,000 sleeper class hai aur ₹16,000 3AC. Hotel, khana aur Kashmir me private car dono me same hai.",
                "Only the train class. ₹14,000 is sleeper class and ₹16,000 is 3AC. Hotels, food and the private car in Kashmir are the same in both.",
                "ફક્ત ટ્રેનનો ક્લાસ. ₹14,000 સ્લીપર ક્લાસ છે અને ₹16,000 3AC. હોટેલ, જમવાનું અને કાશ્મીરમાં પ્રાઈવેટ કાર બંનેમાં સરખું છે.");
        e("Haan. Private couple room ₹4,000 extra per couple. Baaki rooms deluxe 4 bed rooms hain jo group me share hote hain.",
                "Yes. A private couple room is ₹4,000 extra per couple. Other rooms are deluxe 4 bed rooms shared within the group.",
                "હા. પ્રાઇવેટ કપલ રૂમ કપલ દીઠ ₹4,000 વધારે. બાકી રૂમ ડીલક્સ 4 બેડ રૂમ છે જે ગ્રુપમાં શેર થાય છે.");
        e("Bachchon ka kiraya kitna hai?", "What do children pay?", "બાળકોનું ભાડું કેટલું?");
        e("0 se 4 saal ke bachche free. 5 se 11 saal ke liye 82% ticket, aur 12 saal se upar full ticket.",
                "Children up to 4 years travel free. From 5 to 11 years the ticket is 82%, and from 12 years it is the full price.",
                "0 થી 4 વર્ષના બાળકો ફ્રી. 5 થી 11 વર્ષ માટે 82% ટિકિટ અને 12 વર્ષથી ઉપર ફુલ ટિકિટ.");
        e("Srinagar city, Dal Lake, Shankaracharya Temple, Shalimar Garden, Mughal Garden, Nishat Bagh, Hazratbal, Ganderbal Sindh river, Sonamarg Glacier, Gulmarg, Apple Valley, Kesar Valley, Bat factory, Pahalgam aur Aishmuqam.",
                "Srinagar city, Dal Lake, Shankaracharya Temple, Shalimar Garden, Mughal Garden, Nishat Bagh, Hazratbal, the Sindh river at Ganderbal, Sonamarg Glacier, Gulmarg, Apple Valley, Kesar Valley, the bat factory, Pahalgam and Aishmuqam.",
                "શ્રીનગર સિટી, દાલ લેક, શંકરાચાર્ય મંદિર, શાલીમાર ગાર્ડન, મુગલ ગાર્ડન, નિશાત બાગ, હઝરતબલ, ગંદરબલ સિંધ નદી, સોનમર્ગ ગ્લેશિયર, ગુલમર્ગ, એપલ વેલી, કેસર વેલી, બેટ ફેક્ટરી, પહેલગામ અને એશમુકામ.");

        // ---------- contact ----------
        e("Kaise madad karein?", "How can we help?", "શું મદદ કરીએ?");
        e("Kis din kahan", "Where on which day", "કયા દિવસે ક્યાં");
        e("Date pe tap karo", "Tap a date", "તારીખ પર ટેપ કરો");
        e("Agle din: %s", "Next day: %s", "બીજા દિવસે: %s");
        e("%d din", "%d days", "%d દિવસ");
        e("%s log", "%s people", "%s લોકો");
        e("din baaki", "days left", "દિવસ બાકી");
        e("Aaj din", "Day today", "આજનો દિવસ");
        e("Poori", "Done", "પૂરી");
        e("Website", "Website", "વેબસાઇટ");
        e("Aapki Kashmir trip", "Your Kashmir trip", "તમારી કાશ્મીર ટ્રિપ");
        e("Hum Bhuj me hain. Call, WhatsApp ya office aao.", "We're in Bhuj. Call, WhatsApp or visit the office.", "અમે ભુજમાં છીએ. કૉલ, WhatsApp કરો કે ઑફિસ આવો.");
        e("Namaste! Kaise madad karein?", "Namaste! How can we help?", "નમસ્તે! શું મદદ કરીએ?");
        e("Tour, ticket ya koi bhi sawal, seedha baat karo", "Tours, tickets or any question, talk to us directly", "ટૂર, ટિકિટ કે કોઈ પણ સવાલ, સીધી વાત કરો");
        e("Hamara office", "Our office", "અમારી ઑફિસ");
        e("Sanzari Tourism office", "Sanzari Tourism office", "સનઝરી ટૂરિઝમ ઑફિસ");
        e("Office 210, Laxmi Chambers,\nNew Station Road, Bhuj, Kutch", "Office 210, Laxmi Chambers,\nNew Station Road, Bhuj, Kutch", "ઑફિસ 210, લક્ષ્મી ચેમ્બર્સ,\nન્યૂ સ્ટેશન રોડ, ભુજ, કચ્છ");
        e("⭐ Since 1990", "⭐ Since 1990", "⭐ 1990 થી");
        e("🛡 Family safe", "🛡 Family safe", "🛡 ફેમિલી માટે સલામત");
        e("Map me raasta dekho", "Get directions", "નકશામાં રસ્તો જુઓ");
        e("Hamari team", "Our team", "અમારી ટીમ");
        e("Seedha call ya WhatsApp karo", "Call or WhatsApp directly", "સીધો કૉલ કે WhatsApp કરો");
        e("Rizwan Khalifa", "Rizwan Khalifa", "રિઝવાન ખલીફા");
        e("Enquiry bhejo", "Send enquiry", "પૂછપરછ મોકલો");
        e("Form bharo, hum WhatsApp pe price aur details bhejenge", "Fill the form and we'll send prices and details on WhatsApp", "ફોર્મ ભરો, અમે WhatsApp પર કિંમત અને વિગતો મોકલીશું");
        e("WhatsApp number", "WhatsApp number", "WhatsApp નંબર");
        e("Aapka shahar (jaise Bhuj)", "Your city (e.g. Bhuj)", "તમારું શહેર (જેમ કે ભુજ)");
        e("Kitne log", "How many people", "કેટલા લોકો");
        e("Kaunsa tour?", "Which tour?", "કઈ ટૂર?");
        e("Kuch aur batana hai? (date, budget…)", "Anything else? (date, budget…)", "બીજું કંઈ કહેવું છે? (તારીખ, બજેટ…)");
        e("10 digit number likho", "Enter a 10 digit number", "10 આંકડાનો નંબર લખો");
        e("Bhej rahe hain…", "Sending…", "મોકલી રહ્યા છીએ…");
        e("Enquiry mil gayi! WhatsApp pe bhi bhej do.", "Enquiry received! Send it on WhatsApp too.", "પૂછપરછ મળી ગઈ! WhatsApp પર પણ મોકલી દો.");
        e("WhatsApp pe bhej rahe hain", "Sending on WhatsApp", "WhatsApp પર મોકલી રહ્યા છીએ");
        e("Hamare videos dekho", "Watch our videos", "અમારા વિડિયો જુઓ");
        e("Kashmir trips ke asli videos", "Real videos from our Kashmir trips", "કાશ્મીર ટ્રિપના સાચા વિડિયો");
        e("App %s · Update %s · Update check karo", "App %s · Update %s · Check for updates", "એપ %s · અપડેટ %s · અપડેટ ચેક કરો");
        e("Kashmir Group Tour (Bhuj)", "Kashmir Group Tour (Bhuj)", "કાશ્મીર ગ્રુપ ટૂર (ભુજ)");
        e("Kashmir Private Package", "Kashmir Private Package", "કાશ્મીર પ્રાઇવેટ પેકેજ");
        e("Ladakh", "Ladakh", "લદ્દાખ");
        e("Himachal", "Himachal", "હિમાચલ");
        e("Goa", "Goa", "ગોવા");
        e("Rajasthan", "Rajasthan", "રાજસ્થાન");

        // ---------- kashmir & package pages ----------
        e("KASHMIR GROUP TOUR 2026", "KASHMIR GROUP TOUR 2026", "કાશ્મીર ગ્રુપ ટૂર 2026");
        e("Bhuj se Kashmir", "Bhuj to Kashmir", "ભુજથી કાશ્મીર");
        e("Per person. Sirf train ka class alag hai, baaki sab same.", "Per person. Only the train class differs, everything else is the same.", "વ્યક્તિ દીઠ. ફક્ત ટ્રેનનો ક્લાસ અલગ, બાકી બધું સરખું.");
        e("Kya milega", "What you get", "શું મળશે");
        e("5 raat", "5 nights", "5 રાત");
        e("Breakfast + dinner", "Breakfast + dinner", "નાસ્તો + રાત્રિભોજન");
        e("Roz", "Every day", "દરરોજ");
        e("4 bed room", "4 bed room", "4 બેડ રૂમ");
        e("Deluxe", "Deluxe", "ડીલક્સ");
        e("Departure dates", "Departure dates", "પ્રસ્થાન તારીખો");
        e("Date pe tap karo, WhatsApp pe seat book ho jayegi", "Tap a date to book your seat on WhatsApp", "તારીખ પર ટેપ કરો, WhatsApp પર સીટ બુક થઈ જશે");
        e("Naye dates jald. WhatsApp karke poocho.", "New dates soon. Ask us on WhatsApp.", "નવી તારીખો જલ્દી. WhatsApp પર પૂછો.");
        e("Bhuj se nikal ke wapas Bhuj tak", "From Bhuj and back to Bhuj", "ભુજથી નીકળીને પાછા ભુજ સુધી");
        e("Kahan rukenge", "Where you'll stay", "ક્યાં રોકાશું");
        e("5 raat, breakfast aur dinner ke saath", "5 nights, with breakfast and dinner", "5 રાત, નાસ્તો અને રાત્રિભોજન સાથે");
        e("Price me shamil", "Included in the price", "કિંમતમાં સામેલ");
        e("Shamil nahi (wahan pe dena hota hai)", "Not included (paid there)", "સામેલ નથી (ત્યાં ચૂકવવું પડે)");
        e("Kya pack kare", "What to pack", "શું પેક કરવું");
        e("Kashmir ki thand ke liye", "For the Kashmir cold", "કાશ્મીરની ઠંડી માટે");
        e("Sawal jawab", "Questions and answers", "સવાલ જવાબ");
        e("Is tour ke baare me", "About this tour", "આ ટૂર વિશે");
        e("Khaas baat", "Special note", "ખાસ વાત");
        e("Din ba din plan", "Day-by-day plan", "દિવસ પ્રમાણે પ્લાન");
        e("Din pe tap karke details dekho", "Tap a day to see details", "દિવસ પર ટેપ કરી વિગતો જુઓ");
        e("Shamil hai", "Included", "સામેલ છે");
        e("Shamil nahi", "Not included", "સામેલ નથી");
        e("Enquire karo", "Enquire", "પૂછપરછ કરો");

        // ---------- bus ----------
        e("GSRTC · ST bus", "GSRTC · ST bus", "GSRTC · ST બસ");
        e("Kahan se kahan jana hai chuno. Har ST bus ka time, route aur kiraya dikhega.", "Pick where you're going. See every ST bus with its time, route and fare.", "ક્યાંથી ક્યાં જવું છે પસંદ કરો. દરેક ST બસનો સમય, રૂટ અને ભાડું દેખાશે.");
        e("Kahan se", "From", "ક્યાંથી");
        e("Kahan tak", "To", "ક્યાં સુધી");
        e("Kahan se?", "From where?", "ક્યાંથી?");
        e("Kahan tak?", "To where?", "ક્યાં સુધી?");
        e("Popular routes", "Popular routes", "લોકપ્રિય રૂટ");
        e("%d bus roz · pehli %s · aakhri %s", "%d buses daily · first %s · last %s", "રોજ %d બસ · પહેલી %s · છેલ્લી %s");
        e("Bus roz", "Buses daily", "રોજ બસ");
        e("Kiraya se", "Fare from", "ભાડું થી");
        e("Kiraya", "Fare", "ભાડું");
        e("Kisi bhi bus pe tap karo, poori detail dikhegi.", "Tap any bus to see full details.", "કોઈ પણ બસ પર ટેપ કરો, પૂરી વિગત દેખાશે.");
        e("Is time pe koi bus nahi. Doosra time chuno.", "No buses at this time. Pick another time.", "આ સમયે કોઈ બસ નથી. બીજો સમય પસંદ કરો.");
        e("Sab", "All", "બધી");
        e("Subah", "Morning", "સવાર");
        e("Dopahar", "Afternoon", "બપોર");
        e("Shaam", "Evening", "સાંજ");
        e("Raat", "Night", "રાત");
        e("AGLI BUS", "NEXT BUS", "આગામી બસ");
        e("Abhi", "Now", "હમણાં");
        e("%d min me", "in %d min", "%d મિનિટમાં");
        e("%d ghante %d min me", "in %dh %d min", "%d કલાક %d મિનિટમાં");
        e("Aaj nikal gayi", "Left today", "આજે નીકળી ગઈ");
        e("via %s", "via %s", "%s થઈને");
        e("Is route pe seedhi bus nahi mili", "No direct bus on this route", "આ રૂટ પર સીધી બસ નથી મળી");
        e("Depot pe call karke pooch lo, wo sahi raasta bata denge.", "Call the depot, they'll tell you the best way.", "ડેપો પર કૉલ કરી પૂછી લો, તેઓ સાચો રસ્તો બતાવશે.");
        e("Pehle Bhuj tak jao, wahan se %s ki bus mil jayegi.", "Go to Bhuj first; you'll get a bus to %s from there.", "પહેલા ભુજ જાઓ, ત્યાંથી %s ની બસ મળી જશે.");
        e("%s se seedhi bus yahan jaati hai:", "Direct buses from %s go to:", "%s થી સીધી બસ અહીં જાય છે:");
        e("Dhyan rakhe", "Please note", "ધ્યાન રાખો");
        e("Timing GSRTC ke schedule se li gayi hai%s. Bus kabhi late ya cancel ho sakti hai, nikalne se pehle depot pe confirm kar lo.", "Timings are from the GSRTC schedule%s. Buses can be late or cancelled, so confirm with the depot before you leave.", "સમય GSRTC ના શેડ્યૂલ પરથી લીધો છે%s. બસ ક્યારેક મોડી કે રદ થઈ શકે, નીકળતા પહેલા ડેપો પર કન્ફર્મ કરી લો.");
        e("%s depot", "%s depot", "%s ડેપો");
        e("Helpline", "Helpline", "હેલ્પલાઇન");
        e("Nikalegi", "Departs", "ઉપડશે");
        e("Pahunchegi", "Arrives", "પહોંચશે");
        e("Raasta", "Route", "રસ્તો");
        e("₹%d (lagbhag, ek insaan)", "₹%d (approx., per person)", "₹%d (આશરે, એક વ્યક્તિ)");
        e("Ticket", "Ticket", "ટિકિટ");
        e("Online booking ho sakti hai, ya bus me conductor se", "Book online, or buy from the conductor on the bus", "ઓનલાઇન બુકિંગ થઈ શકે, અથવા બસમાં કંડક્ટર પાસેથી");
        e("Bus me conductor se ticket lo", "Buy the ticket from the conductor on the bus", "બસમાં કંડક્ટર પાસેથી ટિકિટ લો");
        e("Ticket book", "Book ticket", "ટિકિટ બુક");
        e("Gaon ya shehar ka naam likho", "Type a village or town name", "ગામ કે શહેરનું નામ લખો");
        e("%s ki seedhi bus yahan se", "Direct buses to %s from", "%s ની સીધી બસ અહીંથી");
        e("%s se seedhi bus", "Direct buses from %s", "%s થી સીધી બસ");
        e("Sab jagah", "All places", "બધી જગ્યા");
        e("Baaki jagah", "Other places", "બાકી જગ્યા");
        e("%d min", "%d min", "%d મિનિટ");
        e("%d ghanta", "%d hr", "%d કલાક", "%d ghanta");
        e("%d ghanta %d min", "%d hr %d min", "%d કલાક %d મિનિટ", "%d ghanta %d min");

        // ---------- data (website texts) ----------
        e("KASHMIR GROUP TOUR · BHUJ SE", "KASHMIR GROUP TOUR · FROM BHUJ", "કાશ્મીર ગ્રુપ ટૂર · ભુજથી");
        e("Snow, Dal Lake aur Gulmarg", "Snow, Dal Lake and Gulmarg", "બરફ, દાલ લેક અને ગુલમર્ગ");
        e("Kashmir in winter", "Kashmir in winter", "શિયાળામાં કાશ્મીર", "Sardi me Kashmir");
        e("Bhuj to Jammu", "Bhuj to Jammu", "ભુજથી જમ્મુ", "Bhuj se Jammu");
        e("2 nights", "2 nights", "2 રાત", "2 raat");
        e("1 night", "1 night", "1 રાત", "1 raat");
        e("Mughal gardens", "Mughal gardens", "મુઘલ ગાર્ડન");
        e("Ganderbal Sindh River, Sonamarg Glacier", "Ganderbal Sindh River, Sonamarg Glacier", "ગાંદરબલ સિંધ નદી, સોનમર્ગ ગ્લેશિયર");
        e("Kesar & apple valleys", "Saffron & apple valleys", "કેસર અને એપલ વેલી", "Kesar aur apple valley");
        e("Pahalgam, Aishmuqam", "Pahalgam, Aishmuqam", "પહેલગામ, એશમુકામ");
        e("Jammu, then home", "Jammu, then home", "જમ્મુ, પછી ઘરે", "Jammu, phir ghar");
        e("Sleeper class", "Sleeper class", "સ્લીપર ક્લાસ");
        e("Sleeper class train, Bhuj to Jammu and back", "Sleeper class train, Bhuj to Jammu and back", "સ્લીપર ક્લાસ ટ્રેન, ભુજથી જમ્મુ અને પાછા", "Sleeper class train, Bhuj se Jammu aur wapas");
        e("3AC train, Bhuj to Jammu and back", "3AC train, Bhuj to Jammu and back", "3AC ટ્રેન, ભુજથી જમ્મુ અને પાછા", "3AC train, Bhuj se Jammu aur wapas");
        e("AC sleeper bus between Bhuj and the train", "AC sleeper bus between Bhuj and the train", "ભુજ અને ટ્રેન વચ્ચે AC સ્લીપર બસ", "Bhuj se train tak AC sleeper bus");
        e("Train both ways (Sleeper or 3AC)", "Train both ways (Sleeper or 3AC)", "બંને તરફ ટ્રેન (સ્લીપર અથવા 3AC)", "Aane jaane ki train (Sleeper ya 3AC)");
        e("Breakfast and dinner every day", "Breakfast and dinner every day", "દરરોજ નાસ્તો અને રાત્રિભોજન", "Roz breakfast aur dinner");
        e("Shikara", "Shikara", "શિકારા");
        e("Gondola", "Gondola", "ગોંડોલા");
        e("Horse ride", "Horse ride", "ઘોડેસવારી", "Ghode ki sawari");
        e("Union cab", "Union cab", "યુનિયન કેબ");
        e("Garden entry", "Garden entry", "ગાર્ડન એન્ટ્રી");
        e("Shopping", "Shopping", "શોપિંગ");
        e("Personal expenses", "Personal expenses", "અંગત ખર્ચ", "Personal kharcha");
        e("Hotel, deluxe 4 bed rooms", "Hotel, deluxe 4 bed rooms", "હોટેલ, ડીલક્સ 4 બેડ રૂમ");
        e("Hotel in Pahalgam", "Hotel in Pahalgam", "પહેલગામમાં હોટેલ", "Pahalgam me hotel");
        e("Rest before the train home", "Rest before the train home", "ઘરની ટ્રેન પહેલા આરામ", "Ghar ki train se pehle aaram");
        e("Thermals", "Thermals", "થર્મલ્સ");
        e("Jacket and shawl", "Jacket and shawl", "જેકેટ અને શાલ", "Jacket aur shawl");
        e("Gloves, cap, muffler", "Gloves, cap, muffler", "હાથમોજાં, ટોપી, મફલર");
        e("Woollen socks", "Woollen socks", "ઊનના મોજાં", "Oon ke mozay");
        e("Shoes with grip", "Shoes with grip", "ગ્રિપવાળા બૂટ", "Grip wale joote");
        e("Sunglasses", "Sunglasses", "સનગ્લાસ");
        e("Cold cream, lip balm", "Cold cream, lip balm", "કોલ્ડ ક્રીમ, લિપ બામ");
        e("ID card, postpaid SIM", "ID card, postpaid SIM", "ઓળખપત્ર, પોસ્ટપેડ સિમ");
        e("Your medicines", "Your medicines", "તમારી દવાઓ", "Apni dawaiyan");
        e("Trolley bag", "Trolley bag", "ટ્રોલી બેગ");
        e("Light blanket for the train", "Light blanket for the train", "ટ્રેન માટે હળવો ધાબળો", "Train ke liye halka kambal");
        e("Warm clothes for kids", "Warm clothes for kids", "બાળકો માટે ગરમ કપડાં", "Bachchon ke garam kapde");
        e("It felt like home", "It felt like home", "ઘર જેવું લાગ્યું", "Ghar jaisa laga");
        e("Safe for the whole family", "Safe for the whole family", "આખા પરિવાર માટે સલામત", "Poori family ke liye safe");
        e("Far less extra spending than we feared", "Far less extra spending than we feared", "ધાર્યા કરતાં ઘણો ઓછો વધારાનો ખર્ચ", "Socha tha usse bahut kam extra kharcha");
        e("Go at least once", "Go at least once", "એક વાર તો જરૂર જાઓ", "Ek baar zaroor jao");

        // FAQ
        e("Tour kahan se shuru hota hai?", "Where does the tour start?", "ટૂર ક્યાંથી શરૂ થાય છે?");
        e("Couple ko alag room mil sakta hai?", "Can a couple get a separate room?", "કપલને અલગ રૂમ મળી શકે?");
        e("Kaunsa khana included hai?", "Which meals are included?", "કયું જમવાનું સામેલ છે?");
        e("Kashmir aur Jammu me rehne ke dauran roz breakfast aur dinner. Raste ka lunch aur nashta included nahi hai.",
                "Breakfast and dinner every day during the stay in Kashmir and Jammu. Lunch and snacks on the way are not included.",
                "કાશ્મીર અને જમ્મુમાં રોકાણ દરમિયાન રોજ નાસ્તો અને રાત્રિભોજન. રસ્તાનું લંચ અને નાસ્તો સામેલ નથી.");
        e("Kashmir me extra kharcha kya hai?", "What are the extra costs in Kashmir?", "કાશ્મીરમાં વધારાનો ખર્ચ શું છે?");
        e("Shikara, gondola, horse ride, union cab, garden entry, shopping aur personal kharcha. Ye sab wahan jo karna ho uska hi paisa dena hota hai.",
                "Shikara, gondola, horse rides, union cab, garden entry, shopping and personal expenses. You only pay there for what you choose to do.",
                "શિકારા, ગોંડોલા, ઘોડેસવારી, યુનિયન કેબ, ગાર્ડન એન્ટ્રી, શોપિંગ અને અંગત ખર્ચ. ત્યાં જે કરવું હોય તેના જ પૈસા આપવાના.");
        e("Kaunsi jagah dekhenge?", "Which places will we see?", "કઈ જગ્યાઓ જોઈશું?");
        e("Seat kaise book kare?", "How do I book a seat?", "સીટ કેવી રીતે બુક કરવી?");
        e("WhatsApp karo 63551 35992 pe ya call karo 78746 35992 pe, apni date aur kitne log hain bata do. Seat WhatsApp pe confirm hoti hai.",
                "WhatsApp 63551 35992 or call 78746 35992 with your date and number of people. Seats are confirmed on WhatsApp.",
                "63551 35992 પર WhatsApp કરો અથવા 78746 35992 પર કૉલ કરો, તારીખ અને કેટલા લોકો છો તે જણાવો. સીટ WhatsApp પર કન્ફર્મ થાય છે.");
        // OTA 17: seats, itinerary PDF, package timelines, notifications, side menu
        e("Departure date chuno", "Pick a departure date", "પ્રસ્થાન તારીખ પસંદ કરો");
        e("Date chuno, har din ki tareekh aur jagah neeche dikhegi", "Pick a date to see where you will be on each day", "તારીખ પસંદ કરો, દરેક દિવસની તારીખ અને જગ્યા નીચે દેખાશે");
        e("Apni date chuno", "Pick your date", "તમારી તારીખ પસંદ કરો");
        e("Doosri date", "Other date", "બીજી તારીખ");
        e("Full", "Full", "ફુલ");
        e("%d left", "%d left", "%d બાકી");
        e("%d/%d booked", "%d/%d booked", "%d/%d બુક");
        e("Group tour itinerary", "Group tour itinerary", "ગ્રુપ ટૂર પ્રવાસ યોજના");
        e("Kashmir Winter Tour 2026 · 4 pages", "Kashmir Winter Tour 2026 · 4 pages", "કાશ્મીર વિન્ટર ટૂર 2026 · 4 પાના");
        e("Dekho", "View", "જુઓ");
        e("Download PDF", "Download PDF", "PDF ડાઉનલોડ");
        e("Zoom karne ke liye PDF download karo", "Download the PDF to zoom in", "ઝૂમ કરવા PDF ડાઉનલોડ કરો");
        e("Notifications", "Notifications", "નોટિફિકેશન");
        e("Sanzari office ki taraf se naye updates", "Latest updates from the Sanzari office", "સાન્ઝરી ઓફિસ તરફથી નવી અપડેટ");
        e("Abhi koi notification nahi hai.", "No notifications yet.", "હજી કોઈ નોટિફિકેશન નથી.");
        e("NEW", "NEW", "નવું");
        e("%d min ago", "%d min ago", "%d મિનિટ પહેલાં");
        e("%d hours ago", "%d hours ago", "%d કલાક પહેલાં");
        e("%d days ago", "%d days ago", "%d દિવસ પહેલાં");
        e("Aaj nikal raha", "Leaves today", "આજે નીકળે છે");
        e("Kal nikal raha", "Leaves tomorrow", "કાલે નીકળે છે");
        e("Kashmir Group Tour", "Kashmir Group Tour", "કાશ્મીર ગ્રુપ ટૂર");
        e("Itinerary PDF", "Itinerary PDF", "પ્રવાસ યોજના PDF");
        e("Call office", "Call office", "ઓફિસ કૉલ");
        e("Update check karo", "Check for updates", "અપડેટ ચેક કરો");
        e("App bundle %d", "App bundle %d", "એપ બંડલ %d");
        e("Bhuj · Since 1990", "Bhuj · Since 1990", "ભુજ · 1990 થી");
        // booking forms + new side menu
        e("Custom package", "Custom package", "કસ્ટમ પેકેજ");
        e("Cab / Bus booking", "Cab / Bus booking", "કેબ / બસ બુકિંગ");
        e("Hotel booking", "Hotel booking", "હોટલ બુકિંગ");
        e("Train / Flight tickets", "Train / Flight tickets", "ટ્રેન / ફ્લાઇટ ટિકિટ");
        e("Custom Package", "Custom Package", "કસ્ટમ પેકેજ");
        e("Cab/Bus", "Cab/Bus", "કેબ/બસ");
        e("Hotel Book", "Hotel Book", "હોટલ બુક");
        e("Train/Flight", "Train/Flight", "ટ્રેન/ફ્લાઇટ");
        e("Pickup, drop aur gaadi chuno", "Pick your pickup, drop and vehicle", "પિકઅપ, ડ્રોપ અને ગાડી પસંદ કરો");
        e("Shehar, dates aur hotel type batao", "Tell us the city, dates and hotel type", "શહેર, તારીખ અને હોટલ પ્રકાર જણાવો");
        e("Kahan se kahan, kab aur kaunsi class", "From, to, date and class", "ક્યાંથી ક્યાં, ક્યારે અને કયો ક્લાસ");
        e("Apni pasand ka tour, hum plan banayenge", "Your kind of tour, we plan it for you", "તમારી પસંદની ટૂર, અમે પ્લાન બનાવીશું");
        e("Aapki details", "Your details", "તમારી વિગત");
        e("Trip", "Trip", "ટ્રિપ");
        e("Safar", "Journey", "સફર");
        e("Stay", "Stay", "રોકાણ");
        e("Ticket", "Ticket", "ટિકિટ");
        e("Aur kuch?", "Anything else?", "બીજું કંઈ?");
        e("Jaise Rakesh Patel", "e.g. Rakesh Patel", "જેમ કે રાકેશ પટેલ");
        e("10 digit mobile", "10 digit mobile", "10 અંકનો મોબાઇલ");
        e("Jaise Kashmir, Goa, Kerala", "e.g. Kashmir, Goa, Kerala", "જેમ કે કાશ્મીર, ગોવા, કેરળ");
        e("Pickup jagah", "Pickup place", "પિકઅપ જગ્યા");
        e("Drop jagah", "Drop place", "ડ્રોપ જગ્યા");
        e("Jaise Srinagar, Manali", "e.g. Srinagar, Manali", "જેમ કે શ્રીનગર, મનાલી");
        e("Jaise Bhuj", "e.g. Bhuj", "જેમ કે ભુજ");
        e("Jaise Jammu Tawi", "e.g. Jammu Tawi", "જેમ કે જમ્મુ તાવી");
        e("Koi khaas zaroorat ho to likho (optional)", "Any special needs? (optional)", "કોઈ ખાસ જરૂર હોય તો લખો (વૈકલ્પિક)");
        e("Date chuno", "Pick a date", "તારીખ પસંદ કરો");
        e("WhatsApp pe bhejo", "Send on WhatsApp", "WhatsApp પર મોકલો");
        e("35 saal ka bharosa · Bhuj office · Reply 30 min me", "Trusted for 35 years · Bhuj office · Reply in 30 min", "35 વર્ષનો વિશ્વાસ · ભુજ ઓફિસ · 30 મિનિટમાં જવાબ");
        e("Apna naam likho", "Please enter your name", "તમારું નામ લખો");
        e("Sahi WhatsApp number likho", "Please enter a valid WhatsApp number", "સાચો WhatsApp નંબર લખો");
        e("Bhuj · Since 1990 · 35 saal ka bharosa", "Bhuj · Since 1990 · Trusted for 35 years", "ભુજ · 1990 થી · 35 વર્ષનો વિશ્વાસ");
        e("Menu", "Menu", "મેનુ");
        e("Explore", "Explore", "એક્સપ્લોર");
        e("Full Name", "Full Name", "પૂરું નામ");
        e("WhatsApp Number", "WhatsApp Number", "WhatsApp નંબર");
        e("Destination", "Destination", "સ્થળ");
        e("Travel Date", "Travel Date", "મુસાફરીની તારીખ");
        e("Days", "Days", "દિવસ");
        e("Nights", "Nights", "રાત");
        e("Adults", "Adults", "મોટા");
        e("Children", "Children", "બાળકો");
        e("Hotel Preference", "Hotel Preference", "હોટલ પસંદગી");
        e("Cab Type", "Cab Type", "કેબ પ્રકાર");
        e("Vehicle", "Vehicle", "વાહન");
        e("From Location", "From Location", "ક્યાંથી");
        e("To Location", "To Location", "ક્યાં સુધી");
        e("Pickup Date", "Pickup Date", "પિકઅપ તારીખ");
        e("Drop-off Date", "Drop-off Date", "ડ્રોપ તારીખ");
        e("Passengers", "Passengers", "મુસાફરો");
        e("City or Location", "City or Location", "શહેર અથવા જગ્યા");
        e("Check-in", "Check-in", "ચેક-ઇન");
        e("Check-out", "Check-out", "ચેક-આઉટ");
        e("Ticket Type", "Ticket Type", "ટિકિટ પ્રકાર");
        e("From", "From", "ક્યાંથી");
        e("To", "To", "ક્યાં");
        e("Class Preference", "Class Preference", "ક્લાસ પસંદગી");
        e("Specific Requirements", "Specific Requirements", "ખાસ જરૂરિયાત");
    }
}
