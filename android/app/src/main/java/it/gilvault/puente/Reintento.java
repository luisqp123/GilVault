package it.gilvault.puente;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/** Tarea periódica (~15 min, con internet) que reenvía lo que quedó pendiente. */
public class Reintento extends JobService {
    private static final int ID = 4242;

    static void programar(Context c) {
        try {
            JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (js == null || js.getPendingJob(ID) != null) return;
            js.schedule(new JobInfo.Builder(ID, new ComponentName(c, Reintento.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(15 * 60 * 1000L)
                .setPersisted(true)
                .build());
        } catch (Exception e) {
            Aplicacion.anotarFallo(c, "programar reintentos", e);
        }
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> { Cola.vaciar(getApplicationContext()); jobFinished(params, false); }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return true; }
}
