package app.dailychapter;

import java.util.Locale;

/** Aturan murni (tanpa Android) agar mudah diperiksa. */
final class BlockRules {
    private static final String[] ADULT = { "porn", "xxx", "bokep", "xvideos", "xnxx", "xhamster", "hentai", "redtube", "bugil", "nsfw", "rule34",
        "spankbang", "chaturbate", "stripchat", "onlyfans", "fansly", "nudes", "livejasmin", "bongacams", "javhd", "missav", "thisvid", "brazzers" };

    /** Kata pencarian dewasa; harus utuh agar "java" atau "bertelanjang kaki" tidak kena. */
    private static final String[] ADULT_WORDS = { "porn", "porno", "bokep", "xxx", "hentai", "bugil", "telanjang", "ngentot", "nude", "nudes", "naked", "jav", "colmek", "coli" };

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

    /** Isi bilah alamat yang berupa pencarian (bukan judul artikel biasa). */
    static boolean adultSearch(String text) {
        if (text == null) return false;
        String s = text.trim().toLowerCase(Locale.ROOT);
        int q = Math.max(s.indexOf("?q="), s.indexOf("&q="));
        if (q >= 0) {
            s = s.substring(q + 3);
            int end = s.indexOf('&');
            if (end >= 0) s = s.substring(0, end);
        } else if (s.indexOf(' ') < 0 && (s.indexOf('.') >= 0 || s.indexOf('/') >= 0)) {
            return false;
        }
        for (String token : s.replace("%20", " ").split("[^a-z]+"))
            for (String word : ADULT_WORDS) if (token.equals(word)) return true;
        return false;
    }

    /** Jam dalam menit sejak tengah malam; rentang boleh melewati tengah malam. */
    static boolean inWindow(int now, int from, int to) {
        if (from < 0 || to < 0 || from == to) return true;
        return from < to ? now >= from && now < to : now >= from || now < to;
    }
}
