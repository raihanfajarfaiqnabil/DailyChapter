package app.dailychapter;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Melihat aplikasi yang dibuka dan alamat di browser, lalu menutup yang diblokir pengguna. */
public class BlockerService extends AccessibilityService {
    private static final Map<String, String> BARS = new HashMap<>();
    static {
        for (String p : new String[] { "com.android.chrome", "com.chrome.beta", "com.chrome.dev", "com.brave.browser", "com.microsoft.emmx", "com.vivaldi.browser", "com.kiwibrowser.browser" })
            BARS.put(p, p + ":id/url_bar");
        BARS.put("com.sec.android.app.sbrowser", "com.sec.android.app.sbrowser:id/location_bar_edit_text");
        BARS.put("org.mozilla.firefox", "org.mozilla.firefox:id/mozac_browser_toolbar_url_view");
        BARS.put("com.opera.browser", "com.opera.browser:id/url_field");
        BARS.put("com.mi.globalbrowser", "com.mi.globalbrowser:id/url");
        BARS.put("com.duckduckgo.mobile.android", "com.duckduckgo.mobile.android:id/omnibarTextInput");
    }

    private String raw = "";
    private BlockConfig config = new BlockConfig();
    private long lastBlock;

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        CharSequence name = event.getPackageName();
        if (name == null) return;
        String pkg = name.toString();
        if (pkg.equals(getPackageName())) return;

        String saved = BlockConfig.prefs(this).getString("config", "");
        if (!saved.equals(raw)) {
            raw = saved;
            config = BlockConfig.parse(saved);
        }
        if (!config.active()) return;

        AccessibilityNodeInfo root = getRootInActiveWindow();
        // Abaikan jendela kecil dari aplikasi lain yang tidak sedang di depan.
        if (root != null && root.getPackageName() != null && !pkg.equals(root.getPackageName().toString())) return;

        if (event.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && config.apps.contains(pkg)) {
            block(pkg, null);
            return;
        }

        String bar = BARS.get(pkg);
        if (bar == null || root == null) return;
        List<AccessibilityNodeInfo> nodes = root.findAccessibilityNodeInfosByViewId(bar);
        if (nodes == null || nodes.isEmpty()) return;
        AccessibilityNodeInfo node = nodes.get(0);
        // Jangan bereaksi saat pengguna masih mengetik.
        if (node.isFocused() || node.getText() == null) return;
        String host = BlockRules.host(node.getText().toString());
        if (host != null && config.blocksSite(host)) block(pkg, host);
    }

    private void block(String pkg, String site) {
        long now = SystemClock.elapsedRealtime();
        if (now - lastBlock < 1200) return;
        lastBlock = now;
        performGlobalAction(GLOBAL_ACTION_HOME);
        startActivity(new Intent(this, BlockedActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK)
            .putExtra("pkg", pkg)
            .putExtra("site", site));
    }

    @Override
    public void onInterrupt() {}
}
