package com.sanzaritourism.shell;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

/**
 * Hears the phone's call state. When a call ends (back to IDLE), it waits a moment so the call log is
 * written, then asks the bundle (com.sanzaritourism.app.CallPopup) what to do. The bundle checks that
 * this is the office phone and shows the popup, so all rules can change by OTA.
 */
public class CallReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String st = i.getStringExtra("state");
        if (st == null) return;
        SharedPreferences p = c.getSharedPreferences("sanzari_staff_callstate", Context.MODE_PRIVATE);
        String prev = p.getString("s", "IDLE");
        p.edit().putString("s", st).apply();
        if (!"IDLE".equals(st) || "IDLE".equals(prev)) return;
        final PendingResult pr = goAsync();
        final Context app = c.getApplicationContext();
        new Thread(new Runnable() {
            public void run() {
                try {
                    Thread.sleep(1500);
                    ClassLoader cl = Boot.quietLoader(app);
                    cl.loadClass("com.sanzaritourism.app.CallPopup").getMethod("ended", Context.class).invoke(null, app);
                } catch (Throwable ignored) {}
                pr.finish();
            }
        }).start();
    }
}
