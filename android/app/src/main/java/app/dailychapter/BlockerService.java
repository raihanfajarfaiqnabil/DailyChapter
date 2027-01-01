package app.dailychapter;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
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

    /** Browser tanpa bilah alamat yang dikenal; isinya tetap diperiksa. */
    private static final java.util.Set<String> OTHER_BROWSERS = new java.util.HashSet<>(java.util.Arrays.asList(
        "com.opera.mini.native", "com.UCMobile.intl", "mark.via.gp", "mark.via", "com.microsoft.bing", "com.yandex.browser", "com.heytap.browser",
        "com.android.browser", "com.vivo.browser", "com.transsion.phoenix", "com.phoenix.browser", "acr.browser.lightning"));
    private long scannedAt;

    private String raw = "";
    private String studySaved = "";
    private Study study = Study.parse("");
    private BlockConfig config = new BlockConfig();
    private long lastBlock;
    private long lastVideo, checkedAt;
    private int lastIndex = -1;
    private boolean overTime;
    private final Handler handler = new Handler(Looper.getMainLooper());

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
        String studyRaw = BlockConfig.prefs(this).getString("study", "");
        if (!studyRaw.equals(studySaved)) {
            studySaved = studyRaw;
            study = Study.parse(studyRaw);
        }
        boolean studying = study.active();
        boolean over = overTimeLimit();
        boolean active = over || config.active();
        boolean filtering = config.adult || config.gambling;
        if (!studying && !active && !filtering) return;

        AccessibilityNodeInfo root = getRootInActiveWindow();
        boolean known = root != null && root.getPackageName() != null;
        // Abaikan jendela kecil dari aplikasi lain yang tidak sedang di depan.
        if (known && !pkg.equals(root.getPackageName().toString())) return;
        // Saat jendela depan tidak terbaca, hanya percaya pada pergantian jendela.
        if (!known && event.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;

        if (studying && study.blocks(this, pkg)) {
            block(pkg, null, false, true, null);
            return;
        }
        if (!active && !filtering) return;

        if (active && config.apps.contains(pkg)) {
            block(pkg, null, over);
            return;
        }

        String bar = BARS.get(pkg);
        if (root == null) return;
        long at = SystemClock.elapsedRealtime();
        // Situs dengan alamat acak tetap ketahuan dari isi halamannya.
        if (filtering && (bar != null || OTHER_BROWSERS.contains(pkg)) && at > BlockedActivity.graceUntil && at - scannedAt > 1500) {
            scannedAt = at;
            String kind = BlockRules.pageKind(pageText(root), config.adult, config.gambling);
            if (kind != null) {
                block(pkg, "Halaman ini", over, false, kind);
                return;
            }
        }
        if (bar == null) return;
        List<AccessibilityNodeInfo> nodes = root.findAccessibilityNodeInfosByViewId(bar);
        if (nodes == null || nodes.isEmpty()) return;
        AccessibilityNodeInfo node = nodes.get(0);
        // Jangan bereaksi saat pengguna masih mengetik.
        if (node.isFocused() || node.getText() == null) return;
        if (SystemClock.elapsedRealtime() <= BlockedActivity.graceUntil) return;
        String text = node.getText().toString();
        String host = BlockRules.host(text);
        if (config.adult && ((host != null && BlockRules.adult(host)) || BlockRules.adultSearch(text)))
            block(pkg, host != null ? host : "Pencarian ini", over, false, "adult");
        else if (config.gambling && ((host != null && BlockRules.gambling(host)) || BlockRules.gamblingSearch(text)))
            block(pkg, host != null ? host : "Pencarian ini", over, false, "gambling");
        else if (host != null && active && config.blocksSite(host)) block(pkg, host, over);
    }

    /** Teks yang terlihat di layar, dibatasi agar ringan. Dipakai sesaat, tidak disimpan. */
    private static String pageText(AccessibilityNodeInfo root) {
        StringBuilder out = new StringBuilder();
        java.util.ArrayDeque<AccessibilityNodeInfo> queue = new java.util.ArrayDeque<>();
        queue.add(root);
        for (int seen = 0; !queue.isEmpty() && seen < 300 && out.length() < 8000; seen++) {
            AccessibilityNodeInfo node = queue.poll();
            if (node.getText() != null) out.append(node.getText()).append(' ');
            if (node.getContentDescription() != null) out.append(node.getContentDescription()).append(' ');
            for (int i = 0; i < node.getChildCount(); i++) {
                AccessibilityNodeInfo child = node.getChild(i);
                if (child != null && child.isVisibleToUser()) queue.add(child);
            }
        }
        return out.toString();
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
        block(pkg, site, limit, false, null);
    }

    private void block(String pkg, String site, boolean limit, boolean studying, String reason) {
        long now = SystemClock.elapsedRealtime();
        if (now - lastBlock < 1200) return;
        lastBlock = now;
        // Tidak menekan Home lebih dulu: Android menunda layar baru sampai 5 detik setelah Home.
        startActivity(new Intent(this, BlockedActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK)
            .putExtra("pkg", pkg)
            .putExtra("site", site)
            .putExtra("limit", limit)
            .putExtra("study", studying)
            .putExtra("reason", reason));
        // Sebagian HP menolak layar dari latar belakang; kalau tidak muncul, kembali ke layar utama.
        handler.postDelayed(() -> {
            if (BlockedActivity.shownAt < now) performGlobalAction(GLOBAL_ACTION_HOME);
        }, 900);
    }

    @Override
    public void onInterrupt() {}
}
