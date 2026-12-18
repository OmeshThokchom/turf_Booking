package com.ilsa.turfadmin;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;
import com.ilsa.turfadmin.monitor.BookingMonitorPlugin;
import com.ilsa.turfadmin.monitor.BookingMonitorService;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NotificationSettingsPlugin.class);
        registerPlugin(BookingMonitorPlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onResume() {
        super.onResume();
        BookingMonitorService.setAppForeground(true);
    }

    @Override
    public void onPause() {
        BookingMonitorService.setAppForeground(false);
        super.onPause();
    }
}
