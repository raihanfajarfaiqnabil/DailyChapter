package app.dailychapter;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Setelan blokir. Hanya disimpan di perangkat ini. */
final class BlockConfig {
    final Set<String> apps = new HashSet<>();
    final List<String> sites = new ArrayList<>();
    boolean on, adult, gambling;
    int from = -1, to = -1;
    long lockUntil;
    int limitMinutes, limitVideos;

    static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("blocker", Context.MODE_PRIVATE);
    }

    static BlockConfig parse(String raw) {
        BlockConfig c = new BlockConfig();
        try {
            JSONObject o = new JSONObject(raw);
            c.on = o.optBoolean("on");
            c.adult = o.optBoolean("adult");
            c.gambling = o.optBoolean("gambling");
            c.from = minutes(o.optString("from"));
            c.to = minutes(o.optString("to"));
            c.lockUntil = o.optLong("lockUntil");
            c.limitMinutes = o.optInt("limitMinutes");
            c.limitVideos = o.optInt("limitVideos");
            JSONArray apps = o.optJSONArray("apps");
            for (int i = 0; apps != null && i < apps.length(); i++) c.apps.add(apps.optString(i));
            JSONArray sites = o.optJSONArray("sites");
            for (int i = 0; sites != null && i < sites.length(); i++) c.sites.add(sites.optString(i));
        } catch (Exception ignored) {
            // Setelan rusak dianggap mati.
        }
        return c;
    }

    private static int minutes(String hhmm) {
        String[] p = hhmm.split(":");
        if (p.length != 2) return -1;
        try {
            return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    boolean active() {
        if (lockUntil > System.currentTimeMillis()) return true;
        Calendar now = Calendar.getInstance();
        return on && BlockRules.inWindow(now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE), from, to);
    }

    boolean blocksSite(String host) {
        if (adult && BlockRules.adult(host)) return true;
        if (gambling && BlockRules.gambling(host)) return true;
        for (String s : sites) if (BlockRules.siteMatches(host, s)) return true;
        return false;
    }
}
