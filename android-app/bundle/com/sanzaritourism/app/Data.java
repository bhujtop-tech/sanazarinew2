package com.sanzaritourism.app;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** Content for the Kashmir Group Tour, mirrored from sanzaritourism.com/kashmirgrouptour. */
public final class Data {
    private Data() {}

    // Texts that can be changed live from app-content.json
    public static String HERO_KICKER = "KASHMIR GROUP TOUR · BHUJ SE";
    public static String HERO_TITLE = "Snow, Dal Lake aur Gulmarg";
    public static String HERO_SUB = "10 din · 15 jagah · Breakfast + dinner · Private car";
    public static String PRICE_FROM = "₹14,000";
    public static String COUPLE_NOTE = "Couple ke liye private room: ₹4,000 extra per couple.";
    public static String BANNER_TEXT = "";   // offer / announcement strip on Home, empty = hidden
    public static String BANNER_LINK = "";   // optional link for the banner
    public static String BOOK_MESSAGE = "Hi Sanzari Tourism, mane Kashmir Group Tour 2026 (Bhuj thi) ma seat book karvi che.";

    /** Which design My Trip and Contact use (1 or 2); set live from app-content.json. */
    public static int TRIP_STYLE = 3, CONTACT_STYLE = 2;

    public static String[] DEPARTURES = {
            "2026-11-26", "2026-12-05", "2026-12-15", "2026-12-26", "2027-01-06", "2027-01-17", "2027-01-28"};

    public static String[] HERO = {
            "asset:hero/kashmir-winter.jpg", "asset:hero/dal-lake.jpg", "asset:hero/sonamarg.jpg", "asset:hero/pahalgam.jpg"};
    public static String[] HERO_CAPTION = {"Kashmir in winter", "Dal Lake", "Sonamarg", "Pahalgam"};

    static String wiki(String p) { return "https://upload.wikimedia.org/wikipedia/commons/thumb/" + p; }

    public static String[][] ROUTE = {
            // title, places, image, stay
            {"Bhuj to Jammu", "AC sleeper bus, then Sleeper or 3AC train", wiki("c/cc/Humsafar_Express_TPTY_JAMMU_TAWI_02102019.jpg/500px-Humsafar_Express_TPTY_JAMMU_TAWI_02102019.jpg"), ""},
            {"Srinagar", "City tour, evening by Dal Lake", wiki("a/ad/Shankaracharya_Temple%2C_Srinagar_and_views_around_-_vrvvkbjk2k23iph_%2867%29.jpg/500px-Shankaracharya_Temple%2C_Srinagar_and_views_around_-_vrvvkbjk2k23iph_%2867%29.jpg"), "3 nights"},
            {"Dal Lake", "Evening walk along the lake", wiki("2/24/Dal_lake_by_Ahanger_HOBO.jpg/500px-Dal_lake_by_Ahanger_HOBO.jpg"), ""},
            {"Gulmarg", "Snow hill station, Hazratbal in the evening", wiki("f/fe/Abandoned_Gulmarg_Hotel.jpg/500px-Abandoned_Gulmarg_Hotel.jpg"), ""},
            {"Sonamarg", "Ganderbal Sindh River, Sonamarg Glacier", wiki("8/8f/SonamargValley.jpg/500px-SonamargValley.jpg"), ""},
            {"Mughal gardens", "Shankaracharya Temple, Shalimar Garden, Nishat Bagh, Mughal Garden", wiki("1/1d/Shalimar_Bagh%2C_Srinagar.jpg/500px-Shalimar_Bagh%2C_Srinagar.jpg"), ""},
            {"Kesar & apple valleys", "Kesar fields, Apple Valley, Bat Factory", wiki("a/ad/Saffron_From_Pampore.jpg/500px-Saffron_From_Pampore.jpg"), ""},
            {"Pahalgam", "Pahalgam, Aishmuqam", wiki("1/19/Betaab_Valley_Pahalgam.jpg/500px-Betaab_Valley_Pahalgam.jpg"), "1 night"},
            {"Jammu, then home", "Night in Jammu, sleeper train and bus back to Bhuj", wiki("c/c2/Bahu_Fort%2C_Jammu.jpg/500px-Bahu_Fort%2C_Jammu.jpg"), "1 night"},
    };

    /** Group tour length in days (Bhuj to Bhuj). */
    public static int TRIP_DAYS = 10;

