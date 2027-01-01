package app.dailychapter;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import org.json.JSONException;
import org.json.JSONObject;

public class AlarmReceiver extends BroadcastReceiver {
    /** Nama baru: suara kanal Android tidak bisa diubah setelah dibuat. */
    static final String CHANNEL = "layar-senyap";

    /** Satu notifikasi per kegiatan, agar pengingat lain tidak saling menimpa. */
    static int id(JSONObject alarm) {
        return alarm.optString("title").hashCode();
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
            Alarms.restore(context);
            return;
        }
        String raw = intent.getStringExtra("alarm");
        if (raw == null) return;
        JSONObject alarm;
        try {
            alarm = new JSONObject(raw);
        } catch (JSONException e) {
            return;
        }
        Intent screen = new Intent(context, AlarmActivity.class)
            .putExtra("alarm", raw)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent open = PendingIntent.getActivity(context, id(alarm), screen, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationManager manager = context.getSystemService(NotificationManager.class);
        Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Pengingat layar penuh", NotificationManager.IMPORTANCE_HIGH);
            channel.setSound(Uri.parse("android.resource://" + context.getPackageName() + "/raw/alarm"),
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
            channel.enableVibration(true);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            manager.createNotificationChannel(channel);
            manager.deleteNotificationChannel("layar"); // kanal lama memakai volume alarm dan tetap bunyi saat senyap
            builder = new Notification.Builder(context, CHANNEL);
        } else {
            builder = new Notification.Builder(context).setPriority(Notification.PRIORITY_MAX).setDefaults(Notification.DEFAULT_ALL);
        }
        // Tetap ada di panel notifikasi sampai dikerjakan, ditunda, atau digeser pengguna.
        manager.notify(id(alarm), builder
            .setSmallIcon(context.getApplicationInfo().icon)
            .setContentTitle(alarm.optString("title"))
            .setContentText(alarm.optString("body"))
            .setCategory(Notification.CATEGORY_REMINDER)
            .setContentIntent(open)
            .setFullScreenIntent(open, true)
            .setAutoCancel(false)
            .build());

        // Saat HP sedang dipakai, Android hanya menampilkan notifikasi; izin ini membuka layarnya langsung.
        if (Build.VERSION.SDK_INT < 29 || Settings.canDrawOverlays(context)) context.startActivity(screen);
    }
}
