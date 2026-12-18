package com.sanzaritourism.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Outline;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.view.View;
import android.view.ViewOutlineProvider;
import android.widget.ImageView;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Premium UI kit for the staff app, all drawn in code so it can change by OTA (no APK resources):
 * Inter fonts + Kashmir photos packed in the bundle, Lucide outline icons, rings, charts, photo cards.
 */
final class Px {
    private Px() {}

    // palette: warm off-white base, near-black ink, Sanzari orange as the only accent
    static final int BG = 0xFFFAFAF8, CARD = 0xFFFFFFFF, LINE = 0xFFEEECE8, LINE2 = 0xFFE4E1DA, TRACK = 0xFFEFEDE8;
    static final int INK = 0xFF16140F, INK2 = 0xFF6F6B63, INK3 = 0xFFA3A09A;
    static final int OR = 0xFFEF7B10, OR_L = 0xFFFF9A3D, OR_D = 0xFFD9620A, OR_SOFT = 0xFFFFF1E3, OR_TXT = 0xFFC25E00;
    static final int GREEN = 0xFF0B7A3E, GREEN_SOFT = 0xFFE8F5EC;
    static final int RED = 0xFFC4321E, RED_SOFT = 0xFFFDECEA;
    static final int BLUE = 0xFF2557A7, BLUE_SOFT = 0xFFE9F0FB;
    static final int GREY_SOFT = 0xFFF1EFEA;
    static final int DARK = 0xFF16140F, DARK2 = 0xFF211E18, DARK3 = 0xFF2F2B24;

    // ---------------- fonts ----------------
    static Typeface REG, MED, SEMI, BOLD, DISPLAY;

    static void init(Context c) {
        if (REG != null) return;
        REG = font(c, "Inter-Regular.otf", Typeface.create("sans-serif", Typeface.NORMAL));
        MED = font(c, "Inter-Medium.otf", Typeface.create("sans-serif-medium", Typeface.NORMAL));
        SEMI = font(c, "Inter-SemiBold.otf", Typeface.create("sans-serif-medium", Typeface.NORMAL));
        BOLD = font(c, "Inter-Bold.otf", Typeface.create("sans-serif", Typeface.BOLD));
        DISPLAY = font(c, "InterDisplay-Bold.otf", BOLD);
    }

    static Typeface font(Context c, String name, Typeface fallback) {
        try {
            File f = new File(c.getCacheDir(), "sf-" + name);
            if (!f.exists() || f.length() == 0) {
                InputStream in = Px.class.getClassLoader().getResourceAsStream("stafffont/" + name);
                if (in == null) return fallback;
                File tmp = new File(f.getPath() + ".tmp");
                FileOutputStream out = new FileOutputStream(tmp);
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                out.close();
                in.close();
                tmp.renameTo(f);
            }
            Typeface t = Typeface.createFromFile(f);
            return t != null ? t : fallback;
        } catch (Throwable e) {
            return fallback;
        }
    }

    // ---------------- photos ----------------
    static final Map<String, Bitmap> PHOTOS = new HashMap<String, Bitmap>();
    static final String[] PICS = {"sonamarg", "dal-lake", "pahalgam", "kashmir-winter"};

    static Bitmap photo(String name) {
        synchronized (PHOTOS) {
            if (PHOTOS.containsKey(name)) return PHOTOS.get(name);
            Bitmap b = null;
            try {
                InputStream in = Px.class.getClassLoader().getResourceAsStream("staffimg/" + name + ".jpg");
                if (in != null) { b = BitmapFactory.decodeStream(in); in.close(); }
            } catch (Throwable ignored) {}
            PHOTOS.put(name, b);
            return b;
        }
    }

    /** Photo, centre-cropped, rounded, with a dark gradient at the bottom so white text reads well. */
    static class PhotoView extends ImageView {
        final Paint shade = new Paint();
        float top = 0.05f, mid = 0.18f, bottom = 0.84f, flat = 0f;

        PhotoView(Context c, String name, float radiusPx) {
            super(c);
            setScaleType(ScaleType.CENTER_CROP);
            Bitmap b = photo(name);
            if (b != null) setImageBitmap(b); else setBackgroundColor(0xFF3A4A55);
            if (radiusPx > 0) clip(this, radiusPx);
        }

        PhotoView shade(float top, float mid, float bottom) { this.top = top; this.mid = mid; this.bottom = bottom; return this; }
        PhotoView flat(float a) { flat = a; return this; }

