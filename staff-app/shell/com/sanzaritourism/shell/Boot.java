package com.sanzaritourism.shell;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;

import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;

import dalvik.system.DexClassLoader;

/**
 * Over-the-air code updates.
 * The built-in bundle ships in assets/bundle/. Newer bundles come from SITE/app-bundle/latest.json,
 * are checked against Sanzari's signing key, and start on the next launch.
 * A bundle that crashes before the app settles is marked bad and the built-in one is used.
 */
public final class Boot {
    /** Raise only when the shell (manifest, resources, Screen API) changes. Bundles declare minShell. */
    public static final int SHELL_VERSION = 2;
    static final String LATEST_URL = "https://sanzaritourism.com/staff-bundle/latest.json";
    static final String PUBLIC_KEY = "MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAxVk43/d3IQr9m0Y1yu0vRxB+9MpffpYFvG+/O8eF4/P+IhxCGH2ira0o1vrPWHI9o8PgyAby0omeTk0+9E24PBNJ3ITRw29gxfoCc5dcF3/APrG/i1H0KgeEuBvWvttnjbO6Rs3rsbcxKH3Alu5PynbEKGNf7OzjqyicqT8dp3lhYr5C98vfXL2P7l1KjQx6QwBbXGECceiSwqVf3aljQjQ8at2PH4Fw/Ym4Rw46Z58k7MaYpc8FwH+lPytJJUs+HUCOBMhCpmZKgllmG6w+2KcfMIodpVh6NSIQFZt/VkiP4Oi6S1wedHSxeTQbxOa7kgCTKv+kUxwv3VCUSHrE2fp1Z05gvUz6j8zXiyQmu1a07ebGRsa9NswbWoBZ6XU1t5LT0CeXZUHlQcfB36xd9TqFa/ioIWlSVSA7jbDo9+XhME51C/h6khqLGa6KliquARWckSVAPlXdWv4TbPCVd5wUPb0qv+3fPIQO/zMbp5u1pNwnYKVn8nKOZnZ+MNZHAgMBAAE=";

    static ClassLoader loader;
    static int activeVersion;
    static boolean usingDownloaded;
    static boolean checking;
    static final Handler MAIN = new Handler(Looper.getMainLooper());

