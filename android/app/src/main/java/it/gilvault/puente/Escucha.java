package it.gilvault.puente;

import android.app.Notification;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONObject;

/** Recibe las notificaciones del teléfono y encola las de las apps elegidas. */
public class Escucha extends NotificationListenerService {

    @Override
    public void onListenerConnected() {
        Reintento.programar(this);
        Cola.enviarPendientes(this);
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            procesar(sbn);
        } catch (Throwable e) {
            Aplicacion.anotarFallo(this, "leer notificación", e);
        }
    }

    private void procesar(StatusBarNotification sbn) {
        if (sbn == null || sbn.getNotification() == null) return;
        String pkg = sbn.getPackageName();
        if (getPackageName().equals(pkg)) return;
        anotarReciente(pkg);
        if (!Ajustes.apps(this).contains(pkg)) return;
        Notification n = sbn.getNotification();
        if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;     // resumen de grupo: sin datos propios
        Bundle ex = n.extras;
        String titulo = texto(ex, Notification.EXTRA_TITLE);
        String cuerpo = texto(ex, Notification.EXTRA_BIG_TEXT);
        if (cuerpo.isEmpty()) cuerpo = texto(ex, Notification.EXTRA_TEXT);
        if (titulo.isEmpty() && cuerpo.isEmpty()) return;
        if (yaVisto(pkg + "|" + titulo + "|" + cuerpo)) return;           // la misma notificación actualizada
        Cola.agregar(this, pkg, titulo, cuerpo, sbn.getPostTime());
        Cola.enviarPendientes(this);
    }

    private static String texto(Bundle ex, String clave) {
        if (ex == null) return "";
        CharSequence cs = ex.getCharSequence(clave);
        return cs == null ? "" : cs.toString().trim();
    }

    /** Evita enviar dos veces la misma notificación en 10 minutos. */
    private boolean yaVisto(String clave) {
        SharedPreferences p = Ajustes.prefs(this);
        long ahora = System.currentTimeMillis();
        try {
            JSONObject vistos = new JSONObject(p.getString("vistos", "{}"));
            JSONObject limpios = new JSONObject();
            boolean visto = false;
            java.util.Iterator<String> it = vistos.keys();
            while (it.hasNext()) {
                String k = it.next(); long t = vistos.optLong(k);
                if (ahora - t < 10 * 60 * 1000L) { limpios.put(k, t); if (k.equals(String.valueOf(clave.hashCode()))) visto = true; }
            }
            if (!visto) limpios.put(String.valueOf(clave.hashCode()), ahora);
            p.edit().putString("vistos", limpios.toString()).apply();
            return visto;
        } catch (Exception e) {
            return false;
        }
    }

    /** Guarda qué apps notificaron hace poco (solo el nombre del paquete) para poder elegirlas en la pantalla. */
    private void anotarReciente(String pkg) {
        SharedPreferences p = Ajustes.prefs(this);
        try {
            JSONArray viejas = new JSONArray(p.getString("recientes", "[]"));
            JSONArray nuevas = new JSONArray();
            JSONObject yo = new JSONObject(); yo.put("pkg", pkg); yo.put("t", System.currentTimeMillis());
            nuevas.put(yo);
            for (int i = 0; i < viejas.length() && nuevas.length() < 15; i++) {
                JSONObject o = viejas.optJSONObject(i);
                if (o != null && !pkg.equals(o.optString("pkg"))) nuevas.put(o);
            }
            p.edit().putString("recientes", nuevas.toString()).apply();
        } catch (Exception ignorado) { }
    }
}
