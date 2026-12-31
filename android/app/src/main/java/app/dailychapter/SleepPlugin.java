package app.dailychapter;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Process;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Membaca kapan layar menyala dan mati, untuk memperkirakan jam tidur. */
@CapacitorPlugin(name = "Sleep")
public class SleepPlugin extends Plugin {
    @PluginMethod
    public void events(PluginCall call) {
        JSObject out = new JSObject();
        boolean supported = Build.VERSION.SDK_INT >= 28;
        boolean granted = supported && granted();
        JSArray list = new JSArray();
        if (granted) {
            UsageStatsManager manager = (UsageStatsManager) getContext().getSystemService(Context.USAGE_STATS_SERVICE);
            long now = System.currentTimeMillis();
            UsageEvents events = manager.queryEvents(now - 8L * 24 * 3600 * 1000, now);
            UsageEvents.Event event = new UsageEvents.Event();
            while (events.hasNextEvent()) {
                events.getNextEvent(event);
                int type = event.getEventType();
                if (type != UsageEvents.Event.SCREEN_INTERACTIVE && type != UsageEvents.Event.SCREEN_NON_INTERACTIVE) continue;
                JSObject e = new JSObject();
                e.put("t", event.getTimeStamp());
                e.put("on", type == UsageEvents.Event.SCREEN_INTERACTIVE);
                list.put(e);
            }
        }
        out.put("supported", supported);
        out.put("granted", granted);
        out.put("events", list);
        call.resolve(out);
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        getContext().startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    @SuppressWarnings("deprecation")
    private boolean granted() {
        AppOpsManager ops = (AppOpsManager) getContext().getSystemService(Context.APP_OPS_SERVICE);
        return ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), getContext().getPackageName()) == AppOpsManager.MODE_ALLOWED;
    }
}
