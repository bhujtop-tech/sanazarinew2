package com.sanzaritourism.app;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.view.View;
import android.view.animation.LinearInterpolator;

import java.util.Calendar;

/**
 * Hand-drawn Kutch scene for the bus screen header: sky that follows the time of day,
 * bhunga huts, the white Rann, and an ST bus rolling down the road.
 */
public class BusArt extends View {
    float t = 0f;           // animation phase 0..1
    ValueAnimator anim;
    final int hour;
    final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    final RectF r = new RectF();
    final Path path = new Path();

    public BusArt(Context c) {
        super(c);
        hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
    }

    /** 0 morning, 1 day, 2 evening, 3 night */
    public int phase() {
        if (hour >= 5 && hour < 9) return 0;
        if (hour >= 9 && hour < 17) return 1;
        if (hour >= 17 && hour < 20) return 2;
        return 3;
    }

    /** Whether text on top of the sky should be dark. */
    public boolean lightSky() { return phase() == 0 || phase() == 1; }

    @Override protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        anim = ValueAnimator.ofFloat(0f, 1f);
        anim.setDuration(2400);
        anim.setRepeatCount(ValueAnimator.INFINITE);
        anim.setInterpolator(new LinearInterpolator());
        anim.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() {
            public void onAnimationUpdate(ValueAnimator a) { t = (Float) a.getAnimatedValue(); invalidate(); }
        });
        anim.start();
    }

    @Override protected void onDetachedFromWindow() {
        if (anim != null) anim.cancel();
        super.onDetachedFromWindow();
    }

    float dp(float v) { return v * getResources().getDisplayMetrics().density; }

    @Override protected void onDraw(Canvas c) {
        float w = getWidth(), h = getHeight();
        int ph = phase();
        int[][] skies = {
                {0xFFFFD6A5, 0xFFFFF1D6},   // morning
                {0xFF8ED1F5, 0xFFE3F6FF},   // day
                {0xFF5B3A7A, 0xFFF59E66},   // evening
                {0xFF0B1B3A, 0xFF1F3A5F},   // night
        };
        p.setShader(new LinearGradient(0, 0, 0, h * 0.72f, skies[ph][0], skies[ph][1], Shader.TileMode.CLAMP));
        c.drawRect(0, 0, w, h, p);
        p.setShader(null);

        // sun or moon
        float sx = w * (ph == 0 ? 0.80f : ph == 2 ? 0.82f : 0.86f), sy = h * (ph == 1 ? 0.22f : 0.46f);
        if (ph == 3) {
            p.setColor(0x33FFFFFF);
            c.drawCircle(sx, sy - h * 0.2f, dp(30), p);
            p.setColor(0xFFF8F4E3);
            c.drawCircle(sx, sy - h * 0.2f, dp(20), p);
            p.setColor(skies[3][0]);
            c.drawCircle(sx + dp(9), sy - h * 0.2f - dp(6), dp(17), p);
            p.setColor(Color.WHITE);
            float[][] stars = {{0.08f, 0.62f}, {0.22f, 0.55f}, {0.47f, 0.18f}, {0.58f, 0.40f}, {0.68f, 0.12f}, {0.36f, 0.48f}, {0.93f, 0.55f}, {0.74f, 0.52f}};
            for (int i = 0; i < stars.length; i++) {
                float tw = 0.5f + 0.5f * (float) Math.sin((t + i * 0.17f) * Math.PI * 2);
                p.setAlpha((int) (120 + 135 * tw));
                c.drawCircle(w * stars[i][0], h * stars[i][1], dp(1.2f + tw), p);
            }
            p.setAlpha(255);
        } else {
            int sun = ph == 2 ? 0xFFFFC46B : ph == 0 ? 0xFFFFB347 : 0xFFFFD84D;
            p.setColor((sun & 0x00FFFFFF) | 0x40000000);
            c.drawCircle(sx, sy, dp(38), p);
            p.setColor(sun);
            c.drawCircle(sx, sy, dp(24), p);
        }

        float ground = h * 0.70f;
        // far dunes
        int dune = ph == 3 ? 0xFF22324F : ph == 2 ? 0xFFB9798A : 0xFFE9CFA0;
        p.setColor(dune);
        path.reset();
        path.moveTo(0, ground);
        path.cubicTo(w * 0.2f, ground - dp(26), w * 0.35f, ground - dp(6), w * 0.55f, ground - dp(18));
        path.cubicTo(w * 0.72f, ground - dp(30), w * 0.88f, ground - dp(8), w, ground - dp(16));
        path.lineTo(w, ground + 2);
        path.lineTo(0, ground + 2);
        path.close();
        c.drawPath(path, p);

        // bhunga huts (round mud huts of Kutch)
        int hut = ph == 3 ? 0xFF33415C : 0xFFE8D2B0, roof = ph == 3 ? 0xFF1E293B : 0xFFA0522D, trim = ph == 3 ? 0xFF475569 : 0xFFFFFFFF;
        bhunga(c, w * 0.10f, ground, dp(22), hut, roof, trim);
        bhunga(c, w * 0.20f, ground + dp(2), dp(16), hut, roof, trim);
        bhunga(c, w * 0.93f, ground, dp(18), hut, roof, trim);

        // white Rann
        p.setColor(ph == 3 ? 0xFF3B4A66 : 0xFFF8FAFC);
        c.drawRect(0, ground, w, h, p);
        // road
        float roadTop = ground + (h - ground) * 0.28f, roadBot = h - dp(6);
        p.setColor(ph == 3 ? 0xFF1F2937 : 0xFF4B5563);
        c.drawRect(0, roadTop, w, roadBot, p);
        p.setColor(ph == 3 ? 0xFFFDE68A : 0xFFFFFFFF);
        float dash = dp(26), gap = dp(18), off = (t * (dash + gap));
        float mid = (roadTop + roadBot) / 2;
        for (float x = -off; x < w; x += dash + gap) {
            r.set(x, mid - dp(1.5f), x + dash, mid + dp(1.5f));
            c.drawRoundRect(r, dp(2), dp(2), p);
        }

        // the bus
        float bw = Math.min(w * 0.42f, dp(170)), bh = bw * 0.42f;
        float bounce = (float) Math.sin(t * Math.PI * 8) * dp(1.2f);
        float bx = w * 0.40f, by = roadTop - bh * 0.62f + bounce;
        drawBus(c, bx, by, bw, bh, ph == 3);
    }

    void bhunga(Canvas c, float cx, float base, float rad, int wall, int roof, int trim) {
        p.setColor(wall);
        r.set(cx - rad, base - rad * 1.2f, cx + rad, base);
        c.drawRoundRect(r, rad * 0.3f, rad * 0.3f, p);
        p.setColor(trim);
        r.set(cx - rad, base - rad * 0.75f, cx + rad, base - rad * 0.62f);
        c.drawRect(r, p);
        p.setColor(roof);
        path.reset();
        path.moveTo(cx - rad * 1.25f, base - rad * 1.1f);
        path.lineTo(cx, base - rad * 2.35f);
        path.lineTo(cx + rad * 1.25f, base - rad * 1.1f);
        path.close();
        c.drawPath(path, p);
        p.setColor(0xFF6B4423);
        r.set(cx - rad * 0.22f, base - rad * 0.55f, cx + rad * 0.22f, base);
        c.drawRoundRect(r, rad * 0.2f, rad * 0.2f, p);
    }

    void drawBus(Canvas c, float x, float y, float w, float h, boolean night) {
        float rad = h * 0.22f;
        // shadow
        p.setColor(0x33000000);
        r.set(x + w * 0.05f, y + h * 1.02f, x + w * 0.98f, y + h * 1.12f);
        c.drawOval(r, p);
        // body
        p.setColor(0xFFFDFBF5);
        r.set(x, y, x + w, y + h);
        c.drawRoundRect(r, rad, rad, p);
        // lower green part
        c.save();
        c.clipRect(x, y + h * 0.58f, x + w, y + h);
        p.setColor(U.GREEN);
        c.drawRoundRect(r, rad, rad, p);
        c.restore();
        // gold stripe
        p.setColor(U.GOLD);
        c.drawRect(x, y + h * 0.54f, x + w, y + h * 0.60f, p);
        // windows
        p.setColor(night ? 0xFFFDE68A : 0xFF9FD8F2);
        float wy1 = y + h * 0.14f, wy2 = y + h * 0.46f;
        int n = 5;
        float gx = w * 0.035f, ww = (w * 0.72f - gx * (n + 1)) / n;
        for (int i = 0; i < n; i++) {
            float wx = x + gx + i * (ww + gx);
            r.set(wx, wy1, wx + ww, wy2);
            c.drawRoundRect(r, dp(3), dp(3), p);
        }
        // door
        p.setColor(night ? 0xFFFCD34D : 0xFF7CC4E4);
        r.set(x + w * 0.76f, wy1, x + w * 0.85f, y + h * 0.86f);
        c.drawRoundRect(r, dp(3), dp(3), p);
        // windshield
        p.setColor(night ? 0xFFFDE68A : 0xFFB9E6F7);
        path.reset();
        path.moveTo(x + w * 0.88f, wy1);
        path.lineTo(x + w * 0.965f, wy1);
        path.quadTo(x + w, wy1 + h * 0.05f, x + w * 0.995f, wy2);
        path.lineTo(x + w * 0.88f, wy2);
        path.close();
        c.drawPath(path, p);
        // headlight + beam at night
        p.setColor(0xFFFFE08A);
        c.drawCircle(x + w * 0.985f, y + h * 0.75f, h * 0.06f, p);
        if (night) {
            p.setColor(0x33FFE08A);
            path.reset();
            path.moveTo(x + w, y + h * 0.72f);
            path.lineTo(x + w * 1.6f, y + h * 0.55f);
            path.lineTo(x + w * 1.6f, y + h * 1.1f);
            path.close();
            c.drawPath(path, p);
        }
        // "ST" badge
        p.setColor(Color.WHITE);
        p.setTextSize(h * 0.2f);
        p.setTypeface(U.BOLD);
        p.setFakeBoldText(false);
        c.drawText("ST · KUTCH", x + w * 0.06f, y + h * 0.83f, p);
        // wheels
        wheel(c, x + w * 0.22f, y + h, h * 0.2f);
        wheel(c, x + w * 0.78f, y + h, h * 0.2f);
    }

    void wheel(Canvas c, float cx, float cy, float rad) {
        p.setColor(0xFF111827);
        c.drawCircle(cx, cy, rad, p);
        p.setColor(0xFF9CA3AF);
        c.drawCircle(cx, cy, rad * 0.5f, p);
        p.setColor(0xFF111827);
        p.setStrokeWidth(rad * 0.16f);
        double a = t * Math.PI * 2 * 3;
        for (int i = 0; i < 3; i++) {
            double ang = a + i * Math.PI * 2 / 3;
            c.drawLine(cx, cy, cx + (float) Math.cos(ang) * rad * 0.48f, cy + (float) Math.sin(ang) * rad * 0.48f, p);
        }
    }
}
