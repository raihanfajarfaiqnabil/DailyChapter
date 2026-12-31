package app.dailychapter;

import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.HashSet;
import java.util.Set;

@CapacitorPlugin(name = "Blocker")
public class BlockerPlugin extends Plugin {
    @PluginMethod
    public void status(PluginCall call) {
        String enabled = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        ComponentName mine = new ComponentName(getContext(), BlockerService.class);
        boolean granted = false;
        for (String s : (enabled == null ? "" : enabled).split(":")) {
            if (mine.equals(ComponentName.unflattenFromString(s))) granted = true;
        }
        JSObject out = new JSObject();
        out.put("granted", granted);
        out.put("config", BlockConfig.prefs(getContext()).getString("config", ""));
        call.resolve(out);
    }

    @PluginMethod
    public void save(PluginCall call) {
        BlockConfig.prefs(getContext()).edit().putString("config", call.getString("config", "")).apply();
        call.resolve();
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        getContext().startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    /** Info aplikasi: tempat Android 13+ membuka "setelan terbatas". */
    @PluginMethod
    public void openAppInfo(PluginCall call) {
        getContext().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.fromParts("package", getContext().getPackageName(), null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    @PluginMethod
    public void listApps(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        // Aplikasi penting tidak boleh diblokir.
        Set<String> keep = new HashSet<>();
        keep.add(getContext().getPackageName());
        keep.add("com.android.settings");
        for (Intent i : new Intent[] { new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), new Intent(Intent.ACTION_DIAL) }) {
            for (ResolveInfo r : pm.queryIntentActivities(i, PackageManager.MATCH_DEFAULT_ONLY)) keep.add(r.activityInfo.packageName);
        }
        JSArray apps = new JSArray();
        Intent launcher = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        for (ResolveInfo r : pm.queryIntentActivities(launcher, 0)) {
            String pkg = r.activityInfo.packageName;
            if (!keep.add(pkg)) continue;
            JSObject app = new JSObject();
            app.put("id", pkg);
            app.put("name", r.loadLabel(pm).toString());
            apps.put(app);
        }
        JSObject out = new JSObject();
        out.put("apps", apps);
        call.resolve(out);
    }
}
