package app.dailychapter;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.ConnectivityManager;
import android.net.LinkProperties;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.HashSet;
import java.util.Map;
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
        String dns = "";
        if (Build.VERSION.SDK_INT >= 28) {
            ConnectivityManager net = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
            LinkProperties link = net.getLinkProperties(net.getActiveNetwork());
            if (link != null && link.getPrivateDnsServerName() != null) dns = link.getPrivateDnsServerName();
        }
        out.put("dns", dns);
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
    public void saveStudy(PluginCall call) {
        BlockConfig.prefs(getContext()).edit().putString("study", call.getString("study", "")).apply();
        call.resolve();
    }

    /** Halaman DNS pribadi tidak punya pintu resmi; bila tidak ada, buka setelan jaringan. */
    @PluginMethod
    public void openDnsSettings(PluginCall call) {
        try {
            getContext().startActivity(new Intent("android.settings.PRIVATE_DNS_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception e) {
            getContext().startActivity(new Intent(Settings.ACTION_WIRELESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        }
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
    public void usage(PluginCall call) {
        JSObject out = new JSObject();
        boolean granted = Usage.granted(getContext());
        JSArray apps = new JSArray();
        long total = 0;
        if (granted) {
            PackageManager pm = getContext().getPackageManager();
            Map<String, Long> today = Usage.today(getContext());
            total = Usage.sum(today);
            for (Map.Entry<String, Long> e : today.entrySet()) {
                JSObject app = new JSObject();
                try {
                    app.put("name", pm.getApplicationLabel(pm.getApplicationInfo(e.getKey(), 0)).toString());
                } catch (PackageManager.NameNotFoundException x) {
                    continue;
                }
                app.put("id", e.getKey());
                app.put("ms", e.getValue().longValue());
                apps.put(app);
            }
        }
        out.put("granted", granted);
        out.put("total", total);
        out.put("apps", apps);
        out.put("videos", Usage.videos(getContext()));
        call.resolve(out);
    }

    @PluginMethod
    public void openUsageSettings(PluginCall call) {
        getContext().startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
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
