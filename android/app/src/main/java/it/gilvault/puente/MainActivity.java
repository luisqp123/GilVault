package it.gilvault.puente;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.DateFormat;
import java.util.Date;

/** Pantalla de configuración de GilVault Puente. */
public class MainActivity extends Activity {
    private static final int FONDO = Color.parseColor("#0b1450");
    private static final int VENTANA = Color.parseColor("#1f2f9a");
    private static final int ORO = Color.parseColor("#ffd23f");
    private static final int TENUE = Color.parseColor("#a9b4f0");

    private LinearLayout raiz;
    private EditText campoUrl, campoToken, campoApps;
    private TextView estado;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(FONDO);
        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(FONDO);
        raiz = new LinearLayout(this);
        raiz.setOrientation(LinearLayout.VERTICAL);
        int p = dp(16);
        raiz.setPadding(p, dp(28), p, p);
        sv.addView(raiz);
        setContentView(sv);
        try {
            mostrarFalloAnterior();
            construir();
        } catch (Throwable e) {
            mostrarError("al abrir", e);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        try {
            refrescarEstado();
        } catch (Throwable e) {
            mostrarError("al comprobar el estado", e);
        }
    }

    /** Si la app se cerró la vez anterior, muestra el error para poder copiarlo y enviarlo. */
    private void mostrarFalloAnterior() {
        String fallo = Ajustes.prefs(this).getString("fallo", "");
        if (fallo.isEmpty()) return;
        LinearLayout v = ventana("La app se cerró la última vez");
        v.addView(texto("Toca «Copiar error» y pégalo en el chat para arreglarlo.", 14, Color.WHITE));
        TextView detalle = texto(fallo, 11, TENUE);
        detalle.setTextIsSelectable(true);
        v.addView(detalle);
        v.addView(boton("Copiar error", x -> copiar(fallo)));
        v.addView(boton("Borrar aviso", x -> {
            Ajustes.prefs(this).edit().remove("fallo").apply();
            v.setVisibility(View.GONE);
        }));
    }

    /** Un error dentro de la pantalla: se muestra en vez de cerrar la app. */
    private void mostrarError(String donde, Throwable e) {
        try {
            Aplicacion.anotarFallo(this, donde, e);
            String fallo = Ajustes.prefs(this).getString("fallo", String.valueOf(e));
            if (estado != null) estado.setText("✘ Error " + donde);
            LinearLayout v = ventana("Error " + donde);
            TextView detalle = texto(fallo, 11, TENUE);
            detalle.setTextIsSelectable(true);
            v.addView(detalle);
            v.addView(boton("Copiar error", x -> copiar(fallo)));
        } catch (Throwable ignorado) { }
    }

    private void copiar(String s) {
        android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        if (cm != null) cm.setPrimaryClip(android.content.ClipData.newPlainText("Error GilVault Puente", s));
        Toast.makeText(this, "Error copiado", Toast.LENGTH_SHORT).show();
    }

