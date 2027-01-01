package it.gilvault.puente;

import android.app.Application;
import android.os.Build;

import java.io.PrintWriter;
import java.io.StringWriter;

/**
 * Guarda cualquier error inesperado para mostrarlo en la pantalla la próxima vez que se abra la app.
 * Así se puede copiar y enviar sin necesitar una computadora ni herramientas de desarrollo.
 */
public class Aplicacion extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        final Thread.UncaughtExceptionHandler previo = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((hilo, error) -> {
            try {
                anotarFallo(this, hilo.getName(), error);
            } catch (Throwable ignorado) { }
            if (previo != null) previo.uncaughtException(hilo, error);
        });
    }

    static void anotarFallo(android.content.Context c, String donde, Throwable error) {
        StringWriter sw = new StringWriter();
        error.printStackTrace(new PrintWriter(sw));
        String texto = "GilVault Puente " + version(c) + " · Android " + Build.VERSION.RELEASE
                + " (API " + Build.VERSION.SDK_INT + ") · " + Build.MANUFACTURER + " " + Build.MODEL
                + "\nEn: " + donde + "\n" + sw;
        if (texto.length() > 6000) texto = texto.substring(0, 6000);
        // commit() (no apply()): la app está a punto de cerrarse y hay que escribirlo ya.
        Ajustes.prefs(c).edit().putString("fallo", texto).commit();
    }

    static String version(android.content.Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "?";
        }
    }
}
