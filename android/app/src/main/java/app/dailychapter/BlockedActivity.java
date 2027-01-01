package app.dailychapter;

import android.animation.ObjectAnimator;
import android.animation.ValueAnimator;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Layar pengganti saat aplikasi atau situs diblokir. */
public class BlockedActivity extends Activity {
    /** Kapan layar ini terakhir tampil, dan jeda agar halaman aman sempat terbuka. */
    static volatile long shownAt, graceUntil;

    @Override
    protected void onResume() {
        super.onResume();
        shownAt = SystemClock.elapsedRealtime();
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        String site = getIntent().getStringExtra("site");
        String browser = getIntent().getStringExtra("pkg");

        boolean study = getIntent().getBooleanExtra("study", false);
        boolean limit = getIntent().getBooleanExtra("limit", false);
        String reason = getIntent().getStringExtra("reason");
        String title, line;
        if ("adult".equals(reason)) {
            title = "Eits, tutup mata dulu!";
            line = pick("Jaga pandangan, jaga hati. Kamu lebih keren dari itu.", "Tarik napas, baca istighfar, lalu taruh HP sebentar.", "Dorongannya lewat kok. Wudhu dulu yuk.");
        } else if ("gambling".equals(reason)) {
            title = "Dompetmu teriak minta tolong";
            line = pick("Bandar tidak pernah rugi. Uangmu lebih aman di tabungan.", "Satu putaran lagi itu jebakan. Tutup, yuk.");
        } else if (study) {
            title = "Sst, lagi jam belajar";
            line = pick("HP-nya istirahat dulu, otaknya yang kerja.", "Sebentar lagi selesai. Semangat!");
        } else if (limit) {
            title = "Jatah hari ini sudah habis";
            line = pick("Matamu juga butuh libur. Lanjut besok ya.", "Saatnya hidup di dunia nyata dulu.");
        } else {
            title = "Hayo, mau ke mana?";
            line = pick("Katanya mau fokus. Aku lihat loh.", "Nanti saja scroll-nya, selesaikan dulu yang penting.", "Kerjakan satu hal kecil dulu, yuk.");
        }

        float dp = getResources().getDisplayMetrics().density;
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] { Color.rgb(74, 54, 112), Color.rgb(34, 26, 46) }));
        int pad = (int) (28 * dp);
        box.setPadding(pad, pad, pad, pad);

        Mascot mascot = new Mascot(this);
        box.addView(mascot, new LinearLayout.LayoutParams((int) (190 * dp), (int) (190 * dp)));
        ObjectAnimator bob = ObjectAnimator.ofFloat(mascot, View.TRANSLATION_Y, 0, -12 * dp);
        bob.setDuration(900);
        bob.setRepeatCount(ValueAnimator.INFINITE);
        bob.setRepeatMode(ValueAnimator.REVERSE);
        bob.start();

        box.addView(text(title, 26, Color.WHITE, pad / 2));
        box.addView(text(line, 17, Color.rgb(255, 224, 189), pad / 3));
        box.addView(text((site != null ? site : "Aplikasi ini") + " sedang diblokir DailyChapter.", 13, Color.rgb(190, 180, 210), pad));

        box.addView(button("Oke, kembali", Color.rgb(255, 122, 61), Color.WHITE, v -> goHome()), wide(dp));

        if (site != null && browser != null) {
            box.addView(button("Buka halaman aman", Color.argb(40, 255, 255, 255), Color.WHITE, v -> {
                try {
                    graceUntil = SystemClock.elapsedRealtime() + 4000;
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://dailychapter.vercel.app/blokir.html"))
                        .setPackage(browser).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                    finish();
                } catch (Exception e) {
                    goHome();
                }
            }), wide(dp));
        }
        setContentView(box);
    }

    private static String pick(String... options) {
        return options[(int) (Math.random() * options.length)];
    }

    private Button button(String label, int fill, int color, View.OnClickListener run) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextColor(color);
        b.setTextSize(16);
        GradientDrawable round = new GradientDrawable();
        round.setColor(fill);
        round.setCornerRadius(28 * getResources().getDisplayMetrics().density);
        b.setBackground(round);
        b.setOnClickListener(run);
        return b;
    }

    private static LinearLayout.LayoutParams wide(float dp) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, (int) (52 * dp));
        p.topMargin = (int) (12 * dp);
        return p;
    }

    /** Si Bab: buku kalender kecil yang menutup mata. Digambar di kanvas 200 x 200. */
    private static final class Mascot extends View {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);

        Mascot(Context context) {
            super(context);
        }

        @Override
        protected void onDraw(Canvas c) {
            float k = getWidth() / 200f;
            c.scale(k, k);
            fill(Color.rgb(255, 248, 238));
            c.drawRoundRect(new RectF(30, 36, 170, 180), 34, 34, paint);
            fill(Color.rgb(255, 122, 61));
            c.drawRoundRect(new RectF(30, 36, 170, 82), 34, 34, paint);
            c.drawRect(30, 62, 170, 82, paint);
            fill(Color.rgb(255, 214, 170));
            c.drawRoundRect(new RectF(62, 20, 76, 52), 7, 7, paint);
            c.drawRoundRect(new RectF(124, 20, 138, 52), 7, 7, paint);
            // Mata terpejam senang.
            line(Color.rgb(34, 26, 46), 6);
            c.drawArc(new RectF(60, 100, 88, 124), 200, 140, false, paint);
            c.drawArc(new RectF(112, 100, 140, 124), 200, 140, false, paint);
            c.drawArc(new RectF(86, 124, 114, 148), 20, 140, false, paint);
            fill(Color.argb(130, 255, 140, 150));
            c.drawOval(new RectF(48, 124, 72, 138), paint);
            c.drawOval(new RectF(128, 124, 152, 138), paint);
            // Dua tangan mungil.
            fill(Color.rgb(255, 214, 170));
            c.drawCircle(30, 140, 16, paint);
            c.drawCircle(170, 112, 16, paint);
        }

        private void fill(int color) {
            paint.setStyle(Paint.Style.FILL);
            paint.setColor(color);
        }

        private void line(int color, float width) {
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeCap(Paint.Cap.ROUND);
            paint.setStrokeWidth(width);
            paint.setColor(color);
        }
    }
    private TextView text(String value, int size, int color, int below) {
        TextView t = new TextView(this);
        t.setText(value);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, 0, 0, below);
        return t;
    }

    private void goHome() {
        startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finish();
    }

    @Override
    public void onBackPressed() {
        goHome();
    }
}
