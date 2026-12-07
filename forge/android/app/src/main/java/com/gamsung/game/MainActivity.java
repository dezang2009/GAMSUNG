package com.gamsung.game;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;

public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 28) {
            w.getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        immersive();
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#f3f6f9"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.setOnApplyWindowInsetsListener((v, ins) -> {
            float d = getResources().getDisplayMetrics().density;
            int top = 0, bot = 0;
            if (Build.VERSION.SDK_INT >= 28) {
                DisplayCutout c = ins.getDisplayCutout();
                if (c != null) { top = (int) (c.getSafeInsetTop() / d); bot = (int) (c.getSafeInsetBottom() / d); }
            }
            web.evaluateJavascript("document.documentElement.style.setProperty('--st','" + top + "px');"
                    + "document.documentElement.style.setProperty('--sb','" + bot + "px')", null);
            return ins;
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    @Override
    public void onBackPressed() {
        // 웹 화면 스택(창 → 탭 → 홈)을 먼저 처리하고, 홈에서 두 번 누르면 종료
        web.evaluateJavascript("(window.nativeBack?window.nativeBack():false)", v -> {
            if (!"true".equals(v)) finish();
        });
    }
}
