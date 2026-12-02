package com.sanzaritourism.app;

import android.content.Context;
import android.graphics.Typeface;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

/** Hind Vadodara for Gujarati words, shipped inside the bundle. Falls back to the system font. */
public final class Fonts {
    static boolean done = false;
    /** Typeface for Gujarati text. */
    public static Typeface GU = Typeface.DEFAULT;
    private Fonts() {}

    public static synchronized void init(Context c) {
        if (done) return;
        done = true;
        new android.graphics.Paint(); // makes sure the graphics stack is ready before Typeface (needed by test runner)
        Typeface t = load(c, "HindVadodara-500.ttf");
        GU = t != null ? t : U.MEDIUM;
    }

    static Typeface load(Context c, String name) {
        try {
            File dir = new File(c.getFilesDir(), "fonts");
            dir.mkdirs();
            File f = new File(dir, name);
            InputStream in = Fonts.class.getClassLoader().getResourceAsStream("hindfont/" + name);
            if (in == null) return null;
            byte[] data = Img.readAll(in);
            if (!f.exists() || f.length() != data.length) {
                FileOutputStream out = new FileOutputStream(f);
                out.write(data);
                out.close();
            }
            return Typeface.createFromFile(f);
        } catch (Throwable t) {
            return null;
        }
    }
}
