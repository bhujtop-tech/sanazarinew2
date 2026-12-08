package com.sanzaritourism.shell;

/** Which build this is. The Google Play build swaps in play/ (PLAY = true). Bundles read it by reflection, since older shells do not have this class. */
public final class Flavor {
    public static final boolean PLAY = false;
    private Flavor() {}
}
