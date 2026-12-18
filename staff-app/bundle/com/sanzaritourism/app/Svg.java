package com.sanzaritourism.app;

import android.graphics.Path;

/** Minimal SVG path-data parser (M L H V C S Q T A Z, absolute + relative) for the Lucide icons. */
final class Svg {
    private Svg() {}

    static Path parse(String d) {
        Path p = new Path();
        int i = 0, n = d.length();
        char cmd = 'M';
        float x = 0, y = 0, sx = 0, sy = 0, lcx = 0, lcy = 0;
        char prev = ' ';
        float[] a = new float[7];
        while (i < n) {
            char ch = d.charAt(i);
            if (Character.isLetter(ch)) { cmd = ch; i++; }
            else if (ch == ' ' || ch == ',' || ch == '\n') { i++; continue; }
            int need = args(cmd);
            if (need == 0) { // Z
                p.close(); x = sx; y = sy; prev = cmd;
                continue;
            }
            for (int k = 0; k < need; k++) {
                int[] pos = {i};
                a[k] = (cmd == 'a' || cmd == 'A') && (k == 3 || k == 4) ? flag(d, pos) : num(d, pos);
                i = pos[0];
            }
            boolean rel = Character.isLowerCase(cmd);
            float ox = rel ? x : 0, oy = rel ? y : 0;
            switch (Character.toUpperCase(cmd)) {
                case 'M':
                    x = a[0] + ox; y = a[1] + oy; sx = x; sy = y; p.moveTo(x, y);
                    cmd = rel ? 'l' : 'L'; // following pairs are line-tos
                    break;
                case 'L': x = a[0] + ox; y = a[1] + oy; p.lineTo(x, y); break;
                case 'H': x = a[0] + ox; p.lineTo(x, y); break;
                case 'V': y = a[0] + oy; p.lineTo(x, y); break;
                case 'C':
                    p.cubicTo(a[0] + ox, a[1] + oy, a[2] + ox, a[3] + oy, a[4] + ox, a[5] + oy);
                    lcx = a[2] + ox; lcy = a[3] + oy; x = a[4] + ox; y = a[5] + oy; break;
                case 'S': {
                    char pu = Character.toUpperCase(prev);
                    float c1x = (pu == 'C' || pu == 'S') ? 2 * x - lcx : x, c1y = (pu == 'C' || pu == 'S') ? 2 * y - lcy : y;
                    p.cubicTo(c1x, c1y, a[0] + ox, a[1] + oy, a[2] + ox, a[3] + oy);
                    lcx = a[0] + ox; lcy = a[1] + oy; x = a[2] + ox; y = a[3] + oy; break;
                }
                case 'Q':
                    p.quadTo(a[0] + ox, a[1] + oy, a[2] + ox, a[3] + oy);
                    lcx = a[0] + ox; lcy = a[1] + oy; x = a[2] + ox; y = a[3] + oy; break;
                case 'T': {
                    char pu = Character.toUpperCase(prev);
                    float cx = (pu == 'Q' || pu == 'T') ? 2 * x - lcx : x, cy = (pu == 'Q' || pu == 'T') ? 2 * y - lcy : y;
                    p.quadTo(cx, cy, a[0] + ox, a[1] + oy);
                    lcx = cx; lcy = cy; x = a[0] + ox; y = a[1] + oy; break;
                }
                case 'A': {
                    float ex = a[5] + ox, ey = a[6] + oy;
                    arc(p, x, y, ex, ey, a[0], a[1], a[2], a[3] != 0, a[4] != 0);
                    x = ex; y = ey; break;
                }
            }
            prev = cmd;
        }
        return p;
    }

    static int args(char c) {
        switch (Character.toUpperCase(c)) {
            case 'Z': return 0;
            case 'H': case 'V': return 1;
            case 'M': case 'L': case 'T': return 2;
            case 'S': case 'Q': return 4;
            case 'C': return 6;
            case 'A': return 7;
        }
        return 0;
    }

    static float flag(String d, int[] pos) {
        int i = pos[0];
        while (i < d.length() && (d.charAt(i) == ' ' || d.charAt(i) == ',')) i++;
        float v = d.charAt(i) == '1' ? 1 : 0;
        pos[0] = i + 1;
        return v;
    }

    static float num(String d, int[] pos) {
        int i = pos[0], n = d.length();
        while (i < n && (d.charAt(i) == ' ' || d.charAt(i) == ',')) i++;
        int s = i;
        if (i < n && (d.charAt(i) == '-' || d.charAt(i) == '+')) i++;
        boolean dot = false, exp = false;
        while (i < n) {
            char c = d.charAt(i);
            if (c >= '0' && c <= '9') { i++; continue; }
            if (c == '.' && !dot && !exp) { dot = true; i++; continue; }
            if ((c == 'e' || c == 'E') && !exp) { exp = true; i++; if (i < n && (d.charAt(i) == '-' || d.charAt(i) == '+')) i++; continue; }
            break;
        }
        pos[0] = i;
        return s == i ? 0 : Float.parseFloat(d.substring(s, i));
    }

    /** SVG elliptical arc -> cubic beziers (endpoint parameterisation, SVG spec F.6). */
    static void arc(Path p, float x1, float y1, float x2, float y2, float rx, float ry, float angle, boolean large, boolean sweep) {
        if (rx == 0 || ry == 0) { p.lineTo(x2, y2); return; }
        rx = Math.abs(rx); ry = Math.abs(ry);
        double phi = Math.toRadians(angle), cos = Math.cos(phi), sin = Math.sin(phi);
        double dx = (x1 - x2) / 2.0, dy = (y1 - y2) / 2.0;
        double x1p = cos * dx + sin * dy, y1p = -sin * dx + cos * dy;
        double lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
        if (lam > 1) { double s = Math.sqrt(lam); rx *= s; ry *= s; }
        double num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
        double den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
        double co = Math.sqrt(Math.max(0, num / den)) * (large == sweep ? -1 : 1);
        double cxp = co * rx * y1p / ry, cyp = -co * ry * x1p / rx;
        double cx = cos * cxp - sin * cyp + (x1 + x2) / 2.0, cy = sin * cxp + cos * cyp + (y1 + y2) / 2.0;
        double t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
        double dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
        if (!sweep && dt > 0) dt -= 2 * Math.PI;
        else if (sweep && dt < 0) dt += 2 * Math.PI;
        int segs = (int) Math.ceil(Math.abs(dt) / (Math.PI / 2));
        double d = dt / segs, t = t1;
        double k = 4.0 / 3.0 * Math.tan(d / 4);
        for (int s = 0; s < segs; s++) {
            double c1 = Math.cos(t), s1 = Math.sin(t), c2 = Math.cos(t + d), s2 = Math.sin(t + d);
            double ax = c1 - k * s1, ay = s1 + k * c1, bx = c2 + k * s2, by = s2 - k * c2;
            p.cubicTo((float) (cx + rx * ax * cos - ry * ay * sin), (float) (cy + rx * ax * sin + ry * ay * cos),
                    (float) (cx + rx * bx * cos - ry * by * sin), (float) (cy + rx * bx * sin + ry * by * cos),
                    (float) (cx + rx * c2 * cos - ry * s2 * sin), (float) (cy + rx * c2 * sin + ry * s2 * cos));
            t += d;
        }
    }

    static double ang(double ux, double uy, double vx, double vy) {
        double a = Math.atan2(uy, ux), b = Math.atan2(vy, vx), r = b - a;
        while (r > Math.PI) r -= 2 * Math.PI;
        while (r < -Math.PI) r += 2 * Math.PI;
        return r;
    }
}
