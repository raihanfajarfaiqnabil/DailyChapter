package app.dailychapter;

import android.app.NotificationManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(name = "FullScreen")
public class FullScreenPlugin extends Plugin {
    @PluginMethod
    public void status(PluginCall call) {
        NotificationManager manager = getContext().getSystemService(NotificationManager.class);
        JSObject out = new JSObject();
        out.put("overlay", Settings.canDrawOverlays(getContext()));
        out.put("fullScreen", Build.VERSION.SDK_INT < 34 || manager.canUseFullScreenIntent());
        call.resolve(out);
    }

    @PluginMethod
    public void sync(PluginCall call) {
        JSArray alarms = call.getArray("alarms", new JSArray());
        Alarms.replace(getContext(), alarms);
        call.resolve();
    }

    @PluginMethod
    public void test(PluginCall call) {
        try {
            Alarms.set(getContext(), Alarms.TEST, System.currentTimeMillis() + 5_000, new JSONObject()
                .put("title", "Skincare pagi").put("body", "Ini contoh pengingat layar penuh.").put("habitId", ""));
            call.resolve();
        } catch (JSONException e) {
            call.reject("Gagal membuat contoh");
        }
    }

    @PluginMethod
    public void takeDone(PluginCall call) {
        String raw = Alarms.prefs(getContext()).getString("done", "[]");
        Alarms.prefs(getContext()).edit().remove("done").apply();
        JSObject out = new JSObject();
        out.put("done", raw);
        call.resolve(out);
    }

    @PluginMethod
    public void openOverlay(PluginCall call) {
        open(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
        call.resolve();
    }

    @PluginMethod
    public void openFullScreen(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 34) open(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
        call.resolve();
    }

    private void open(String action) {
        getContext().startActivity(new Intent(action, Uri.parse("package:" + getContext().getPackageName()))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
}
