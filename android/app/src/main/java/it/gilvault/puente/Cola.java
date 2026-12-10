package it.gilvault.puente;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Cola de notificaciones pendientes de enviar al script de Google.
 * Se guarda en el teléfono: si no hay conexión, nada se pierde y se reintenta después.
 */
final class Cola {
    private static final int MAXIMO = 300;
    private static final ExecutorService HILO = Executors.newSingleThreadExecutor();

    private Cola() { }

    static synchronized void agregar(Context c, String app, String titulo, String texto, long cuando) {
        try {
            JSONArray cola = leer(c);
            JSONObject o = new JSONObject();
            o.put("app", app); o.put("titulo", titulo); o.put("texto", texto); o.put("cuando", cuando);
            cola.put(o);
            while (cola.length() > MAXIMO) cola.remove(0);
            guardar(c, cola);
        } catch (Exception ignorado) { }
    }

    static synchronized int pendientes(Context c) { return leer(c).length(); }

    /** Envía en segundo plano todo lo pendiente. */
    static void enviarPendientes(Context c) {
        final Context app = c.getApplicationContext();
        HILO.execute(() -> vaciar(app));
    }

    /** Envía lo pendiente en este hilo; devuelve el último código HTTP (o -1 si falló la conexión). */
    static int vaciar(Context c) {
        int ultimo = 0;
        while (true) {
            JSONObject siguiente;
            synchronized (Cola.class) {
                JSONArray cola = leer(c);
                if (cola.length() == 0) return ultimo;
                siguiente = cola.optJSONObject(0);
            }
            int codigo = enviar(c, siguiente);
            ultimo = codigo;
            registrarResultado(c, codigo);
            if (codigo < 200 || codigo >= 400) return codigo;   // sin conexión o error: se reintenta más tarde
            synchronized (Cola.class) {
                JSONArray cola = leer(c);
                if (cola.length() > 0) cola.remove(0);
                guardar(c, cola);
            }
        }
    }

    private static int enviar(Context c, JSONObject o) {
        String base = Ajustes.url(c), token = Ajustes.token(c);
        if (base.isEmpty() || token.isEmpty() || o == null) return -2;
        HttpURLConnection con = null;
        try {
            String q = "token=" + cod(token) + "&accion=notificacion"
                    + "&titulo=" + cod(o.optString("titulo")) + "&texto=" + cod(o.optString("texto"))
                    + "&app=" + cod(o.optString("app")) + "&cuando=" + o.optLong("cuando");
            con = (HttpURLConnection) new URL(base + (base.contains("?") ? "&" : "?") + q).openConnection();
            con.setRequestMethod("POST");
            con.setInstanceFollowRedirects(false);   // Apps Script responde 302: el gasto ya quedó guardado
            con.setConnectTimeout(20000);
            con.setReadTimeout(30000);
            con.setDoOutput(true);
            con.setFixedLengthStreamingMode(0);
            con.getOutputStream().close();
            int codigo = con.getResponseCode();
            try (InputStream in = codigo < 400 ? con.getInputStream() : con.getErrorStream()) {
                if (in != null) while (in.read() != -1) { /* descartar */ }
            } catch (Exception ignorado) { }
            return codigo;
        } catch (Exception e) {
            return -1;
        } finally {
            if (con != null) con.disconnect();
        }
    }

    private static String cod(String s) {
        try { return URLEncoder.encode(s == null ? "" : s, StandardCharsets.UTF_8.name()); }
        catch (Exception e) { return ""; }
    }

    private static void registrarResultado(Context c, int codigo) {
        Ajustes.prefs(c).edit().putLong("ultimo_envio", System.currentTimeMillis()).putInt("ultimo_codigo", codigo).apply();
    }

    private static JSONArray leer(Context c) {
        try { return new JSONArray(Ajustes.prefs(c).getString("cola", "[]")); }
        catch (Exception e) { return new JSONArray(); }
    }

    private static void guardar(Context c, JSONArray cola) {
        SharedPreferences.Editor ed = Ajustes.prefs(c).edit();
        ed.putString("cola", cola.toString()).apply();
    }
}
