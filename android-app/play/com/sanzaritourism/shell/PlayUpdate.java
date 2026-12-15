package com.sanzaritourism.shell;

import android.app.Activity;

import com.google.android.gms.tasks.OnFailureListener;
import com.google.android.gms.tasks.OnSuccessListener;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.UpdateAvailability;

/**
 * Google Play build only: asks Google Play itself whether a newer version of the app is out
 * (Play In-App Updates API), and starts Play's own update screen. No code or APK is downloaded by the app.
 * The screens call this by reflection, because the website (OTA) build does not have this class.
 */
public final class PlayUpdate {
    public static final int REQUEST = 7301;
    /** Result of the last check: -1 = not known (error / not installed from Play), 0 = up to date, else the newer versionCode on Play. */
    public static volatile int available = -1;
    /** Play's own updater was started earlier and has not finished: resume it. */
    public static volatile boolean inProgress = false;
    static AppUpdateInfo last;
    static AppUpdateManager manager;

    private PlayUpdate() {}

    static AppUpdateManager manager(Activity a) {
        if (manager == null) manager = AppUpdateManagerFactory.create(a.getApplicationContext());
        return manager;
    }

    /** Asks Google Play. done runs on the main thread once the answer (or an error) is in. */
    public static void check(final Activity a, final Runnable done) {
        try {
            manager(a).getAppUpdateInfo()
                    .addOnSuccessListener(new OnSuccessListener<AppUpdateInfo>() {
                        public void onSuccess(AppUpdateInfo info) {
                            last = info;
                            int u = info.updateAvailability();
                            inProgress = u == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS;
                            available = (u == UpdateAvailability.UPDATE_AVAILABLE || inProgress) ? info.availableVersionCode() : 0;
                            if (done != null) done.run();
                        }
                    })
                    .addOnFailureListener(new OnFailureListener() {
                        public void onFailure(Exception e) {
                            available = -1;
                            inProgress = false;
                            if (done != null) done.run();
                        }
                    });
        } catch (Throwable t) {
            available = -1;
            if (done != null) done.run();
        }
    }

    /** Opens Google Play's full screen updater inside the app. False if Play cannot do it (then open the Play Store page). */
    public static boolean start(Activity a) {
        try {
            if (last == null) return false;
            AppUpdateOptions o = AppUpdateOptions.defaultOptions(AppUpdateType.IMMEDIATE);
            if (!last.isUpdateTypeAllowed(o) && !inProgress) return false;
            return manager(a).startUpdateFlowForResult(last, a, o, REQUEST);
        } catch (Throwable t) {
            return false;
        }
    }
}
