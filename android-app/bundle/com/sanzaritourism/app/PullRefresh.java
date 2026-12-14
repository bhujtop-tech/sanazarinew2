package com.sanzaritourism.app;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;

/**
 * Pull-to-refresh without androidx: wraps a page's ScrollView. Pull down at the top, let go past the
 * line, and a green spinner shows while {@link Listener#onRefresh} works; it calls done.run() when finished.
 */
public class PullRefresh extends FrameLayout {
    public interface Listener { void onRefresh(Runnable done); }

    final ScrollView scroll;
    final FrameLayout badge;
    final ProgressBar spin;
    final Listener listener;
    final int slop, trigger, maxPull, size;
    float startY;
    boolean dragging, busy;

    public PullRefresh(Context c, ScrollView scroll, Listener l) {
        super(c);
        this.scroll = scroll;
        this.listener = l;
        slop = ViewConfiguration.get(c).getScaledTouchSlop();
        trigger = U.dp(c, 80);
        maxPull = U.dp(c, 130);
        size = U.dp(c, 42);
        addView(scroll, new LayoutParams(-1, -1));

        badge = new FrameLayout(c);
        badge.setBackground(U.round(Color.WHITE, size / 2f));
        badge.setElevation(U.dp(c, 4));
        spin = new ProgressBar(c);
        spin.setIndeterminateTintList(ColorStateList.valueOf(U.GREEN));
        int p = U.dp(c, 9);
        badge.setPadding(p, p, p, p);
        badge.addView(spin, new LayoutParams(-1, -1));
        LayoutParams bl = new LayoutParams(size, size, Gravity.CENTER_HORIZONTAL | Gravity.TOP);
        addView(badge, bl);
        badge.setTranslationY(-size * 1.5f);
        badge.setAlpha(0f);
    }

    @Override public boolean onInterceptTouchEvent(MotionEvent e) {
        if (busy) return false;
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                startY = e.getY();
                dragging = false;
                break;
            case MotionEvent.ACTION_MOVE:
                if (!dragging && scroll.getScrollY() == 0 && e.getY() - startY > slop) {
                    dragging = true;
                    startY = e.getY();
                    return true;
                }
                break;
        }
        return false;
    }

    @Override public boolean onTouchEvent(MotionEvent e) {
        if (!dragging) return super.onTouchEvent(e);
        float d = Math.max(0, Math.min(maxPull, (e.getY() - startY) * 0.55f));
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_MOVE:
                badge.setAlpha(Math.min(1f, d / trigger));
                badge.setTranslationY(-size + d);
                badge.setRotation(d * 2);
                scroll.setTranslationY(d * 0.4f);
                return true;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
                dragging = false;
                scroll.animate().translationY(0).setDuration(200).start();
                if (d >= trigger && e.getActionMasked() == MotionEvent.ACTION_UP) start();
                else hide();
                return true;
        }
        return true;
    }

    /** Show the spinner and run the refresh (also usable from a button). */
    public void start() {
        if (busy) return;
        busy = true;
        badge.animate().translationY(U.dp(getContext(), 16)).alpha(1f).rotation(0).setDuration(180).start();
        listener.onRefresh(new Runnable() {
            public void run() { post(new Runnable() { public void run() { busy = false; hide(); } }); }
        });
    }

    void hide() {
        badge.animate().translationY(-size * 1.5f).alpha(0f).setDuration(200).start();
    }

    /** The ScrollView inside a page view (the page itself or a PullRefresh around it). */
    public static ScrollView scrollOf(View page) {
        if (page instanceof ScrollView) return (ScrollView) page;
        if (page instanceof PullRefresh) return ((PullRefresh) page).scroll;
        return null;
    }
}
