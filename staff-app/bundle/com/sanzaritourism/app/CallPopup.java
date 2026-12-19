package com.sanzaritourism.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.os.Build;
import android.provider.CallLog;
import android.provider.Settings;

import org.json.JSONObject;

/**
 * Office phone: popup right after a call ends (staff APK v1.3+). The shell's CallReceiver calls
 * {@link #ended(Context)} when the phone goes back to idle. We read the last call from the call log,
 * work out who it was (new number / lead / booked customer) from the phone copy of Accounts data, and
 * open {@link CallPopupScreen} over the dialer. Without "draw over other apps" permission we post a
 * notification instead, which opens the same popup.
 */
public final class CallPopup {
    static final String READ_STATE = "android.permission.READ_PHONE_STATE";
    static final String NOTIFY = "android.permission.POST_NOTIFICATIONS";

    private CallPopup() {}

    static SharedPreferences p(Context c) { return CallLeads.p(c); }

    /** Popup switch (on by default once "Ye office phone hai" is on). */
    public static boolean on(Context c) { return p(c).getBoolean("popup", true); }
    public static void setOn(Context c, boolean v) { p(c).edit().putBoolean("popup", v).apply(); }

    /** True when this APK can hear call state (staff APK v1.3 or newer). */
    public static boolean shellReady(Context c) {
        try {
            PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), PackageManager.GET_PERMISSIONS);
            if (pi.requestedPermissions != null) for (String s : pi.requestedPermissions) if (READ_STATE.equals(s)) return true;
        } catch (Throwable ignored) {}
        return false;
    }

    public static boolean hasState(Context c) { return c.checkSelfPermission(READ_STATE) == PackageManager.PERMISSION_GRANTED; }

    public static boolean canOverlay(Context c) {
        try { return Settings.canDrawOverlays(c); } catch (Throwable t) { return false; }
    }

    /** "Lead nahi hai": this number gets no popup and no auto lead on this phone. */
    public static boolean hidden(Context c, String p10) { return p(c).getBoolean("hide_" + p10, false); }
    public static void hide(Context c, String p10) { p(c).edit().putBoolean("hide_" + p10, true).apply(); }

    /** Called by the shell (CallReceiver) a moment after a call ends. */
    public static void ended(Context c) {
        try {
            if (!CallLeads.on(c) || !on(c) || !CallLeads.hasPerms(c)) return;
            Cursor cur = c.getContentResolver().query(CallLog.Calls.CONTENT_URI,
                    new String[]{CallLog.Calls.NUMBER, CallLog.Calls.TYPE, CallLog.Calls.DATE, CallLog.Calls.DURATION, CallLog.Calls.CACHED_NAME},
                    null, null, CallLog.Calls.DATE + " DESC");
            if (cur == null) return;
            String num = null, name = null;
            int type = 0;
            long date = 0, dur = 0;
            try {
                if (cur.moveToFirst()) { num = cur.getString(0); type = cur.getInt(1); date = cur.getLong(2); dur = cur.getLong(3); name = cur.getString(4); }
            } finally { cur.close(); }
            if (num == null || System.currentTimeMillis() - date > 5 * 60000L) return;
            if (date == p(c).getLong("lastPopup", 0)) return;               // this call already had its popup
            String p10 = StaffData.phone10(num);
            if (p10.length() != 10 || p10.charAt(0) < '6' || type == 6) return;
            if (hidden(c, p10)) return;
            if (name == null || name.trim().length() == 0) name = CallLeads.contactName(c, p10);
            if (StaffData.loadedAt == 0) StaffData.loadCache(c);
            String kind = kind(p10);
            if ("new".equals(kind) && CallLeads.skipContacts(c) && name != null && name.trim().length() > 0) return;
            p(c).edit().putLong("lastPopup", date).apply();
            open(c, p10, name == null ? "" : name.trim(), type, dur, date, false);
        } catch (Throwable ignored) {}
    }

    /** "booked" / "lead" / "new" for a 10-digit number. */
    static String kind(String p10) {
        for (JSONObject b : StaffData.get("tourBookings")) if (!StaffData.cancelled(b) && p10.equals(StaffData.phone10(StaffData.str(b, "customerPhone")))) return "booked";
        for (JSONObject q : StaffData.get("tourInquiries")) if (p10.equals(StaffData.phone10(StaffData.str(q, "customerPhone")))) return "lead";
        return "new";
    }

    static Intent intent(Context c, String p10, String name, int type, long dur, long date, boolean test) {
        return new Intent().setClassName(c.getPackageName(), "com.sanzaritourism.shell.PopupActivity")
                .putExtra("screen", "com.sanzaritourism.app.CallPopupScreen")
                .putExtra("phone", p10).putExtra("name", name).putExtra("type", type).putExtra("dur", dur)
                .putExtra("date", date).putExtra("test", test)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    }

    /** Shows the popup; when Android does not allow it from the background, posts a notification instead. */
    static void open(Context c, String p10, String name, int type, long dur, long date, boolean test) {
        Intent i = intent(c, p10, name, type, dur, date, test);
        if (test || Build.VERSION.SDK_INT < 29 || canOverlay(c)) {
            try { c.startActivity(i); return; } catch (Throwable ignored) {}
        }
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) {
                Class<?> ch = Class.forName("android.app.NotificationChannel");
                Object o = ch.getConstructor(String.class, CharSequence.class, int.class).newInstance("calls", "Call ke baad lead", 4 /* IMPORTANCE_HIGH */);
                NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(nm, o);
            }
            PendingIntent pi = PendingIntent.getActivity(c, (int) (date % 100000), i, PendingIntent.FLAG_UPDATE_CURRENT | 0x04000000 /* FLAG_IMMUTABLE */);
            String who = name != null && name.length() > 0 ? name : "+91 " + p10;
            Notification.Builder nb = Build.VERSION.SDK_INT >= 26
                    ? Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, "calls") : new Notification.Builder(c);
            nb.setSmallIcon(c.getApplicationInfo().icon).setContentTitle("Call khatam: " + who)
                    .setContentText("Tap karke lead / note save karo").setContentIntent(pi).setAutoCancel(true)
                    .setPriority(Notification.PRIORITY_HIGH);
            nm.notify(7100, nb.build());
        } catch (Throwable ignored) {}
    }
}
