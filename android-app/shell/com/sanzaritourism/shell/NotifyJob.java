package com.sanzaritourism.shell;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/**
 * About once an hour Android wakes this job (also after a restart). It asks the screens bundle
 * (com.sanzaritourism.app.Notifier) for My Trip notifications: countdown, tickets, office group updates.
 * All the logic lives in the bundle, so it can change without a new APK.
 */
public class NotifyJob extends JobService {
    static final int ID = 4201;
    static final long EVERY = 60L * 60L * 1000L;

    /** Called on every app start; does nothing when the job is already planned. */
    public static void schedule(Context c) {
        try {
            JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (js == null) return;
            for (JobInfo j : js.getAllPendingJobs()) if (j.getId() == ID && j.getIntervalMillis() == EVERY) return;
            js.schedule(new JobInfo.Builder(ID, new ComponentName(c, NotifyJob.class))
                    .setPeriodic(EVERY)
                    .setPersisted(true)
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .build());
        } catch (Throwable ignored) {}
    }

    @Override
    public boolean onStartJob(final JobParameters params) {
        final Context app = getApplicationContext();
        new Thread(new Runnable() {
            public void run() {
                try {
                    ClassLoader cl = Boot.quietLoader(app);
                    cl.loadClass("com.sanzaritourism.app.Notifier").getMethod("background", Context.class).invoke(null, app);
                } catch (Throwable ignored) {}
                jobFinished(params, false);
            }
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return true; }
}
