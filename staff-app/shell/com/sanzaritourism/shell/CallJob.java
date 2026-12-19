package com.sanzaritourism.shell;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/**
 * Office phone only: about every 15 minutes (also after a restart) Android wakes this job, and it asks
 * the screens bundle (com.sanzaritourism.app.CallLeads) to turn new calls into leads. The bundle decides
 * whether this phone is the office phone, so the logic can change by OTA without a new APK.
 */
public class CallJob extends JobService {
    static final int ID = 4301;
    static final long EVERY = 15L * 60L * 1000L;

    /** Called by the bundle when "Ye office phone hai" is on; does nothing when already planned. */
    public static void schedule(Context c) {
        try {
            JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (js == null) return;
            for (JobInfo j : js.getAllPendingJobs()) if (j.getId() == ID && j.getIntervalMillis() == EVERY) return;
            js.schedule(new JobInfo.Builder(ID, new ComponentName(c, CallJob.class))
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
                    cl.loadClass("com.sanzaritourism.app.CallLeads").getMethod("background", Context.class).invoke(null, app);
                } catch (Throwable ignored) {}
                jobFinished(params, false);
            }
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return true; }
}