    private Boot() {}

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("sanzari_staff_boot", Context.MODE_PRIVATE); }

    static boolean isTest() { return "robolectric".equals(Build.FINGERPRINT); }

    static synchronized ClassLoader loader(Context c) throws Exception {
        if (loader != null) return loader;
        if (isTest()) { loader = Boot.class.getClassLoader(); activeVersion = builtinVersion(c); return loader; }
        SharedPreferences p = prefs(c);
        File dir = c.getDir("bundle", Context.MODE_PRIVATE);
        int builtin = builtinVersion(c);

        // promote a downloaded bundle
        int pending = p.getInt("pending", 0);
        if (pending > 0) {
            if (new File(dir, "b" + pending + ".jar").exists()) p.edit().putInt("current", pending).apply();
            p.edit().remove("pending").apply();
        }
        int current = p.getInt("current", 0);
        // two launches in a row with this bundle never became healthy -> treat it as broken
        if (current > 0 && p.getInt("trying", 0) == current && p.getInt("tries", 0) >= 2) {
            p.edit().putInt("bad", current).remove("current").remove("trying").remove("tries").apply();
            current = 0;
        }
        File jar = null;
        if (current > builtin && current != p.getInt("bad", 0)) {
            jar = new File(dir, "b" + current + ".jar");
            if (!jar.exists()) jar = null;
        }
        if (jar != null) {
            int tries = p.getInt("trying", 0) == current ? p.getInt("tries", 0) + 1 : 1;
            p.edit().putInt("trying", current).putInt("tries", tries).apply();
            usingDownloaded = true;
            activeVersion = current;
        } else {
            int apkVersion = 0;
            try { apkVersion = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode; } catch (Exception ignored) {}
            jar = new File(dir, "builtin-" + apkVersion + "-" + builtin + ".jar");
            if (!jar.exists()) {
                copy(c.getAssets().open("bundle/bundle.jar"), jar);
            }
            usingDownloaded = false;
            activeVersion = builtin;
        }
        jar.setReadOnly(); // required for dynamic code on Android 14+
        File opt = new File(c.getCodeCacheDir(), "b" + activeVersion);
        opt.mkdirs();
        loader = new DexClassLoader(jar.getPath(), opt.getPath(), null, Boot.class.getClassLoader());
        return loader;
    }

    static ClassLoader quiet;

    /**
     * Class loader for background work (NotifyJob): uses the newest healthy bundle but never touches the
     * crash counters, so a job run is not mistaken for a failed app start.
     */
    static synchronized ClassLoader quietLoader(Context c) throws Exception {
        if (loader != null) return loader;
        if (quiet != null) return quiet;
        SharedPreferences p = prefs(c);
        File dir = c.getDir("bundle", Context.MODE_PRIVATE);
        int builtin = builtinVersion(c);
        int current = p.getInt("current", 0);
        File jar = null;
        int v = builtin;
        if (current > builtin && current != p.getInt("bad", 0) && !(p.getInt("trying", 0) == current && p.getInt("tries", 0) >= 1)) {
            jar = new File(dir, "b" + current + ".jar");
            if (!jar.exists()) jar = null; else v = current;
        }
        if (jar == null) {
            int apkVersion = 0;
            try { apkVersion = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode; } catch (Exception ignored) {}
            jar = new File(dir, "builtin-" + apkVersion + "-" + builtin + ".jar");
            if (!jar.exists()) copy(c.getAssets().open("bundle/bundle.jar"), jar);
            v = builtin;
        }
        jar.setReadOnly();
        File opt = new File(c.getCodeCacheDir(), "q" + v);
        opt.mkdirs();
        quiet = new DexClassLoader(jar.getPath(), opt.getPath(), null, Boot.class.getClassLoader());
        return quiet;
    }

    static int builtinVersion(Context c) {
        try {
            InputStream in = c.getAssets().open("bundle/version.txt");
            byte[] b = new byte[32];
            int n = in.read(b);
            in.close();
            return Integer.parseInt(new String(b, 0, n, "UTF-8").trim());
        } catch (Exception e) {
            return 1;
        }
    }

    /** Called once the app has run a few seconds without crashing. */
    static void healthy(Context c) {
        if (usingDownloaded) prefs(c).edit().remove("trying").remove("tries").apply();
    }

    /** The downloaded bundle failed to start: switch to the built-in one. */
    static synchronized boolean fallBack(Context c) {
        if (!usingDownloaded) return false;
        prefs(c).edit().putInt("bad", activeVersion).remove("current").remove("trying").apply();
        loader = null;
        try { loader(c); return true; } catch (Exception e) { return false; }
    }

    static void restart(Activity a) {
        synchronized (Boot.class) { loader = null; }
        Intent i = new Intent(a, HostActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        a.startActivity(i);
        a.finish();
    }

    /** Look for a newer bundle on the website and download it in the background. */
    static void checkBundle(final Context ctx, final Runnable onReady, final Runnable onNone) {
        if (isTest() || checking) return;
        checking = true;
        final Context c = ctx.getApplicationContext();
        new Thread(new Runnable() {
            public void run() {
                boolean ready = false;
                try {
                    JSONObject o = new JSONObject(new String(read(open(LATEST_URL + "?t=" + System.currentTimeMillis())), "UTF-8"));
                    int v = o.getInt("version");
                    SharedPreferences p = prefs(c);
                    int have = Math.max(activeVersion, Math.max(p.getInt("pending", 0), builtinVersion(c)));
                    if (v > have && v != p.getInt("bad", 0) && o.optInt("minShell", 1) <= SHELL_VERSION) {
                        String url = o.getString("url");
                        if (url.startsWith("/")) url = "https://sanzaritourism.com" + url;
                        byte[] jar = read(open(url));
                        if (!hex(MessageDigest.getInstance("SHA-256").digest(jar)).equalsIgnoreCase(o.getString("sha256")))
                            throw new Exception("hash mismatch");
                        if (!verify(jar, o.getString("sig"))) throw new Exception("bad signature");
                        File dir = c.getDir("bundle", Context.MODE_PRIVATE);
                        File f = new File(dir, "b" + v + ".jar");
                        if (f.exists()) { f.setWritable(true); f.delete(); }
                        FileOutputStream out = new FileOutputStream(f);
                        out.write(jar);
                        out.close();
                        p.edit().putInt("pending", v).apply();
                        ready = true;
                    } else if (p.getInt("pending", 0) > activeVersion) {
                        ready = true; // downloaded earlier, not started yet
                    }
                } catch (Throwable ignored) {
                } finally {
                    checking = false;
                }
                final Runnable r = ready ? onReady : onNone;
                if (r != null) MAIN.post(r);
            }
        }).start();
    }

    static boolean verify(byte[] data, String sigB64) throws Exception {
        PublicKey key = KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.decode(PUBLIC_KEY, Base64.DEFAULT)));
        Signature s = Signature.getInstance("SHA256withRSA");
        s.initVerify(key);
        s.update(data);
        return s.verify(Base64.decode(sigB64, Base64.DEFAULT));
    }

    static InputStream open(String url) throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
        con.setConnectTimeout(12000);
        con.setReadTimeout(30000);
        con.setUseCaches(false);
        if (con.getResponseCode() >= 400) throw new Exception("HTTP " + con.getResponseCode());
        return con.getInputStream();
    }

    static byte[] read(InputStream in) throws Exception {
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        byte[] b = new byte[32768];
        int n;
        while ((n = in.read(b)) > 0) out.write(b, 0, n);
        in.close();
        return out.toByteArray();
    }

    static void copy(InputStream in, File to) throws Exception {
        File tmp = new File(to.getPath() + ".tmp");
        FileOutputStream out = new FileOutputStream(tmp);
        byte[] b = new byte[32768];
        int n;
        while ((n = in.read(b)) > 0) out.write(b, 0, n);
        out.close();
        in.close();
        tmp.renameTo(to);
    }

    static String hex(byte[] d) {
        StringBuilder sb = new StringBuilder();
        for (byte x : d) sb.append(String.format("%02x", x));
        return sb.toString();
    }
}