    /** Day-by-day plan; day 1 is the departure date. place, what happens, image, night stay, emoji (when no image). */
    public static String[][] DAYS = {
            {"Bhuj", "Bhuj se AC sleeper bus, Jodhpur ki taraf", "", "Bus me", "🚌"},
            {"Jodhpur", "Jodhpur se Sleeper / 3AC train, Jammu ki taraf", ROUTE[0][2], "Train me", "🚆"},
            {"Srinagar", "Jammu se private car me Srinagar. Shaam ko Dal Lake kinare ghoomna aur Srinagar city", ROUTE[2][2], "Srinagar hotel", ""},
            {"Sonmarg", "Ganderbal ki Sindh river ke kinare se Sonamarg aur glacier", ROUTE[4][2], "Srinagar hotel", ""},
            {"Gulmarg", "Gulmarg hill station, snow aur pahad. Shaam ko Hazratbal", ROUTE[3][2], "Srinagar hotel", ""},
            {"Pahalgam", "Shankaracharya, Shalimar, Nishat bagh, Mughal garden. Phir Kesar khet, Apple valley aur Bat factory hote hue Pahalgam", ROUTE[7][2], "Pahalgam hotel", ""},
            {"Jammu", "Pahalgam valley aur Aishmuqam, phir private car se Jammu", ROUTE[8][2], "Jammu hotel", ""},
            {"Jammu", "Jammu se sleeper train, Jodhpur ki taraf", ROUTE[0][2], "Train me", "🚆"},
            {"Jodhpur", "Jodhpur se sleeper bus, Bhuj ki taraf", "", "Bus me", "🚌"},
            {"Bhuj", "Sleeper bus se Bhuj, ghar 🏠", "", "", "🚌"},
    };

    /** My Trip timeline (one row per day from the departure date): title, places (| separated), mode, night, meals 1/0, photo. */
    public static String[][] TIMELINE = {
            {"Leave Bhuj", "AC sleeper bus|To Jodhpur", "bus", "Bus", "0", ""},
            {"Jodhpur → Jammu", "Sleeper / 3AC train|Rajasthan|Punjab", "train", "Train", "0", ""},
            {"Jammu → Srinagar", "Private car|Dal Lake walk|Srinagar city", "car", "Srinagar", "1", U.SITE + "/images/kashmir-winter-postcard.jpg"},
            {"Sonamarg", "Sindh river|Glacier", "car", "Srinagar", "1", "asset:hero/sonamarg.jpg"},
            {"Gulmarg", "Snow fields|Hazratbal", "car", "Srinagar", "1", "asset:hero/kashmir-winter.jpg"},
            {"Srinagar → Pahalgam", "Shankaracharya|Mughal gardens|Kesar fields|Apple valley", "car", "Pahalgam", "1", "asset:hero/pahalgam.jpg"},
            {"Pahalgam → Jammu", "Pahalgam valley|Aishmuqam", "car", "Jammu", "1", ""},
            {"Jammu → Jodhpur", "Sleeper train", "train", "Train", "0", ""},
            {"Jodhpur → Bhuj", "Sleeper bus", "bus", "Bus", "0", ""},
            {"Home, Bhuj", "Welcome home", "home", "Home", "0", ""},
    };

    /** Hotels: city, nights, check-in day (0 = departure day), photo. */
    public static String[][] HOTELS = {
            {"Srinagar", "3", "2", U.SITE + "/images/kashmir-winter-postcard.jpg"},
            {"Pahalgam", "1", "5", "asset:hero/pahalgam.jpg"},
            {"Jammu", "1", "6", ""},
    };

    public static String[][] PLANS = {
            {"Sleeper class", "₹14,000", "Sleeper class train, Bhuj to Jammu and back"},
            {"3AC", "₹16,000", "3AC train, Bhuj to Jammu and back"},
    };

    public static String[] INCLUDED = {
            "AC sleeper bus between Bhuj and the train",
            "Train both ways (Sleeper or 3AC)",
            "3 nights Srinagar, 1 night Pahalgam, 1 night Jammu",
            "2 star hotels, deluxe 4 bed rooms",
            "Breakfast and dinner every day",
            "Private car for 6 days in Kashmir",
            "Sightseeing of all 15 places",
    };

    public static String[] NOT_INCLUDED = {
            "Shikara", "Gondola", "Horse ride", "Union cab", "Garden entry", "Shopping", "Personal expenses"};

    public static String[][] STAYS = {
            {"3 nights", "Srinagar", "Hotel, deluxe 4 bed rooms", "1"},
            {"1 night", "Pahalgam", "Hotel in Pahalgam", "7"},
            {"1 night", "Jammu", "Rest before the train home", "8"},
    };