    private void construir() {
        TextView t = texto("GilVault Puente", 26, ORO);
        t.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        raiz.addView(t);
        raiz.addView(texto("v" + Aplicacion.version(this), 12, TENUE));
        raiz.addView(texto("Envía a tu GilVault las notificaciones de pago de tus bancos.", 15, TENUE));

        LinearLayout v1 = ventana("Estado");
        estado = texto("", 15, Color.WHITE);
        v1.addView(estado);
        v1.addView(boton("Dar acceso a notificaciones", x -> abrirAccesoNotificaciones()));
        v1.addView(boton("Quitar restricción de batería", x -> pedirBateria()));

        LinearLayout v2 = ventana("Conexión");
        v2.addView(texto("URL del script (termina en /exec)", 13, TENUE));
        campoUrl = campo(Ajustes.url(this), InputType.TYPE_TEXT_VARIATION_URI);
        v2.addView(campoUrl);
        v2.addView(texto("Token secreto", 13, TENUE));
        campoToken = campo(Ajustes.token(this), InputType.TYPE_TEXT_VARIATION_PASSWORD);
        v2.addView(campoToken);
        v2.addView(texto("Apps que se escuchan (una por línea)", 13, TENUE));
        campoApps = campo(Ajustes.appsTexto(this), InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        campoApps.setSingleLine(false);
        campoApps.setMinLines(3);
        v2.addView(campoApps);
        v2.addView(boton("Guardar", x -> guardar()));
        v2.addView(boton("Enviar prueba", x -> probar()));

        LinearLayout v3 = ventana("Apps que notificaron hace poco");
        v3.addView(texto("Toca una para añadirla a la lista (por ejemplo, BBVA).", 13, TENUE));
        try {
            JSONArray rec = new JSONArray(Ajustes.prefs(this).getString("recientes", "[]"));
            if (rec.length() == 0) v3.addView(texto("Todavía nada. Activa el acceso a notificaciones y espera alguna.", 14, Color.WHITE));
            for (int i = 0; i < rec.length(); i++) {
                JSONObject o = rec.getJSONObject(i);
                String pkg = o.getString("pkg");
                v3.addView(boton(nombreApp(pkg) + "\n" + pkg, x -> anadirApp(pkg)));
            }
        } catch (Exception ignorado) { }
    }

    private void refrescarEstado() {
        boolean acceso = tieneAcceso();
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        boolean bateria = pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
        long ult = Ajustes.prefs(this).getLong("ultimo_envio", 0);
        int cod = Ajustes.prefs(this).getInt("ultimo_codigo", 0);
        String ultimo = ult == 0 ? "nunca" : DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(new Date(ult))
                + (cod >= 200 && cod < 400 ? " ✔" : " ✘ (" + cod + ")");
        estado.setText((acceso ? "✔" : "✘") + " Acceso a notificaciones\n"
                + (bateria ? "✔" : "✘") + " Sin restricción de batería\n"
                + "Pendientes de enviar: " + Cola.pendientes(this) + "\n"
                + "Último envío: " + ultimo);
        if (acceso) Reintento.programar(this);
    }

    private boolean tieneAcceso() {
        String lista = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        return lista != null && lista.contains(new ComponentName(this, Escucha.class).flattenToString());
    }

    private void abrirAccesoNotificaciones() {
        try {
            startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
        } catch (Exception e) {
            startActivity(new Intent(Settings.ACTION_SETTINGS));
            Toast.makeText(this, "Busca «Acceso a notificaciones» en Ajustes", Toast.LENGTH_LONG).show();
        }
    }

    private void pedirBateria() {
        try {
            startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName())));
        } catch (Exception e) {
            try {
                startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
            } catch (Exception e2) {
                startActivity(new Intent(Settings.ACTION_SETTINGS));
            }
        }
    }

    private void guardar() {
        String url = campoUrl.getText().toString().trim();
        if (!url.isEmpty() && !url.matches("https://script\\.google\\.com/macros/s/.+/exec")) {
            Toast.makeText(this, "La URL debe terminar en /exec", Toast.LENGTH_LONG).show();
            return;
        }
        Ajustes.guardar(this, url, campoToken.getText().toString(), campoApps.getText().toString());
        Toast.makeText(this, "Guardado", Toast.LENGTH_SHORT).show();
        Cola.enviarPendientes(this);
        refrescarEstado();
    }

    private void probar() {
        guardar();
        Cola.agregar(this, getPackageName(), "GilVault Puente", "Prueba de conexión", System.currentTimeMillis());
        Toast.makeText(this, "Enviando prueba…", Toast.LENGTH_SHORT).show();
        new Thread(() -> {
            int cod = Cola.vaciar(getApplicationContext());
            runOnUiThread(() -> {
                String msg = (cod >= 200 && cod < 400) ? "¡Conectado! Mira la pestaña Notificaciones de tu Sheet."
                        : cod == -1 ? "Sin conexión: se reenviará más tarde."
                        : cod == -2 ? "Falta la URL o el token."
                        : "El script respondió " + cod + (cod == 401 ? ": revisa el acceso de la implementación." : ".");
                Toast.makeText(this, msg, Toast.LENGTH_LONG).show();
                refrescarEstado();
            });
        }).start();
    }

    private void anadirApp(String pkg) {
        String actual = campoApps.getText().toString().trim();
        if (!Ajustes.apps(this).contains(pkg) && !actual.contains(pkg)) {
            campoApps.setText(actual.isEmpty() ? pkg : actual + "\n" + pkg);
            Toast.makeText(this, nombreApp(pkg) + " añadida. Pulsa Guardar.", Toast.LENGTH_SHORT).show();
        }
    }

    private String nombreApp(String pkg) {
        try {
            PackageManager pm = getPackageManager();
            return pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
        } catch (Exception e) {
            return pkg;
        }
    }

    // ----------------------------------------------------------------- piezas de interfaz
    private LinearLayout ventana(String titulo) {
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable fondo = new GradientDrawable();
        fondo.setColor(VENTANA);
        fondo.setCornerRadius(dp(8));
        fondo.setStroke(dp(3), Color.WHITE);
        v.setBackground(fondo);
        int p = dp(14);
        v.setPadding(p, p, p, p);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(16);
        v.setLayoutParams(lp);
        TextView t = texto(titulo, 15, ORO);
        t.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        v.addView(t);
        raiz.addView(v);
        return v;
    }

    private TextView texto(String s, int sp, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        t.setPadding(0, dp(4), 0, dp(4));
        return t;
    }

    private EditText campo(String valor, int variacion) {
        EditText e = new EditText(this);
        e.setText(valor);
        e.setInputType(InputType.TYPE_CLASS_TEXT | variacion);
        e.setTextColor(Color.WHITE);
        e.setHintTextColor(TENUE);
        e.setTextSize(15);
        return e;
    }

    private Button boton(String s, View.OnClickListener al) {
        Button bt = new Button(this);
        bt.setText(s);
        bt.setAllCaps(false);
        bt.setTextColor(Color.BLACK);
        bt.setGravity(Gravity.CENTER);
        GradientDrawable f = new GradientDrawable();
        f.setColor(ORO);
        f.setCornerRadius(dp(6));
        f.setStroke(dp(2), Color.BLACK);
        bt.setBackground(f);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(8);
        bt.setLayoutParams(lp);
        bt.setOnClickListener(x -> {
            try {
                al.onClick(x);
            } catch (Throwable e) {
                mostrarError("al tocar «" + s.split("\n")[0] + "»", e);
            }
        });
        return bt;
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
