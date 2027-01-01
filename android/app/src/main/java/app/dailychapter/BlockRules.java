package app.dailychapter;

import java.util.Locale;

/** Aturan murni (tanpa Android) agar mudah diperiksa. */
final class BlockRules {
    private static final String[] ADULT = { "porn", "xxx", "bokep", "xvideos", "xnxx", "xhamster", "hentai", "redtube", "bugil", "nsfw", "rule34",
        "spankbang", "chaturbate", "stripchat", "onlyfans", "fansly", "nudes", "livejasmin", "bongacams", "javhd", "missav", "thisvid", "brazzers", "youporn", "tube8", "beeg.com", "thothub", "hanime", "javgg", "javlibrary", "indoxxx", "simontok", "memek", "ngentot" };

    /** Kata pencarian dewasa; harus utuh agar "java" atau "bertelanjang kaki" tidak kena. */
    private static final String[] ADULT_WORDS = { "porn", "porno", "bokep", "xxx", "hentai", "bugil", "telanjang", "ngentot", "nude", "nudes", "naked", "jav", "colmek", "coli" };

    private static final String[] GAMBLING = { "slot", "judi", "togel", "gacor", "casino", "maxwin", "sbobet", "pragmatic", "mahjongways", "pokerqq", "poker88", "dominoqq", "domino99",
        "bandarq", "1xbet", "bet365", "idnplay", "idnslot", "toto4d", "4dtoto", "stake.com", "w88", "dewapoker", "agenbola" };

    /** Kata yang hampir selalu dipakai halaman porno; satu dua kata saja bisa muncul di berita biasa. */
    private static final String[] ADULT_PAGE = { "bokep", "porn", "porno", "xxx", "ngentot", "bugil", "memek", "kontol", "colmek", "hentai", "jav", "milf", "blowjob", "creampie", "sange" };
    private static final String[] GAMBLING_PAGE = { "slot gacor", "maxwin", "scatter hitam", "slot88", "slot online", "situs slot", "daftar slot", "link alternatif", "anti rungkad",
        "deposit pulsa", "toto macau", "togel", "bonus new member", "rtp live", "sbobet", "mahjong ways", "gates of olympus" };

    /** "adult" atau "gambling" bila isi halaman jelas-jelas begitu; null bila tidak. */
    static String pageKind(String text, boolean adult, boolean gambling) {
        String s = text.toLowerCase(Locale.ROOT);
        if (adult) {
            java.util.Set<String> seen = new java.util.HashSet<>(java.util.Arrays.asList(s.split("[^a-z]+")));
            int n = 0;
            for (String word : ADULT_PAGE) if (seen.contains(word)) n++;
            if (n >= 3) return "adult";
        }
        if (gambling) {
            int n = 0;
            for (String word : GAMBLING_PAGE) if (s.contains(word)) n++;
            if (n >= 4) return "gambling";
        }
        return null;
    }

    /** Pencarian judi. "cara berhenti judi online" tetap boleh. */
    static boolean gamblingSearch(String text) {
        if (text == null) return false;
        String s = text.toLowerCase(Locale.ROOT).replace('+', ' ').replace("%20", " ");
        if (s.indexOf(' ') < 0 && s.indexOf("q=") < 0) return false;
        if (s.contains("berhenti") || s.contains("bahaya") || s.contains("blokir")) return false;
        for (String word : new String[] { "gacor", "maxwin", "sbobet", "togel", "slot88", "situs slot", "link slot", "daftar slot" }) if (s.contains(word)) return true;
        return false;
    }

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