    public static String[][] PACKING = {
            {"thermal", "Thermals"}, {"jacket-shawl", "Jacket and shawl"}, {"gloves-cap-muffler", "Gloves, cap, muffler"},
            {"woolen-socks", "Woollen socks"}, {"grip-shoes", "Shoes with grip"}, {"sunglasses", "Sunglasses"},
            {"cold-cream-lip-balm", "Cold cream, lip balm"}, {"id-card-sim", "ID card, postpaid SIM"},
            {"medicines", "Your medicines"}, {"trolley-bag", "Trolley bag"}, {"blankets", "Light blanket for the train"},
            {"kids-winter-clothes", "Warm clothes for kids"},
    };

    public static String[][] FAQ = {
            {"Tour kahan se shuru hota hai?", "Bhuj se. Group AC sleeper bus se nikalta hai, phir Sleeper ya 3AC train se Rajasthan aur Punjab hote hue Jammu. Hamara office 210 Laxmi Chambers, New Station Road, Bhuj me hai."},
            {"₹14,000 aur ₹16,000 me kya fark hai?", "Sirf train ka class. ₹14,000 sleeper class hai aur ₹16,000 3AC. Hotel, khana aur Kashmir me private car dono me same hai."},
            {"Couple ko alag room mil sakta hai?", "Haan. Private couple room ₹4,000 extra per couple. Baaki rooms deluxe 4 bed rooms hain jo group me share hote hain."},
            {"Bachchon ka kiraya kitna hai?", "0 se 4 saal ke bachche free. 5 se 11 saal ke liye 82% ticket, aur 12 saal se upar full ticket."},
            {"Kaunsa khana included hai?", "Kashmir aur Jammu me rehne ke dauran roz breakfast aur dinner. Raste ka lunch aur nashta included nahi hai."},
            {"Kashmir me extra kharcha kya hai?", "Shikara, gondola, horse ride, union cab, garden entry, shopping aur personal kharcha. Ye sab wahan jo karna ho uska hi paisa dena hota hai."},
            {"Kaunsi jagah dekhenge?", "Srinagar city, Dal Lake, Shankaracharya Temple, Shalimar Garden, Mughal Garden, Nishat Bagh, Hazratbal, Ganderbal Sindh river, Sonamarg Glacier, Gulmarg, Apple Valley, Kesar Valley, Bat factory, Pahalgam aur Aishmuqam."},
            {"Seat kaise book kare?", "WhatsApp karo 63551 35992 pe ya call karo 78746 35992 pe, apni date aur kitne log hain bata do. Seat WhatsApp pe confirm hoti hai."},
    };

    public static String[][] FEEDBACK = {
            {"feedback-1", "0:40", "It felt like home"},
            {"feedback-2", "0:16", "Safe for the whole family"},
            {"feedback-3", "1:16", "Far less extra spending than we feared"},
            {"feedback-4", "0:37", "Go at least once"},
    };

    public static String[] TOURS_FOR_ENQUIRY = {
            "Kashmir Group Tour (Bhuj)", "Kashmir Private Package", "Ladakh", "Himachal", "Goa", "Rajasthan", "Other"};

    // ---------- dates ----------

    public static Date parse(String iso) {
        try { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(iso); } catch (Exception e) { return null; }
    }

    public static String pretty(String iso) {
        Date d = parse(iso);
        return d == null ? iso : new SimpleDateFormat("d MMM", Locale.ENGLISH).format(d);
    }

    public static String prettyFull(Date d) {
        return new SimpleDateFormat("EEE, d MMM yyyy", Locale.ENGLISH).format(d);
    }

    public static Date addDays(Date d, int n) {
        Calendar c = Calendar.getInstance();
        c.setTime(d);
        c.add(Calendar.DAY_OF_MONTH, n);
        return c.getTime();
    }

    /** Departures that have not left yet (today counts). */
    public static List<String> upcoming() {
        List<String> out = new ArrayList<String>();
        Calendar today = Calendar.getInstance();
        today.set(Calendar.HOUR_OF_DAY, 0); today.set(Calendar.MINUTE, 0);
        today.set(Calendar.SECOND, 0); today.set(Calendar.MILLISECOND, 0);
        for (String s : DEPARTURES) {
            Date d = parse(s);
            if (d != null && !d.before(today.getTime())) out.add(s);
        }
        return out;
    }

    /** "12 din 04:31:09" style countdown to a date at 00:00. */
    public static String[] countdown(Date target) {
        long ms = target.getTime() - System.currentTimeMillis();
        if (ms < 0) ms = 0;
        long s = ms / 1000;
        return new String[]{
                String.valueOf(s / 86400),
                String.format(Locale.US, "%02d", (s % 86400) / 3600),
                String.format(Locale.US, "%02d", (s % 3600) / 60),
                String.format(Locale.US, "%02d", s % 60)};
    }
}
