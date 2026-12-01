package com.sanzaritourism.shell;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.view.Gravity;
import android.widget.TextView;

/** The only Activity in the installed app. It loads screens from the current bundle. */
public class HostActivity extends Activity {
    public static final String EXTRA_SCREEN = "screen";
    static final String ENTRY = "com.sanzaritourism.app.MainScreen";

    Screen screen;
    final Handler handler = new Handler();

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        boolean entry = getIntent().getStringExtra(EXTRA_SCREEN) == null;
        if (!start(state) && Boot.fallBack(this)) {
            // the downloaded bundle failed; the built-in one is loaded now
            start(state);
        }
        if (entry) Boot.checkBundle(this, null, null);
    }

    boolean start(Bundle state) {
        String name = getIntent().getStringExtra(EXTRA_SCREEN);
        if (name == null) name = ENTRY;
        try {
            ClassLoader cl = Boot.loader(this);
            screen = (Screen) cl.loadClass(name).newInstance();
            screen.attach(this);
            screen.onCreate(state);
            return true;
        } catch (Throwable t) {
            screen = null;
            TextView tv = new TextView(this);
            tv.setText("Kuch gadbad hui. App band karke dobara kholo.\n\n" + t);
            tv.setGravity(Gravity.CENTER);
            tv.setTextColor(Color.DKGRAY);
            tv.setPadding(48, 48, 48, 48);
            setContentView(tv);
            return false;
        }
    }

    @Override protected void onResume() {
        super.onResume();
        if (screen != null) screen.onResume();
        handler.postDelayed(new Runnable() { public void run() { Boot.healthy(HostActivity.this); } }, 4000);
    }
    @Override protected void onPause() { super.onPause(); if (screen != null) screen.onPause(); }
    @Override protected void onDestroy() { super.onDestroy(); if (screen != null) screen.onDestroy(); }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); if (screen != null) screen.onSaveInstanceState(out); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); if (screen != null) screen.onNewIntent(i); }
    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (screen != null) screen.onActivityResult(req, res, data);
    }
    @Override public void onBackPressed() { if (screen != null) screen.onBackPressed(); else super.onBackPressed(); }
    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); }

    void superBack() { super.onBackPressed(); }
}
