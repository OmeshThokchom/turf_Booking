package com.ilsa.turfadmin.monitor;

import android.content.Context;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Lightweight Supabase REST poller with automatic JWT refresh-token rotation.
 * Runs inside BookingMonitorService with zero Firebase dependency.
 */
public final class SupabaseBookingPoller {

    private static final String TAG = "IlsaBookingPoller";
    private static final int TIMEOUT_MS = 10000;
    private static final String BOOKING_SELECT =
            "id,booking_code,booking_date,start_minute,start_hour,"
                    + "duration_minutes,duration_hours,team_name,customer_name,"
                    + "total_amount,source,created_at";

    private SupabaseBookingPoller() {}

    public static void pollOnce(Context context, MonitorConfigStore store, boolean appInForeground) {
        // Never poll or rotate refresh tokens while the WebView is active on screen;
        // JS Realtime handles foreground alerts and prevents refresh-token rotation races.
        if (appInForeground || !store.isEnabled() || !store.hasCredentials()) return;

        try {
            String lastSeen = store.getLastSeenIso();
            if (lastSeen.isEmpty()) {
                seedInitialCursor(store);
                return;
            }

            String encodedCursor = URLEncoder.encode(lastSeen, "UTF-8");
            String endpoint = stripTrailingSlash(store.getSupabaseUrl())
                    + "/rest/v1/bookings?select=" + BOOKING_SELECT
                    + "&created_at=gt." + encodedCursor
                    + "&order=created_at.asc&limit=10";

            HttpResult res = performGetWithRefresh(store, endpoint);
            if (res.code < 200 || res.code >= 300 || res.body == null) return;

            JSONArray rows = new JSONArray(res.body);
            String newestIso = lastSeen;

            for (int i = 0; i < rows.length(); i++) {
                JSONObject row = rows.optJSONObject(i);
                if (row == null) continue;

                String createdAt = row.optString("created_at", "");
                if (!createdAt.isEmpty() && createdAt.compareTo(newestIso) > 0) {
                    newestIso = createdAt;
                }

                String source = row.optString("source", "");
                if ("walk_in".equals(source)) continue;

                // When the admin app is open on screen, JS Realtime handles the heads-up banner & chime
                if (!appInForeground) {
                    String code = row.optString("booking_code", "ILSA");
                    String title = BookingAlertFormatter.formatTitle(row);
                    String body = BookingAlertFormatter.formatBody(row);
                    BookingNotificationHelper.notifyNewBooking(context, code, title, body);
                }
            }

            if (!newestIso.equals(lastSeen)) {
                store.setLastSeenIso(newestIso);
            }
        } catch (Exception e) {
            Log.w(TAG, "Poll cycle skipped: " + e.getMessage());
        }
    }

    private static void seedInitialCursor(MonitorConfigStore store) throws Exception {
        String endpoint = stripTrailingSlash(store.getSupabaseUrl())
                + "/rest/v1/bookings?select=created_at&order=created_at.desc&limit=1";
        HttpResult res = performGetWithRefresh(store, endpoint);
        if (res.code >= 200 && res.code < 300 && res.body != null) {
            JSONArray rows = new JSONArray(res.body);
            if (rows.length() > 0) {
                String latest = rows.getJSONObject(0).optString("created_at", "");
                if (!latest.isEmpty()) {
                    store.setLastSeenIso(latest);
                    return;
                }
            }
        }
        store.setLastSeenIso(currentUtcIso());
    }

    private static HttpResult performGetWithRefresh(MonitorConfigStore store, String endpoint)
            throws Exception {
        HttpResult res = httpGet(endpoint, store.getSupabaseAnonKey(), store.getAccessToken());
        if (res.code == 401 && refreshAccessToken(store)) {
            res = httpGet(endpoint, store.getSupabaseAnonKey(), store.getAccessToken());
        }
        return res;
    }

    private static boolean refreshAccessToken(MonitorConfigStore store) {
        String refreshToken = store.getRefreshToken();
        if (refreshToken.isEmpty()) return false;

        HttpURLConnection conn = null;
        try {
            String endpoint = stripTrailingSlash(store.getSupabaseUrl())
                    + "/auth/v1/token?grant_type=refresh_token";
            conn = (HttpURLConnection) new URL(endpoint).openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(TIMEOUT_MS);
            conn.setReadTimeout(TIMEOUT_MS);
            conn.setDoOutput(true);
            conn.setRequestProperty("apikey", store.getSupabaseAnonKey());
            conn.setRequestProperty("Content-Type", "application/json");

            JSONObject payload = new JSONObject();
            payload.put("refresh_token", refreshToken);
            byte[] bytes = payload.toString().getBytes(StandardCharsets.UTF_8);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(bytes);
            }

            int code = conn.getResponseCode();
            if (code >= 200 && code < 300) {
                String body = readStream(conn.getInputStream());
                JSONObject json = new JSONObject(body);
                String newAccess = json.optString("access_token", "");
                String newRefresh = json.optString("refresh_token", "");
                if (!newAccess.isEmpty()) {
                    store.updateTokens(newAccess, newRefresh);
                    return true;
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Token refresh failed: " + e.getMessage());
        } finally {
            if (conn != null) conn.disconnect();
        }
        return false;
    }

    private static HttpResult httpGet(String endpoint, String apiKey, String accessToken)
            throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(endpoint).openConnection();
        try {
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(TIMEOUT_MS);
            conn.setReadTimeout(TIMEOUT_MS);
            conn.setRequestProperty("apikey", apiKey);
            conn.setRequestProperty("Authorization", "Bearer " + accessToken);
            conn.setRequestProperty("Accept", "application/json");

            int code = conn.getResponseCode();
            InputStream stream = code >= 200 && code < 300 ? conn.getInputStream() : conn.getErrorStream();
            String body = stream != null ? readStream(stream) : "";
            return new HttpResult(code, body);
        } finally {
            conn.disconnect();
        }
    }

    private static String readStream(InputStream is) throws Exception {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
            String line;
            while ((line = br.readLine()) != null) {
                sb.append(line);
            }
        }
        return sb.toString();
    }

    private static String stripTrailingSlash(String url) {
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    private static String currentUtcIso() {
        SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        sdf.setTimeZone(TimeZone.getTimeZone("UTC"));
        return sdf.format(new Date());
    }

    private static final class HttpResult {
        final int code;
        final String body;

        HttpResult(int code, String body) {
            this.code = code;
            this.body = body;
        }
    }
}
