package com.sanzaritourism.app;

import com.sanzaritourism.shell.Screen;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.MediaController;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import android.widget.VideoView;

/** Full screen player for the guest feedback clips. */
public class VideoScreen extends Screen {
    @Override
    public void onCreate(Bundle state) {
        Ga.screen(this, "Feedback video");
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(Color.BLACK);
        getWindow().setNavigationBarColor(Color.BLACK);
        getWindow().getDecorView().setSystemUiVisibility(0);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        final VideoView v = new VideoView(this);
        FrameLayout.LayoutParams vp = new FrameLayout.LayoutParams(-1, -2);
        vp.gravity = Gravity.CENTER;
        root.addView(v, vp);

        final ProgressBar pb = new ProgressBar(this);
        pb.setIndeterminateTintList(ColorStateList.valueOf(Color.WHITE));
        FrameLayout.LayoutParams pp = new FrameLayout.LayoutParams(-2, -2);
        pp.gravity = Gravity.CENTER;
        root.addView(pb, pp);

        TextView title = U.text(this, getIntent().getStringExtra("title"), 16, Color.WHITE, U.BOLD);
        title.setPadding(U.dp(this, 76), U.dp(this, 26), U.dp(this, 20), 0);
        root.addView(title, new FrameLayout.LayoutParams(-1, -2));

        FrameLayout close = new FrameLayout(this);
        close.setBackground(U.round(0x33FFFFFF, U.dp(this, 22)));
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(U.dp(this, 22), U.dp(this, 22));
        ip.gravity = Gravity.CENTER;
        close.addView(U.icon(this, R.drawable.ic_close, Color.WHITE, 22), ip);
        FrameLayout.LayoutParams cp = new FrameLayout.LayoutParams(U.dp(this, 44), U.dp(this, 44));
        cp.setMargins(U.dp(this, 16), U.dp(this, 16), 0, 0);
        root.addView(close, cp);
        close.setOnClickListener(new View.OnClickListener() { public void onClick(View x) { finish(); } });

        setContentView(root);

        MediaController mc = new MediaController(getActivity());
        mc.setAnchorView(v);
        v.setMediaController(mc);
        v.setVideoURI(Uri.parse(getIntent().getStringExtra("url")));
        v.setOnPreparedListener(new MediaPlayer.OnPreparedListener() {
            public void onPrepared(MediaPlayer mp) { pb.setVisibility(View.GONE); v.start(); }
        });
        v.setOnErrorListener(new MediaPlayer.OnErrorListener() {
            public boolean onError(MediaPlayer mp, int what, int extra) {
                pb.setVisibility(View.GONE);
                Toast.makeText(VideoScreen.this, L.t("Video nahi chal raha. Internet check karo."), Toast.LENGTH_LONG).show();
                return true;
            }
        });
        v.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
            public void onCompletion(MediaPlayer mp) { finish(); }
        });
    }
}
