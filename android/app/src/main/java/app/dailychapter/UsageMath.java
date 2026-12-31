package app.dailychapter;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/** Menjumlahkan waktu di depan layar per aplikasi dari urutan kejadian. Tanpa Android agar bisa diuji. */
final class UsageMath {
    private final Map<String, Long> total = new HashMap<>();
    private final Set<String> seen = new HashSet<>();
    private final long dayStart;
    private String current;
    private long since;

    UsageMath(long dayStart) {
        this.dayStart = dayStart;
    }

    void resume(String pkg, long t) {
        close(t);
        seen.add(pkg);
        current = pkg;
        since = t;
    }

    void pause(String pkg, long t) {
        if (pkg.equals(current)) close(t);
        // Sudah terbuka sejak sebelum tengah malam.
        else if (current == null && !seen.contains(pkg) && total.isEmpty()) add(pkg, t - dayStart);
        seen.add(pkg);
    }

    void screenOff(long t) {
        close(t);
    }

    Map<String, Long> finish(long now) {
        close(now);
        return total;
    }

    private void close(long t) {
        if (current != null) add(current, t - since);
        current = null;
    }

    private void add(String pkg, long ms) {
        if (ms > 0) total.put(pkg, (total.containsKey(pkg) ? total.get(pkg) : 0L) + ms);
    }
}