        @Override protected void onDraw(Canvas c) {
            super.onDraw(c);
            int h = getHeight();
            shade.setShader(new LinearGradient(0, 0, 0, h,
                    new int[]{a(top), a(mid), a(bottom)}, new float[]{0f, 0.45f, 1f}, Shader.TileMode.CLAMP));
            c.drawRect(0, 0, getWidth(), h, shade);
            if (flat > 0) c.drawColor(a(flat));
        }

        static int a(float v) { return Color.argb((int) (v * 255), 10, 8, 5); }
    }

    static void clip(View v, final float r) {
        v.setOutlineProvider(new ViewOutlineProvider() {
            @Override public void getOutline(View view, Outline o) { o.setRoundRect(0, 0, view.getWidth(), view.getHeight(), r); }
        });
        v.setClipToOutline(true);
    }

    // ---------------- icons (Lucide paths, parsed once) ----------------
    static final Map<String, Path> PATHS = new HashMap<String, Path>();

    static Path path(String name) {
        synchronized (PATHS) {
            Path p = PATHS.get(name);
            if (p == null) {
                String d = IcoData.P.get(name);
                p = d == null ? new Path() : Svg.parse(d);
                PATHS.put(name, p);
            }
            return p;
        }
    }

    static class Ico extends Drawable {
        final Path src;
        final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Path tmp = new Path();
        final Matrix mx = new Matrix();

        Ico(String name, int color, float strokeUnits) {
            src = path(name);
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeCap(Paint.Cap.ROUND);
            paint.setStrokeJoin(Paint.Join.ROUND);
            paint.setColor(color);
            paint.setStrokeWidth(strokeUnits);
        }

        @Override public void draw(Canvas c) {
            android.graphics.Rect b = getBounds();
            float s = Math.min(b.width(), b.height()) / 24f;
            mx.setScale(s, s);
            mx.postTranslate(b.left, b.top);
            src.transform(mx, tmp);
            float w = paint.getStrokeWidth();
            paint.setStrokeWidth(w * s);
            c.drawPath(tmp, paint);
            paint.setStrokeWidth(w);
        }
        @Override public void setAlpha(int a) { paint.setAlpha(a); }
        @Override public void setColorFilter(ColorFilter cf) { paint.setColorFilter(cf); }
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }

    static ImageView icon(Context c, String name, int color, int sizeDp) {
        ImageView v = new ImageView(c);
        v.setImageDrawable(new Ico(name, color, 1.9f));
        int px = U.dp(c, sizeDp);
        v.setLayoutParams(new android.widget.LinearLayout.LayoutParams(px, px));
        return v;
    }

    // ---------------- ring ----------------
    /** Micro animations are off inside the screenshot tests. */
    static final boolean ANIM = !"robolectric".equals(android.os.Build.FINGERPRINT);

    /** 0 to 1 grow-in for charts and rings when they first appear. */
    static abstract class Grow extends View {
        float t = ANIM ? 0 : 1;
        boolean done = !ANIM;
        Grow(Context c) { super(c); }
        @Override protected void onAttachedToWindow() {
            super.onAttachedToWindow();
            if (done) return;
            done = true;
            android.animation.ValueAnimator a = android.animation.ValueAnimator.ofFloat(0, 1);
            a.setDuration(900);
            a.setStartDelay(120);
            a.setInterpolator(new android.view.animation.DecelerateInterpolator(2f));
            a.addUpdateListener(new android.animation.ValueAnimator.AnimatorUpdateListener() {
                public void onAnimationUpdate(android.animation.ValueAnimator va) { t = (Float) va.getAnimatedValue(); invalidate(); }
            });
            a.start();
        }
    }

    static class Ring extends Grow {
        float frac; int color, track; float strokeDp;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        final RectF r = new RectF();

        Ring(Context c, float frac, int color, int track, float strokeDp) {
            super(c);
            this.frac = Math.max(0, Math.min(1, frac));
            this.color = color; this.track = track; this.strokeDp = strokeDp;
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
        }

        @Override protected void onDraw(Canvas c) {
            float s = U.dp(getContext(), strokeDp);
            r.set(s / 2, s / 2, getWidth() - s / 2, getHeight() - s / 2);
            p.setStrokeWidth(s);
            p.setColor(track);
            c.drawArc(r, 0, 360, false, p);
            if (frac > 0.001f) {
                p.setColor(color);
                c.drawArc(r, -90, Math.max(2, 360 * frac * t), false, p);
            }
        }
    }

