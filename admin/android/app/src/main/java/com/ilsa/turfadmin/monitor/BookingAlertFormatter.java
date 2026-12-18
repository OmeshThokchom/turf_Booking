package com.ilsa.turfadmin.monitor;

import org.json.JSONObject;

import java.text.NumberFormat;
import java.util.Locale;

/**
 * Formats a Supabase booking JSON row into a concise notification title & body
 * matching the in-app ILSA Admin alert copy.
 */
public final class BookingAlertFormatter {

    private static final String[] MONTHS = {
            "Jan", "Feb", "Mar", "Apr", "May", "Jun",
            "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    };

    private BookingAlertFormatter() {}

    public static String formatTitle(JSONObject row) {
        long amount = Math.round(row.optDouble("total_amount", 0));
        NumberFormat nf = NumberFormat.getNumberInstance(new Locale("en", "IN"));
        return "New Turf Booking \u00B7 \u20B9" + nf.format(amount);
    }

    public static String formatBody(JSONObject row) {
        String team = row.optString("team_name", "").trim();
        String customer = row.optString("customer_name", "Guest").trim();
        String squad = team.isEmpty() ? customer : (team + " (" + customer + ")");

        String dateStr = formatShortDate(row.optString("booking_date", ""));

        int startMin = row.has("start_minute") && !row.isNull("start_minute")
                ? row.optInt("start_minute", 0)
                : row.optInt("start_hour", 0) * 60;
        int durMin = row.has("duration_minutes") && !row.isNull("duration_minutes")
                ? row.optInt("duration_minutes", 60)
                : Math.max(1, row.optInt("duration_hours", 1)) * 60;

        String range = formatClock(startMin) + " \u2013 " + formatClock(startMin + durMin);
        return squad + " \u00B7 " + dateStr + " \u00B7 " + range;
    }

    private static String formatShortDate(String isoDate) {
        String[] parts = isoDate.split("-");
        if (parts.length != 3) return isoDate;
        try {
            int monthIdx = Integer.parseInt(parts[1]) - 1;
            int day = Integer.parseInt(parts[2]);
            if (monthIdx >= 0 && monthIdx < MONTHS.length) {
                return day + " " + MONTHS[monthIdx];
            }
        } catch (NumberFormatException ignored) {
            // Fall through to raw date string
        }
        return isoDate;
    }

    private static String formatClock(int totalMinutes) {
        int wrapped = ((totalMinutes % 1440) + 1440) % 1440;
        int hour24 = wrapped / 60;
        int minute = wrapped % 60;
        String suffix = hour24 >= 12 ? "PM" : "AM";
        int hour12 = hour24 % 12;
        if (hour12 == 0) hour12 = 12;
        return String.format(Locale.US, "%d:%02d %s", hour12, minute, suffix);
    }
}
