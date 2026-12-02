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
    public static String HERO_SUB = "9 din · 15 jagah · Breakfast + dinner · Houseboat";
    public static String PRICE_FROM = "₹13,999";
    public static String COUPLE_NOTE = "Couple ke liye private room: ₹3,000 extra per couple.";
    public static String BANNER_TEXT = "";   // offer / announcement strip on Home, empty = hidden
    public static String BANNER_LINK = "";   // optional link for the banner
    public static String BOOK_MESSAGE = "Hi Sanzari Tourism, mane Kashmir Group Tour 2026 (Bhuj thi) ma seat book karvi che.";

    /** Which design My Trip and Contact use (1 or 2); set live from app-content.json. */
    public static int TRIP_STYLE = 2, CONTACT_STYLE = 2;

    public static String[] DEPARTURES = {
            "2026-10-24", "2026-11-05", "2026-11-15", "2026-11-26", "2026-12-05", "2026-12-15", "2026-12-26"};

    public static String[] HERO = {
            "asset:hero/kashmir-winter.jpg", "asset:hero/dal-lake.jpg", "asset:hero/sonamarg.jpg", "asset:hero/pahalgam.jpg"};
    public static String[] HERO_CAPTION = {"Kashmir in winter", "Dal Lake", "Sonamarg", "Pahalgam"};

    static String wiki(String p) { return "https://upload.wikimedia.org/wikipedia/commons/thumb/" + p; }

    public static String[][] ROUTE = {
            // title, places, image, stay
            {"Bhuj to Jammu", "AC sleeper bus, then train via Chandigarh", wiki("c/cc/Humsafar_Express_TPTY_JAMMU_TAWI_02102019.jpg/500px-Humsafar_Express_TPTY_JAMMU_TAWI_02102019.jpg"), ""},
            {"Srinagar", "City tour, Shankaracharya Temple, Hazratbal", wiki("a/ad/Shankaracharya_Temple%2C_Srinagar_and_views_around_-_vrvvkbjk2k23iph_%2867%29.jpg/500px-Shankaracharya_Temple%2C_Srinagar_and_views_around_-_vrvvkbjk2k23iph_%2867%29.jpg"), "2 nights"},
            {"Mughal gardens", "Shalimar Garden, Mughal Garden, Nishat Bagh", wiki("1/1d/Shalimar_Bagh%2C_Srinagar.jpg/500px-Shalimar_Bagh%2C_Srinagar.jpg"), ""},
            {"Dal Lake", "Night on a deluxe houseboat", wiki("2/24/Dal_lake_by_Ahanger_HOBO.jpg/500px-Dal_lake_by_Ahanger_HOBO.jpg"), "1 night"},
            {"Sonamarg", "Ganderbal Sindh River, Sonamarg Glacier", wiki("8/8f/SonamargValley.jpg/500px-SonamargValley.jpg"), ""},
            {"Gulmarg", "A day in the snow", wiki("f/fe/Abandoned_Gulmarg_Hotel.jpg/500px-Abandoned_Gulmarg_Hotel.jpg"), ""},
            {"Kesar & apple valleys", "Kesar Valley, Apple Valley, Bat Factory", wiki("a/ad/Saffron_From_Pampore.jpg/500px-Saffron_From_Pampore.jpg"), ""},
            {"Pahalgam", "Pahalgam, Aishmuqam", wiki("1/19/Betaab_Valley_Pahalgam.jpg/500px-Betaab_Valley_Pahalgam.jpg"), "1 night"},
            {"Jammu, then home", "Night in Jammu, train and bus back to Bhuj", wiki("c/c2/Bahu_Fort%2C_Jammu.jpg/500px-Bahu_Fort%2C_Jammu.jpg"), "1 night"},
    };

    /** Group tour length in days (Bhuj to Bhuj). */
    public static final int TRIP_DAYS = 10;

    /** Day-by-day plan; day 1 is the departure date. place, what happens, image, night stay, emoji (when no image). */
    public static String[][] DAYS = {
            {"Bhuj", "Bhuj se AC sleeper bus me safar shuru", "", "", "🚌"},
            {"Jodhpur", "Jodhpur se train, Chandigarh hote hue Jammu", ROUTE[0][2], "Train me", "🚆"},
            {"Jammu", "Jammu pahunch ke Kashmir ki taraf", ROUTE[8][2], "", ""},
            {"Sonmarg", "Sindh river aur Sonamarg glacier", ROUTE[4][2], "Srinagar hotel", ""},
            {"Gulmarg", "Poora din snow me", ROUTE[5][2], "Srinagar hotel", ""},
            {"Srinagar", "Shankaracharya, Hazratbal, Mughal gardens, Dal Lake", ROUTE[3][2], "Dal Lake houseboat", ""},
            {"Pahalgam", "Kesar aur Apple valley, Bat factory, Aishmuqam", ROUTE[7][2], "Pahalgam hotel", ""},
            {"Jammu", "Pahalgam se Jammu, raat Jammu me", ROUTE[8][2], "Jammu hotel", ""},
            {"Jodhpur", "Jammu se train, wapas Jodhpur", ROUTE[0][2], "", "🚆"},
            {"Bhuj", "Bus se wapas Bhuj, ghar 🏠", "", "", "🚌"},
    };

    public static String[][] PLANS = {
            {"Sleeper class", "₹13,999", "Sleeper class train, Bhuj to Jammu and back"},
            {"3AC", "₹15,999", "3AC train, Bhuj to Jammu and back"},
    };

    public static String[] INCLUDED = {
            "AC sleeper bus between Bhuj and the train",
            "Train both ways (Sleeper or 3AC)",
            "2 nights Srinagar, 1 night Dal Lake houseboat",
            "1 night Pahalgam, 1 night Jammu",
            "Breakfast and dinner every day",
            "Tempo traveller for all sightseeing in Kashmir",
    };

    public static String[] NOT_INCLUDED = {
            "Shikara", "Gondola", "Horse ride", "Union cab", "Garden entry", "Shopping", "Personal expenses"};

    public static String[][] STAYS = {
            {"2 nights", "Srinagar", "Hotel, deluxe 4 bed rooms", "1"},
            {"1 night", "Dal Lake houseboat", "Deluxe houseboat on the lake", "3"},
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
            {"Tour kahan se shuru hota hai?", "Bhuj se. Group AC sleeper bus se Rajasthan jaata hai, phir train se Chandigarh hote hue Jammu. Hamara office 210 Laxmi Chambers, New Station Road, Bhuj me hai."},
            {"₹13,999 aur ₹15,999 me kya fark hai?", "Sirf train ka class. ₹13,999 sleeper class hai aur ₹15,999 3AC. Hotel, houseboat, khana aur Kashmir me tempo traveller dono me same hai."},
            {"Couple ko alag room mil sakta hai?", "Haan. Private couple room ₹3,000 extra per couple. Baaki rooms deluxe 4 bed rooms hain jo group me share hote hain."},
            {"Kaunsa khana included hai?", "Kashmir aur Jammu me rehne ke dauran roz breakfast aur dinner. Raste ka lunch aur nashta included nahi hai."},
            {"Kashmir me extra kharcha kya hai?", "Shikara, gondola, horse ride, union cab, garden entry, shopping aur personal kharcha. Ye sab wahan jo karna ho uska hi paisa dena hota hai."},
            {"Kaunsi jagah dekhenge?", "Srinagar, Shankaracharya Temple, Hazratbal, Shalimar, Nishat aur Mughal gardens, Dal Lake, Sonamarg, Gulmarg, Kesar aur Apple valley, Pahalgam, Aishmuqam aur Jammu."},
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
