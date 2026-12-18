package com.ilsa.turfadmin.monitor;

import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Persistent Android Foreground Service ("ILSA Live Desk") that keeps listening
 * for new turf bookings even when the app is swiped closed or the screen is locked.
 */
public class BookingMonitorService extends Service {

    private static final String TAG = "IlsaBookingService";
    private static final long POLL_INTERVAL_SECONDS = 15L;

    private static volatile boolean running = false;
    private static volatile boolean appInForeground = false;

    private ScheduledExecutorService scheduler;
    private MonitorConfigStore store;

    public static boolean isRunning() {
        return running;
    }

    public static void setAppForeground(boolean foreground) {
        appInForeground = foreground;
    }

    public static void start(Context context) {
        Intent intent = new Intent(context.getApplicationContext(), BookingMonitorService.class);
        try {
            ContextCompat.startForegroundService(context.getApplicationContext(), intent);
        } catch (Exception e) {
            Log.w(TAG, "Unable to start foreground monitor: " + e.getMessage());
        }
    }

    public static void stop(Context context) {
        Intent intent = new Intent(context.getApplicationContext(), BookingMonitorService.class);
        context.getApplicationContext().stopService(intent);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        store = new MonitorConfigStore(this);
        startAsForeground();
        startPollingLoop();
        running = true;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (store == null) {
            store = new MonitorConfigStore(this);
        }
        if (!store.isEnabled() || !store.hasCredentials()) {
            stopSelf();
            return START_NOT_STICKY;
        }
        startAsForeground();
        if (scheduler == null || scheduler.isShutdown()) {
            startPollingLoop();
        }
        running = true;
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        running = false;
        if (scheduler != null) {
            scheduler.shutdownNow();
            scheduler = null;
        }
        super.onDestroy();
    }

    @Override
    public void onTimeout(int startId, int fgsType) {
        stopSelf(startId);
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void startAsForeground() {
        Notification notification = BookingNotificationHelper.buildForegroundNotification(this);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                    BookingNotificationHelper.FOREGROUND_NOTIF_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING
            );
        } else {
            startForeground(BookingNotificationHelper.FOREGROUND_NOTIF_ID, notification);
        }
    }

    private void startPollingLoop() {
        if (scheduler != null && !scheduler.isShutdown()) return;
        scheduler = Executors.newSingleThreadScheduledExecutor();
        scheduler.scheduleWithFixedDelay(
                () -> SupabaseBookingPoller.pollOnce(getApplicationContext(), store, appInForeground),
                3L,
                POLL_INTERVAL_SECONDS,
                TimeUnit.SECONDS
        );
    }
}
