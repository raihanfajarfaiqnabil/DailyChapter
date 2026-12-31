package app.dailychapter;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Jadwal pengingat layar penuh; disimpan agar bisa dipasang lagi setelah HP dinyalakan ulang. */
final class Alarms {
    static final int LIMIT = 80;
    static final int SNOOZE = 1000;
    static final int TEST = 2000;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("layar", Context.MODE_PRIVATE);
    }

    private static PendingIntent intent(Context c, int id, JSONObject alarm) {
        Intent i = new Intent(c, AlarmReceiver.class);
        if (alarm != null) i.putExtra("alarm", alarm.toString());
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void set(Context c, int id, long at, JSONObject alarm) {
        AlarmManager manager = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent show = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        try {
            manager.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), intent(c, id, alarm));
        } catch (SecurityException e) {
            manager.set(AlarmManager.RTC_WAKEUP, at, intent(c, id, alarm));
        }
    }

    /** Ganti seluruh jadwal. */
    static void replace(Context c, JSONArray alarms) {
        AlarmManager manager = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        for (int id = 1; id <= LIMIT; id++) manager.cancel(intent(c, id, null));
        prefs(c).edit().putString("alarms", alarms.toString()).apply();
        schedule(c, alarms);
    }

    static void restore(Context c) {
        try {
            schedule(c, new JSONArray(prefs(c).getString("alarms", "[]")));
        } catch (JSONException ignored) {
            // jadwal rusak: akan disusun ulang saat aplikasi dibuka
        }
    }

    private static void schedule(Context c, JSONArray alarms) {
        long now = System.currentTimeMillis();
        for (int i = 0; i < alarms.length() && i < LIMIT; i++) {
            JSONObject a = alarms.optJSONObject(i);
            if (a != null && a.optLong("at") > now) set(c, i + 1, a.optLong("at"), a);
        }
    }

    private Alarms() {}
}
