package com.sanzaritourism.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    static final String HOME_URL = "https://sanzaritourism.com/app";
    static final int GREEN = 0xFF035E43;
    static final int FILE_REQ = 42;

    WebView web;
    ProgressBar progress;
    LinearLayout offline;
    View splash;
    boolean firstLoadDone = false;
    long lastBack = 0;
    ValueCallback<Uri[]> fileCallback;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);

        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setProgressTintList(android.content.res.ColorStateList.valueOf(GREEN));
        FrameLayout.LayoutParams plp = new FrameLayout.LayoutParams(-1, dp(4));
        plp.gravity = Gravity.TOP;
        root.addView(progress, plp);

        offline = buildOfflineView();
        offline.setVisibility(View.GONE);
        root.addView(offline, new FrameLayout.LayoutParams(-1, -1));

        splash = new View(this);
        splash.setBackgroundResource(R.drawable.splash);
        root.addView(splash, new FrameLayout.LayoutParams(-1, -1));

        setContentView(root);
        setupWebView();

        String start = HOME_URL;
        Uri data = getIntent() != null ? getIntent().getData() : null;
        if (data != null && isOwnSite(data)) start = data.toString();

        if (state != null) {
            web.restoreState(state);
            hideSplash();
        } else if (isOnline()) {
            web.loadUrl(start);
        } else {
            showOffline();
            hideSplash();
        }
        // never keep splash more than 4s
        new Handler().postDelayed(new Runnable() { public void run() { hideSplash(); } }, 4000);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Uri data = intent.getData();
        if (data != null && isOwnSite(data)) web.loadUrl(data.toString());
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    void setupWebView() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setSupportZoom(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " SanzariApp/1.0");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        web.setWebViewClient(new WebViewClient() {
            // API 24+ (called at runtime on newer phones)
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return handleUrl(req.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(Uri.parse(url));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progress.setVisibility(View.GONE);
                if (!firstLoadDone) {
                    firstLoadDone = true;
                    new Handler().postDelayed(new Runnable() { public void run() { hideSplash(); } }, 300);
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) { showOffline(); hideSplash(); }
            }

            @SuppressWarnings("deprecation")
            @Override
            public void onReceivedError(WebView view, int code, String desc, String failingUrl) {
                if (Build.VERSION.SDK_INT < 23) { showOffline(); hideSplash(); }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int p) {
                progress.setVisibility(p < 100 ? View.VISIBLE : View.GONE);
                progress.setProgress(p);
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    startActivityForResult(params.createIntent(), FILE_REQ);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        web.setDownloadListener(new DownloadListener() {
            public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                openExternal(Uri.parse(url));
            }
        });
    }

    boolean isOwnSite(Uri u) {
        String h = u.getHost();
        if (h == null) return false;
        h = h.toLowerCase();
        return h.equals("sanzaritourism.com") || h.endsWith(".sanzaritourism.com") || h.endsWith(".vercel.app");
    }

    /** true = we handled it outside the WebView */
    boolean handleUrl(Uri u) {
        String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
        String host = u.getHost() == null ? "" : u.getHost().toLowerCase();

        if (scheme.equals("intent")) {
            try {
                Intent i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
                i.addCategory(Intent.CATEGORY_BROWSABLE);
                i.setComponent(null);
                startActivity(i);
            } catch (Exception e) {
                try {
                    Intent i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
                    String fb = i.getStringExtra("browser_fallback_url");
                    if (fb != null) web.loadUrl(fb);
                } catch (Exception ignored) { }
            }
            return true;
        }
        if (!scheme.equals("http") && !scheme.equals("https")) {
            openExternal(u); // tel:, mailto:, whatsapp:, upi:, geo:, sms: ...
            return true;
        }
        if (isOwnSite(u)) return false;

        // Apps that should open in their own app
        if (host.equals("wa.me") || host.endsWith("whatsapp.com") || host.endsWith("instagram.com")
                || host.endsWith("facebook.com") || host.endsWith("youtube.com") || host.equals("youtu.be")
                || host.equals("maps.app.goo.gl") || host.equals("goo.gl") || host.startsWith("maps.google.")
                || (host.endsWith("google.com") && u.getPath() != null && u.getPath().startsWith("/maps"))
                || host.equals("play.google.com") || host.endsWith("irctc.co.in")) {
            openExternal(u);
            return true;
        }
        return false; // other sites (payments etc.) stay inside the app
    }

    void openExternal(Uri u) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, u);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Is link ke liye koi app nahi mila", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == FILE_REQ && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCallback = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    public void onBackPressed() {
        if (offline.getVisibility() == View.VISIBLE && web.canGoBack()) {
            offline.setVisibility(View.GONE);
            web.goBack();
            return;
        }
        if (web.canGoBack()) { web.goBack(); return; }
        long now = System.currentTimeMillis();
        if (now - lastBack < 2000) { super.onBackPressed(); return; }
        lastBack = now;
        Toast.makeText(this, "Bahar jaane ke liye dobara Back dabayein", Toast.LENGTH_SHORT).show();
    }

    void hideSplash() {
        if (splash == null || splash.getVisibility() != View.VISIBLE) return;
        splash.animate().alpha(0f).setDuration(250).withEndAction(new Runnable() {
            public void run() { splash.setVisibility(View.GONE); }
        }).start();
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.WHITE));
    }

    void showOffline() { offline.setVisibility(View.VISIBLE); }

    boolean isOnline() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        NetworkInfo n = cm == null ? null : cm.getActiveNetworkInfo();
        return n != null && n.isConnected();
    }

    LinearLayout buildOfflineView() {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setGravity(Gravity.CENTER);
        l.setBackgroundColor(Color.WHITE);
        l.setPadding(dp(32), dp(32), dp(32), dp(32));
        l.setClickable(true);

        TextView emoji = new TextView(this);
        emoji.setText("📶");
        emoji.setTextSize(48);
        emoji.setGravity(Gravity.CENTER);
        l.addView(emoji);

        TextView t = new TextView(this);
        t.setText("Internet connection nahi hai");
        t.setTextSize(20);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setTextColor(0xFF1F2937);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, dp(16), 0, dp(8));
        l.addView(t);

        TextView sub = new TextView(this);
        sub.setText("Mobile data ya WiFi on karke dobara try karein.");
        sub.setTextSize(15);
        sub.setTextColor(0xFF6B7280);
        sub.setGravity(Gravity.CENTER);
        l.addView(sub);

        Button retry = new Button(this);
        retry.setText("Dobara try karein");
        retry.setAllCaps(false);
        retry.setTextColor(Color.WHITE);
        retry.setTextSize(16);
        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
        bg.setColor(GREEN);
        bg.setCornerRadius(dp(28));
        retry.setBackground(bg);
        retry.setPadding(dp(28), 0, dp(28), 0);
        LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(52));
        blp.topMargin = dp(24);
        l.addView(retry, blp);
        retry.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (!isOnline()) {
                    Toast.makeText(MainActivity.this, "Abhi bhi internet nahi hai", Toast.LENGTH_SHORT).show();
                    return;
                }
                offline.setVisibility(View.GONE);
                String cur = web.getUrl();
                if (cur == null || cur.startsWith("about:") || cur.startsWith("data:")) web.loadUrl(HOME_URL);
                else web.reload();
            }
        });
        return l;
    }

    int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density + 0.5f); }
}
