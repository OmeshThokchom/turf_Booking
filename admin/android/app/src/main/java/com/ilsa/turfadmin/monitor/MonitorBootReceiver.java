package com.ilsa.turfadmin.monitor;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Restarts ILSA Live Desk automatically after a phone reboot or APK update
 * so booking alerts resume without opening the app.
 */
public class MonitorBootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action)
                && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            return;
        }

        MonitorConfigStore store = new MonitorConfigStore(context);
        if (store.isEnabled() && store.hasCredentials()) {
            BookingMonitorService.start(context);
        }
    }
}
