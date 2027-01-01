package app.dailychapter;

import android.animation.ObjectAnimator;
import android.animation.PropertyValuesHolder;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextClock;
import android.widget.TextView;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Layar pengingat yang menutupi aplikasi lain sampai pengguna memilih. */
public class AlarmActivity extends Activity {
    private static final int NAVY = Color.rgb(34, 27, 51);
    private static final int ORANGE = Color.rgb(255, 122, 61);

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
            | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        show(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        show(intent);
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private TextView text(String value, int size, int color) {
        TextView t = new TextView(this);
        t.setText(value);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, dp(8), 0, dp(8));
        return t;
    }

    private Button button(String label, int background, int color, Runnable action) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(17);
        b.setTextColor(color);
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(background);
        shape.setCornerRadius(dp(30));
        b.setBackground(shape);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(58));
        p.topMargin = dp(12);
        b.setLayoutParams(p);
        b.setOnClickListener(v -> {
            action.run();
            finish();
        });
        return b;
    }

    private void show(Intent intent) {
        JSONObject parsed;
        try {
            parsed = new JSONObject(String.valueOf(intent.getStringExtra("alarm")));
        } catch (JSONException e) {
            finish();
            return;
        }
        final JSONObject alarm = parsed;
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setPadding(dp(32), dp(32), dp(32), dp(32));
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] {NAVY, Color.rgb(92, 52, 72)}));

        ImageView icon = new ImageView(this);
        icon.setImageResource(getApplicationInfo().icon);
        root.addView(icon, new LinearLayout.LayoutParams(dp(112), dp(112)));
        ObjectAnimator pulse = ObjectAnimator.ofPropertyValuesHolder(icon,
            PropertyValuesHolder.ofFloat("scaleX", 1f, 1.14f), PropertyValuesHolder.ofFloat("scaleY", 1f, 1.14f));
        pulse.setDuration(700);
        pulse.setRepeatCount(ObjectAnimator.INFINITE);
        pulse.setRepeatMode(ObjectAnimator.REVERSE);
        pulse.start();

        TextClock clock = new TextClock(this);
        clock.setFormat24Hour("HH:mm");
        clock.setFormat12Hour("HH:mm");
        clock.setTextSize(52);
        clock.setTextColor(Color.WHITE);
        clock.setGravity(Gravity.CENTER);
        root.addView(clock);
        root.addView(text("Waktunya", 18, Color.rgb(255, 196, 140)));
        root.addView(text(alarm.optString("title"), 30, Color.WHITE));
        root.addView(text(alarm.optString("body"), 16, Color.rgb(220, 214, 232)));

        final String habit = alarm.optString("habitId");
        if (!habit.isEmpty()) root.addView(button("Sudah dikerjakan", ORANGE, NAVY, () -> {
            done(habit);
            dismiss(alarm);
        }));
        root.addView(button("Ingatkan 10 menit lagi", Color.argb(60, 255, 255, 255), Color.WHITE,
            () -> {
                Alarms.set(this, Alarms.SNOOZE, System.currentTimeMillis() + 600_000, alarm);
                dismiss(alarm);
            }));
        root.addView(button("Tutup", Color.TRANSPARENT, Color.rgb(220, 214, 232), () -> {}));
        setContentView(root);
    }

    private void dismiss(JSONObject alarm) {
        getSystemService(NotificationManager.class).cancel(AlarmReceiver.id(alarm));
    }

    private void done(String habit) {
        try {
            JSONArray list = new JSONArray(Alarms.prefs(this).getString("done", "[]"));
            list.put(new JSONObject().put("habitId", habit)
                .put("date", new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date())));
            Alarms.prefs(this).edit().putString("done", list.toString()).apply();
        } catch (JSONException ignored) {
            // daftar rusak: kebiasaan bisa dicentang dari aplikasi
        }
    }

    /** Tombol kembali tidak menutup; pilih salah satu tombol. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {}
}
