package com.sanzaritourism.shell;

import android.app.Activity;
import android.content.ContextWrapper;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.Window;

/**
 * A screen of the app. Screens live in the over-the-air bundle; the installed shell only hosts them.
 * Looks and behaves like an Activity for the code inside it.
 */
public abstract class Screen extends ContextWrapper {
    protected HostActivity host;

    public Screen() { super(null); }

    final void attach(HostActivity h) {
        host = h;
        attachBaseContext(h);
    }

    // lifecycle, override as needed
    public void onCreate(Bundle state) {}
    public void onResume() {}
    public void onPause() {}
    public void onDestroy() {}
    public void onSaveInstanceState(Bundle out) {}
    public void onNewIntent(Intent intent) {}
    public void onActivityResult(int request, int result, Intent data) {}
    public void onBackPressed() { host.superBack(); }

    // activity-like helpers
    public Activity getActivity() { return host; }
    public void setContentView(View v) { host.setContentView(v); }
    public Window getWindow() { return host.getWindow(); }
    public Intent getIntent() { return host.getIntent(); }
    public void finish() { host.finish(); }
    public boolean isFinishing() { return host.isFinishing(); }
    public View getCurrentFocus() { return host.getCurrentFocus(); }
    public void runOnUiThread(Runnable r) { host.runOnUiThread(r); }
    @Override public void startActivity(Intent i) { host.startActivity(i); }
    public void startActivityForResult(Intent i, int request) { host.startActivityForResult(i, request); }

    /** Intent that opens another screen of the bundle. */
    public Intent screenIntent(Class<?> screen) {
        Intent i = new Intent(host, HostActivity.class);
        i.putExtra(HostActivity.EXTRA_SCREEN, screen.getName());
        return i;
    }

    /** Version of the bundle that is running now. */
    public int bundleVersion() { return Boot.activeVersion; }

    /** Check the website for a newer bundle. onReady runs on the main thread when one is downloaded. */
    public void checkBundle(Runnable onReady, Runnable onNone) { Boot.checkBundle(host, onReady, onNone); }

    /** Restart into the newest downloaded bundle. */
    public void restartApp() { Boot.restart(host); }
}
