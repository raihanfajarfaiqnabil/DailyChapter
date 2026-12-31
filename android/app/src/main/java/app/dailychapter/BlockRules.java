package app.dailychapter;

import java.util.Locale;

/** Aturan murni (tanpa Android) agar mudah diperiksa. */
final class BlockRules {
    private static final String[] ADULT = { "porn", "xxx", "bokep", "xvideos", "xnxx", "xhamster", "hentai", "redtube" };

    private static final String[] GAMBLING = { "slot", "judi", "togel", "gacor", "casino", "maxwin", "sbobet" };

    private BlockRules() {}

    static boolean gambling(String host) {
        for (String word : GAMBLING) if (host.contains(word)) return true;
        return false;
    }

    /** Nama host dari isi bilah alamat; null bila itu kata pencarian. */
    static String host(String text) {
        if (text == null) return null;
        String s = text.trim().toLowerCase(Locale.ROOT);
        if (s.isEmpty() || s.indexOf(' ') >= 0) return null;
        int scheme = s.indexOf("://");
        if (scheme >= 0) s = s.substring(scheme + 3);
        for (char c : new char[] { '/', '?', '#', ':' }) {
            int i = s.indexOf(c);
            if (i >= 0) s = s.substring(0, i);
        }
        if (s.startsWith("www.")) s = s.substring(4);
        return s.indexOf('.') > 0 ? s : null;
    }

    static boolean siteMatches(String host, String domain) {
        return host.equals(domain) || host.endsWith("." + domain);
    }

    static boolean adult(String host) {
        for (String word : ADULT) if (host.contains(word)) return true;
        return false;
    }

    /** Jam dalam menit sejak tengah malam; rentang boleh melewati tengah malam. */
    static boolean inWindow(int now, int from, int to) {
        if (from < 0 || to < 0 || from == to) return true;
        return from < to ? now >= from && now < to : now >= from || now < to;
    }
}
