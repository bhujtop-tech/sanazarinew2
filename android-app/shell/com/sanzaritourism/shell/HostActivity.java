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
        if (entry) NotifyJob.schedule(this);
        edgeToEdge();
        backCallback();
    }

    /** Apps that target Android 15+ are drawn behind the status and navigation bars: pad the content so nothing hides under them. */
    void edgeToEdge() {
        if (android.os.Build.VERSION.SDK_INT < 35 || getApplicationInfo().targetSdkVersion < 35) return;
        final android.view.View content = findViewById(android.R.id.content);
        getWindow().getDecorView().setBackgroundColor(0xFFF6F7F5);
        content.setOnApplyWindowInsetsListener(new android.view.View.OnApplyWindowInsetsListener() {
            @SuppressWarnings("deprecation")
            public android.view.WindowInsets onApplyWindowInsets(android.view.View v, android.view.WindowInsets in) {
                v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
                return in.consumeSystemWindowInsets();
            }
        });
        content.requestApplyInsets();
    }

    /** Android 16 no longer calls onBackPressed for apps that target it: route the back gesture to the screen ourselves. */
    void backCallback() {
        if (android.os.Build.VERSION.SDK_INT < 33) return;
        try {
            Object dispatcher = Activity.class.getMethod("getOnBackInvokedDispatcher").invoke(this);
            final Class<?> cb = Class.forName("android.window.OnBackInvokedCallback");
            Object proxy = java.lang.reflect.Proxy.newProxyInstance(cb.getClassLoader(), new Class<?>[]{cb}, new java.lang.reflect.InvocationHandler() {
                public Object invoke(Object p, java.lang.reflect.Method m, Object[] a) {
                    if ("onBackInvoked".equals(m.getName())) onBackPressed();
                    else if ("hashCode".equals(m.getName())) return System.identityHashCode(p);
                    else if ("equals".equals(m.getName())) return p == a[0];
                    else if ("toString".equals(m.getName())) return "SanzariBack";
                    return null;
                }
            });
            dispatcher.getClass().getMethod("registerOnBackInvokedCallback", int.class, cb).invoke(dispatcher, 0, proxy);
        } catch (Throwable ignored) {}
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

    void superBack() {
        if (android.os.Build.VERSION.SDK_INT >= 33) { if (isTaskRoot()) moveTaskToBack(true); else finish(); }
        else super.onBackPressed();
    }
}
