package com.ilsa.turfadmin.monitor;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * Persists Supabase session tokens and monitor cursor so the background
 * booking monitor survives app swipe-close, Doze mode, and device reboot.
 */
public final class MonitorConfigStore {

    private static final String PREFS_NAME = "ilsa_booking_monitor_prefs";
    private static final String KEY_ENABLED = "enabled";
    private static final String KEY_SUPABASE_URL = "supabase_url";
    private static final String KEY_SUPABASE_KEY = "supabase_anon_key";
    private static final String KEY_ACCESS_TOKEN = "access_token";
    private static final String KEY_REFRESH_TOKEN = "refresh_token";
    private static final String KEY_LAST_SEEN_ISO = "last_seen_iso";
    private static final String KEY_NATIVE_ROTATED = "native_rotated";

    private final SharedPreferences prefs;

    public MonitorConfigStore(Context context) {
        this.prefs = context.getApplicationContext()
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public void saveSession(
            String supabaseUrl,
            String anonKey,
            String accessToken,
            String refreshToken,
            boolean enabled
    ) {
        prefs.edit()
                .putString(KEY_SUPABASE_URL, safeTrim(supabaseUrl))
                .putString(KEY_SUPABASE_KEY, safeTrim(anonKey))
                .putString(KEY_ACCESS_TOKEN, safeTrim(accessToken))
                .putString(KEY_REFRESH_TOKEN, safeTrim(refreshToken))
                .putBoolean(KEY_ENABLED, enabled)
                .putBoolean(KEY_NATIVE_ROTATED, false)
                .apply();
    }

    public void updateTokens(String accessToken, String refreshToken) {
        SharedPreferences.Editor ed = prefs.edit();
        if (accessToken != null && !accessToken.isEmpty()) {
            ed.putString(KEY_ACCESS_TOKEN, accessToken);
        }
        if (refreshToken != null && !refreshToken.isEmpty()) {
            ed.putString(KEY_REFRESH_TOKEN, refreshToken);
        }
        ed.putBoolean(KEY_NATIVE_ROTATED, true);
        ed.apply();
    }

    public void clearSession() {
        prefs.edit()
                .putBoolean(KEY_ENABLED, false)
                .putBoolean(KEY_NATIVE_ROTATED, false)
                .remove(KEY_ACCESS_TOKEN)
                .remove(KEY_REFRESH_TOKEN)
                .apply();
    }

    public boolean isNativeRotated() {
        return prefs.getBoolean(KEY_NATIVE_ROTATED, false);
    }

    public void clearNativeRotated() {
        prefs.edit().putBoolean(KEY_NATIVE_ROTATED, false).apply();
    }

    public boolean isEnabled() {
        return prefs.getBoolean(KEY_ENABLED, false);
    }

    public boolean hasCredentials() {
        return !getSupabaseUrl().isEmpty()
                && !getSupabaseAnonKey().isEmpty()
                && !getAccessToken().isEmpty();
    }

    public String getSupabaseUrl() {
        return prefs.getString(KEY_SUPABASE_URL, "");
    }

    public String getSupabaseAnonKey() {
        return prefs.getString(KEY_SUPABASE_KEY, "");
    }

    public String getAccessToken() {
        return prefs.getString(KEY_ACCESS_TOKEN, "");
    }

    public String getRefreshToken() {
        return prefs.getString(KEY_REFRESH_TOKEN, "");
    }

    public String getLastSeenIso() {
        return prefs.getString(KEY_LAST_SEEN_ISO, "");
    }

    public void setLastSeenIso(String iso) {
        if (iso != null && !iso.isEmpty()) {
            prefs.edit().putString(KEY_LAST_SEEN_ISO, iso).apply();
        }
    }

    private static String safeTrim(String val) {
        return val == null ? "" : val.trim();
    }
}
