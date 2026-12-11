package com.sanzaritourism.shell;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;

/**
 * Google Play build of Boot: every screen is compiled into the app itself.
 * No code is downloaded; new screens and features arrive as Google Play updates.
 * (Texts, photos, prices and trips still come live from the website and Firestore.)
 */
public final class Boot {
    public static final int SHELL_VERSION = 2;
    static int activeVersion = 0;
    private Boot() {}

    static ClassLoader loader(Context c) { return Boot.class.getClassLoader(); }
    static ClassLoader quietLoader(Context c) { return Boot.class.getClassLoader(); }
    static void healthy(Context c) {}
    static boolean fallBack(Context c) { return false; }

    static void restart(Activity a) {
        Intent i = new Intent(a, HostActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        a.startActivity(i);
        a.finish();
    }

    /** No downloads in the Play build: report "nothing new" right away. */
    static void checkBundle(Context ctx, Runnable onReady, Runnable onNone) {
        if (onNone != null) new android.os.Handler(android.os.Looper.getMainLooper()).post(onNone);
    }
}
