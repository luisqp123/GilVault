package it.gilvault.puente;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Al encender el teléfono, vuelve a programar los reintentos y envía lo pendiente. */
public class AlArrancar extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        Reintento.programar(c);
        Cola.enviarPendientes(c);
    }
}
