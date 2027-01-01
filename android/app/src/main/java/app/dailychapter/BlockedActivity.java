package app.dailychapter;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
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

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(Color.rgb(34, 26, 46));
        int pad = (int) (28 * getResources().getDisplayMetrics().density);
        box.setPadding(pad, pad, pad, pad);

        box.addView(text(getIntent().getBooleanExtra("study", false) ? "Waktunya belajar" : getIntent().getBooleanExtra("limit", false) ? "Batas hari ini habis" : "Waktunya fokus", 28, Color.WHITE, pad / 2));
        box.addView(text((site != null ? site : "Aplikasi ini") + " sedang kamu blokir di DailyChapter.", 16, Color.rgb(200, 190, 215), pad));

        Button home = new Button(this);
        home.setText("Kembali ke layar utama");
        home.setOnClickListener(v -> goHome());
        box.addView(home);

        if (site != null && browser != null) {
            Button safe = new Button(this);
            safe.setText("Buka halaman aman di browser");
            safe.setOnClickListener(v -> {
                try {
                    graceUntil = SystemClock.elapsedRealtime() + 4000;
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://dailychapter.vercel.app/blokir.html"))
                        .setPackage(browser).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                    finish();
                } catch (Exception e) {
                    goHome();
                }
            });
            box.addView(safe);
        }
        setContentView(box);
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
