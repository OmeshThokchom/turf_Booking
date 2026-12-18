package com.ilsa.turfadmin.monitor;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import com.ilsa.turfadmin.MainActivity;
import com.ilsa.turfadmin.R;

/**
 * Manages Android notification channels and builds both:
 * 1. The silent ongoing Foreground Service status notification.
 * 2. High-priority heads-up & lock-screen alerts for new turf bookings.
 */
public final class BookingNotificationHelper {

    public static final String CHANNEL_MONITOR = "ilsa-live-desk-monitor";
    public static final String CHANNEL_BOOKINGS = "ilsa-bookings-v2";
    public static final int FOREGROUND_NOTIF_ID = 1001;

    private static final int ACCENT_GREEN = Color.parseColor("#2bb673");

    private BookingNotificationHelper() {}

    public static void ensureChannels(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        if (nm == null) return;

        // 1. Quiet low-priority channel for the persistent live monitor indicator
        NotificationChannel monitorChannel = new NotificationChannel(
                CHANNEL_MONITOR,
                "ILSA Live Desk Status",
                NotificationManager.IMPORTANCE_MIN
        );
        monitorChannel.setDescription("Keeps live booking alerts running when the app is closed");
        monitorChannel.setShowBadge(false);
        monitorChannel.setSound(null, null);
        monitorChannel.enableVibration(false);
        monitorChannel.setLockscreenVisibility(Notification.VISIBILITY_SECRET);
        nm.createNotificationChannel(monitorChannel);

        // 2. High-priority WhatsApp-style channel for new booking heads-up & lock screen
        NotificationChannel bookingChannel = new NotificationChannel(
                CHANNEL_BOOKINGS,
                "New Turf Bookings",
                NotificationManager.IMPORTANCE_HIGH
        );
        bookingChannel.setDescription("Instant lock-screen & status-bar alerts when a slot is booked");
        bookingChannel.enableVibration(true);
        bookingChannel.setVibrationPattern(new long[]{0, 260, 120, 260});
        bookingChannel.enableLights(true);
        bookingChannel.setLightColor(ACCENT_GREEN);
        bookingChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        AudioAttributes audioAttrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
        bookingChannel.setSound(
                RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                audioAttrs
        );
        nm.createNotificationChannel(bookingChannel);
    }

    public static Notification buildForegroundNotification(Context context) {
        ensureChannels(context);
        PendingIntent openAppIntent = createOpenAppPendingIntent(context, 1001);

        return new NotificationCompat.Builder(context, CHANNEL_MONITOR)
                .setSmallIcon(R.drawable.ic_stat_ilsa)
                .setColor(ACCENT_GREEN)
                .setContentTitle("ILSA Live Desk")
                .setContentText("Listening for new turf bookings")
                .setOngoing(true)
                .setSilent(true)
                .setPriority(NotificationCompat.PRIORITY_MIN)
                .setCategory(NotificationCompat.CATEGORY_SERVICE)
                .setVisibility(NotificationCompat.VISIBILITY_SECRET)
                .setContentIntent(openAppIntent)
                .build();
    }

    public static void notifyNewBooking(
            Context context,
            String bookingCode,
            String title,
            String body
    ) {
        ensureChannels(context);
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        if (nm == null) return;

        int notifId = 2000 + Math.abs((bookingCode + System.currentTimeMillis()).hashCode() % 50000);
        PendingIntent openAppIntent = createOpenAppPendingIntent(context, notifId);

        Notification notif = new NotificationCompat.Builder(context, CHANNEL_BOOKINGS)
                .setSmallIcon(R.drawable.ic_stat_ilsa)
                .setColor(ACCENT_GREEN)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle()
                        .bigText(body + "\nTap to review and approve in ILSA Admin."))
                .setSubText("ILSA Arena")
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setAutoCancel(true)
                .setContentIntent(openAppIntent)
                .build();

        nm.notify(notifId, notif);
    }

    private static PendingIntent createOpenAppPendingIntent(Context context, int requestCode) {
        Intent launch = new Intent(context, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        launch.putExtra("open_tab", "bookings");

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(context, requestCode, launch, flags);
    }
}
