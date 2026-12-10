package it.gilvault.puente;

import android.content.Context;
import android.content.SharedPreferences;

import java.util.HashSet;
import java.util.Set;

/** Configuración guardada en el teléfono: URL del script, token y apps que se escuchan. */
final class Ajustes {
    /** Apps conocidas: Intesa Sanpaolo Mobile y Satispay. BBVA se añade desde la lista de recientes. */
    static final String APPS_POR_DEFECTO = "com.latuabancaperandroid\ncom.satispay.customer";

    private Ajustes() { }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("gilvault", Context.MODE_PRIVATE);
    }

    static String url(Context c) { return prefs(c).getString("url", "").trim(); }
    static String token(Context c) { return prefs(c).getString("token", "").trim(); }
    static String appsTexto(Context c) { return prefs(c).getString("apps", APPS_POR_DEFECTO); }

    static Set<String> apps(Context c) {
        Set<String> s = new HashSet<>();
        for (String l : appsTexto(c).split("[\\s,;]+")) {
            if (!l.trim().isEmpty()) s.add(l.trim());
        }
        return s;
    }

    static void guardar(Context c, String url, String token, String apps) {
        prefs(c).edit().putString("url", url.trim()).putString("token", token.trim()).putString("apps", apps.trim()).apply();
    }
}
