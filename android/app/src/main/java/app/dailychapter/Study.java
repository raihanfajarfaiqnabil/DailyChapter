package app.dailychapter;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.provider.AlarmClock;
import android.telecom.TelecomManager;
import android.view.inputmethod.InputMethodInfo;
import android.view.inputmethod.InputMethodManager;
import java.util.Calendar;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Jam belajar: semua aplikasi ditutup kecuali yang penting dan yang diizinkan pengguna. */
final class Study {
    private JSONArray sessions = new JSONArray();
    private final Set<String> allow = new HashSet<>();
    private long until;
    private static Set<String> essentials;
    private static long essentialsAt;

    static Study parse(String raw) {
        Study s = new Study();
        try {
            JSONObject o = new JSONObject(raw);
            s.until = o.optLong("until");
            if (o.optJSONArray("sessions") != null) s.sessions = o.optJSONArray("sessions");
            JSONArray allow = o.optJSONArray("allow");
            for (int i = 0; allow != null && i < allow.length(); i++) s.allow.add(allow.optString(i));
        } catch (Exception ignored) {
            // Belum ada jadwal belajar.
        }
        return s;
    }

    boolean active() {
        if (until > System.currentTimeMillis()) return true;
        Calendar now = Calendar.getInstance();
        int minute = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
        int today = now.get(Calendar.DAY_OF_WEEK) - 1; // 0 = Minggu
        for (int i = 0; i < sessions.length(); i++) {
            JSONObject x = sessions.optJSONObject(i);
            if (x == null) continue;
            int from = BlockConfig.minutes(x.optString("from")), to = BlockConfig.minutes(x.optString("to"));
            if (from < 0 || to < 0 || from == to) continue;
            // Sesi yang lewat tengah malam milik hari mulainya.
            int day = from > to && minute < to ? (today + 6) % 7 : today;
            if (BlockRules.inWindow(minute, from, to) && has(x.optJSONArray("days"), day)) return true;
        }
        return false;
    }

    private static boolean has(JSONArray days, int day) {
        for (int i = 0; days != null && i < days.length(); i++) if (days.optInt(i, -1) == day) return true;
        return false;
    }

    /** Hanya aplikasi yang punya ikon yang dikunci; dialog sistem dibiarkan. Telepon selalu bisa dipakai. */
    boolean blocks(Context c, String pkg) {
        PackageManager pm = c.getPackageManager();
        if (allow.contains(pkg) || pm.getLaunchIntentForPackage(pkg) == null) return false;
        // Daftar aplikasi penting mahal dihitung; simpan satu menit agar HP tidak lambat.
        long now = System.currentTimeMillis();
        if (essentials == null || now - essentialsAt > 60_000) {
            essentials = essential(c);
            essentialsAt = now;
        }
        return !essentials.contains(pkg);
    }

    private static Set<String> essential(Context c) {
        Set<String> keep = new HashSet<>();
        for (String p : new String[] { c.getPackageName(), "com.android.systemui", "com.android.settings", "com.android.phone",
                "com.android.server.telecom", "com.android.incallui", "com.android.emergency" }) keep.add(p);
        PackageManager pm = c.getPackageManager();
        for (Intent i : new Intent[] { new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), new Intent(Intent.ACTION_DIAL), new Intent(AlarmClock.ACTION_SHOW_ALARMS) }) {
            for (ResolveInfo r : pm.queryIntentActivities(i, PackageManager.MATCH_DEFAULT_ONLY)) keep.add(r.activityInfo.packageName);
        }
        TelecomManager telecom = (TelecomManager) c.getSystemService(Context.TELECOM_SERVICE);
        if (telecom != null && telecom.getDefaultDialerPackage() != null) keep.add(telecom.getDefaultDialerPackage());
        InputMethodManager keyboards = (InputMethodManager) c.getSystemService(Context.INPUT_METHOD_SERVICE);
        for (InputMethodInfo k : keyboards.getEnabledInputMethodList()) keep.add(k.getPackageName());
        return keep;
    }
}