    // ---------------- donut ----------------
    static class Donut extends Grow {
        final double[] vals; final int[] cols;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        final RectF r = new RectF();

        Donut(Context c, double[] vals, int[] cols) {
            super(c);
            this.vals = vals; this.cols = cols;
            p.setStyle(Paint.Style.STROKE);
        }

        @Override protected void onDraw(Canvas c) {
            float s = U.dp(getContext(), 14);
            r.set(s / 2, s / 2, getWidth() - s / 2, getHeight() - s / 2);
            p.setStrokeWidth(s);
            double tot = 0;
            for (double v : vals) tot += Math.max(0, v);
            if (tot <= 0) { p.setColor(TRACK); c.drawArc(r, 0, 360, false, p); return; }
            float start = -90;
            for (int i = 0; i < vals.length; i++) {
                float sw = (float) (360 * Math.max(0, vals[i]) / tot) * t;
                if (sw <= 0) continue;
                p.setColor(cols[i]);
                c.drawArc(r, start + 1.2f, Math.max(0.5f, sw - 2.4f), false, p);
                start += sw;
            }
        }
    }

    // ---------------- area chart ----------------
    static class Area extends Grow {
        final double[] v; final int color;
        final Paint line = new Paint(Paint.ANTI_ALIAS_FLAG), fill = new Paint(Paint.ANTI_ALIAS_FLAG), dot = new Paint(Paint.ANTI_ALIAS_FLAG);

        Area(Context c, double[] v, int color) {
            super(c);
            this.v = v; this.color = color;
            line.setStyle(Paint.Style.STROKE);
            line.setStrokeJoin(Paint.Join.ROUND);
            line.setStrokeCap(Paint.Cap.ROUND);
            line.setColor(color);
        }

        @Override protected void onDraw(Canvas c) {
            int w = getWidth(), h = getHeight();
            float pad = U.dp(getContext(), 7);
            line.setStrokeWidth(U.dp(getContext(), 2.5f));
            double mx = 1;
            for (double x : v) mx = Math.max(mx, x);
            float step = (w - 2 * pad) / Math.max(1, v.length - 1);
            Path p = new Path(), f = new Path();
            float lx = 0, ly = 0;
            for (int i = 0; i < v.length; i++) {
                float x = pad + i * step, y = (float) (h - pad - (v[i] / mx) * (h - 2.4 * pad));
                if (i == 0) { p.moveTo(x, y); f.moveTo(x, h); f.lineTo(x, y); }
                else {
                    float cx = (lx + x) / 2;
                    p.cubicTo(cx, ly, cx, y, x, y);
                    f.cubicTo(cx, ly, cx, y, x, y);
                }
                lx = x; ly = y;
            }
            f.lineTo(lx, h);
            f.close();
            fill.setShader(new LinearGradient(0, 0, 0, h, Color.argb(72, Color.red(color), Color.green(color), Color.blue(color)),
                    Color.argb(0, Color.red(color), Color.green(color), Color.blue(color)), Shader.TileMode.CLAMP));
            c.save();
            c.clipRect(0, 0, w * t + 1, h);
            c.drawPath(f, fill);
            c.drawPath(p, line);
            c.restore();
            if (t < 0.98f) return;
            dot.setStyle(Paint.Style.FILL);
            dot.setColor(Color.WHITE);
            c.drawCircle(lx, ly, U.dp(getContext(), 5), dot);
            dot.setStyle(Paint.Style.STROKE);
            dot.setStrokeWidth(U.dp(getContext(), 2.5f));
            dot.setColor(color);
            c.drawCircle(lx, ly, U.dp(getContext(), 5), dot);
        }
    }

    // ---------------- drawables ----------------
    static GradientDrawable round(int color, float r) { GradientDrawable g = new GradientDrawable(); g.setColor(color); g.setCornerRadius(r); return g; }

    static GradientDrawable stroke(int color, float r, int w, int sc) { GradientDrawable g = round(color, r); g.setStroke(w, sc); return g; }

    static GradientDrawable orange(float r) {
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{OR_L, OR, OR_D});
        g.setCornerRadius(r);
        return g;
    }

    static GradientDrawable grad(int a, int b, float r) {
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{a, b});
        g.setCornerRadius(r);
        return g;
    }

    /** Soft card shadow (warm, not grey). */
    static void lift(View v, float dp) {
        v.setElevation(U.dp(v.getContext(), dp));
    }
}
