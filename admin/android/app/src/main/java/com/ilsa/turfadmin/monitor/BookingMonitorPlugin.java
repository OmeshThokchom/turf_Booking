package com.ilsa.turfadmin.monitor;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Capacitor JS bridge for managing the standalone Android background booking monitor.
 */
@CapacitorPlugin(name = "BookingMonitor")
public class BookingMonitorPlugin extends Plugin {

    @PluginMethod
    public void syncSession(PluginCall call) {
        String supabaseUrl = call.getString("supabaseUrl", "");
        String anonKey = call.getString("supabaseAnonKey", "");
        String accessToken = call.getString("accessToken", "");
        String refreshToken = call.getString("refreshToken", "");
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));

        MonitorConfigStore store = new MonitorConfigStore(getContext());
        store.saveSession(supabaseUrl, anonKey, accessToken, refreshToken, enabled);

        if (enabled && store.hasCredentials()) {
            BookingMonitorService.start(getContext());
        } else {
            BookingMonitorService.stop(getContext());
        }

        JSObject ret = new JSObject();
        ret.put("running", enabled && store.hasCredentials());
        ret.put("enabled", store.isEnabled());
        call.resolve(ret);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        MonitorConfigStore store = new MonitorConfigStore(getContext());
        store.clearSession();
        BookingMonitorService.stop(getContext());

        JSObject ret = new JSObject();
        ret.put("running", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        MonitorConfigStore store = new MonitorConfigStore(getContext());
        JSObject ret = new JSObject();
        ret.put("running", BookingMonitorService.isRunning());
        ret.put("enabled", store.isEnabled());
        ret.put("hasCredentials", store.hasCredentials());
        call.resolve(ret);
    }

    @PluginMethod
    public void getStoredSession(PluginCall call) {
        MonitorConfigStore store = new MonitorConfigStore(getContext());
        JSObject ret = new JSObject();
        ret.put("accessToken", store.getAccessToken());
        ret.put("refreshToken", store.getRefreshToken());
        ret.put("nativeRotated", store.isNativeRotated());
        call.resolve(ret);
    }

    @PluginMethod
    public void markCursor(PluginCall call) {
        String iso = call.getString("lastSeenIso", "");
        if (iso != null && !iso.isEmpty()) {
            MonitorConfigStore store = new MonitorConfigStore(getContext());
            String current = store.getLastSeenIso();
            if (current.isEmpty() || iso.compareTo(current) > 0) {
                store.setLastSeenIso(iso);
            }
        }
        call.resolve();
    }
}
