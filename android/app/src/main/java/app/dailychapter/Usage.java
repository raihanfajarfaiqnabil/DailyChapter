package app.dailychapter;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Process;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.Map;

/** Waktu layar hari ini (perlu izin Akses penggunaan) dan hitungan video. */
final class Usage {
    private Usage() {}

    @SuppressWarnings("deprecation")
    static boolean granted(Context c) {
        AppOpsManager ops = (AppOpsManager) c.getSystemService(Context.APP_OPS_SERVICE);
        return ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName()) == AppOpsManager.MODE_ALLOWED;
    }

    static Map<String, Long> today(Context c) {
        Calendar midnight = Calendar.getInstance();
        midnight.set(Calendar.HOUR_OF_DAY, 0);
        midnight.set(Calendar.MINUTE, 0);
        midnight.set(Calendar.SECOND, 0);
        midnight.set(Calendar.MILLISECOND, 0);
        long start = midnight.getTimeInMillis(), now = System.currentTimeMillis();
        UsageMath math = new UsageMath(start);
        UsageStatsManager manager = (UsageStatsManager) c.getSystemService(Context.USAGE_STATS_SERVICE);
        UsageEvents events = manager.queryEvents(start, now);
        UsageEvents.Event e = new UsageEvents.Event();
        while (events.hasNextEvent()) {
            events.getNextEvent(e);
            // 1 = tampil, 2 = tidak tampil, 16 = layar mati.
            if (e.getEventType() == 1) math.resume(e.getPackageName(), e.getTimeStamp());
            else if (e.getEventType() == 2) math.pause(e.getPackageName(), e.getTimeStamp());
            else if (e.getEventType() == 16) math.screenOff(e.getTimeStamp());
        }
        Map<String, Long> total = math.finish(now);
        // Layar utama dan tampilan sistem bukan pemakaian.
        total.remove("com.android.systemui");
        Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        for (ResolveInfo r : c.getPackageManager().queryIntentActivities(home, PackageManager.MATCH_DEFAULT_ONLY)) total.remove(r.activityInfo.packageName);
        return total;
    }

    static long sum(Map<String, Long> m) {
        long s = 0;
        for (long v : m.values()) s += v;
        return s;
    }

    static String videoKey() {
        return "videos:" + new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
    }

    static int videos(Context c) {
        return BlockConfig.prefs(c).getInt(videoKey(), 0);
    }
}
