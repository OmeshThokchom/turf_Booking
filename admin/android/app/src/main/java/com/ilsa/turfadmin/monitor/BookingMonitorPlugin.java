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
}
