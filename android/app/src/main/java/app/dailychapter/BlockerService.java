package app.dailychapter;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.content.SharedPreferences;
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
    private long lastVideo, checkedAt;
    private int lastIndex = -1;
    private boolean overTime;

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
        if (event.getEventType() == AccessibilityEvent.TYPE_VIEW_SCROLLED) {
            if (countVideo(pkg, event) && config.limitVideos > 0 && Usage.videos(this) > config.limitVideos) block(pkg, null, true);
            return;
        }
        Study study = Study.parse(BlockConfig.prefs(this).getString("study", ""));
        if (study.active()) {
            AccessibilityNodeInfo front = getRootInActiveWindow();
            boolean isFront = front == null || front.getPackageName() == null || pkg.equals(front.getPackageName().toString());
            if (isFront && study.blocks(this, pkg)) {
                block(pkg, null, false, true);
                return;
            }
        }
        boolean over = overTimeLimit();
        if (!over && !config.active()) return;

        AccessibilityNodeInfo root = getRootInActiveWindow();
        // Abaikan jendela kecil dari aplikasi lain yang tidak sedang di depan.
        if (root != null && root.getPackageName() != null && !pkg.equals(root.getPackageName().toString())) return;

        if (config.apps.contains(pkg) && (over || event.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED)) {
            block(pkg, null, over);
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
        if (host != null && config.blocksSite(host)) block(pkg, host, over);
    }

    /** Dihitung ulang paling sering tiap 30 detik agar ringan. */
    private boolean overTimeLimit() {
        if (config.limitMinutes <= 0) return false;
        long now = SystemClock.elapsedRealtime();
        if (checkedAt == 0 || now - checkedAt > 30_000) {
            checkedAt = now;
            overTime = Usage.granted(this) && Usage.sum(Usage.today(this)) >= config.limitMinutes * 60_000L;
        }
        return overTime;
    }

    /** Satu geseran video pendek. Perkiraan: susunan tiap aplikasi bisa berubah saat diperbarui. */
    private boolean countVideo(String pkg, AccessibilityEvent event) {
        boolean tiktok = pkg.equals("com.zhiliaoapp.musically") || pkg.equals("com.ss.android.ugc.trill");
        String marker = pkg.equals("com.instagram.android") ? "clips_viewer" : pkg.equals("com.google.android.youtube") ? "reel_" : null;
        if (tiktok) {
            CharSequence type = event.getClassName();
            if (type == null || !type.toString().contains("ViewPager")) return false;
        } else {
            if (marker == null) return false;
            AccessibilityNodeInfo source = event.getSource();
            if (source == null || source.getViewIdResourceName() == null || !source.getViewIdResourceName().contains(marker)) return false;
        }
        long now = SystemClock.elapsedRealtime();
        int index = event.getFromIndex();
        if (now - lastVideo < 700 || (index >= 0 && index == lastIndex)) return false;
        lastVideo = now;
        lastIndex = index;
        SharedPreferences prefs = BlockConfig.prefs(this);
        prefs.edit().putInt(Usage.videoKey(), Usage.videos(this) + 1).apply();
        return true;
    }

    private void block(String pkg, String site, boolean limit) {
        block(pkg, site, limit, false);
    }

    private void block(String pkg, String site, boolean limit, boolean studying) {
        long now = SystemClock.elapsedRealtime();
        if (now - lastBlock < 1200) return;
        lastBlock = now;
        performGlobalAction(GLOBAL_ACTION_HOME);
        startActivity(new Intent(this, BlockedActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK)
            .putExtra("pkg", pkg)
            .putExtra("site", site)
            .putExtra("limit", limit)
            .putExtra("study", studying));
    }

    @Override
    public void onInterrupt() {}
}
