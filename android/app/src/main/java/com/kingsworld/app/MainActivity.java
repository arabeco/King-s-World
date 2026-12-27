package com.kingsworld.app;

import android.content.Intent;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private boolean recovering;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        CouncilAdsRegistration.register(this);
        // Register before BridgeActivity constructs/loads the WebView, including
        // low-memory termination during the first page load.
        bridgeBuilder.addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (!recovering) {
                    recovering = true;
                    if (view.getParent() instanceof ViewGroup) {
                        ((ViewGroup) view.getParent()).removeView(view);
                    }
                    view.destroy();
                    startActivity(new Intent(MainActivity.this, RecoveryActivity.class)
                        .putExtra("renderer_crashed", detail.didCrash()));
                    finish();
                }
                return true;
            }
        });
        super.onCreate(savedInstanceState);
        if (immersiveVale()) {
            if (getSupportActionBar() != null) getSupportActionBar().hide();
            getWindow().setBackgroundDrawableResource(R.color.valeLaunch);
            bridge.getWebView().setBackgroundColor(getColor(R.color.valeLaunch));
            WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
            hideGameBars();
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && immersiveVale()) hideGameBars();
    }

    private boolean immersiveVale() {
        return bridge != null && bridge.getConfig()
            .getPluginConfiguration("SystemBars").getBoolean("hidden", false);
    }

    private void hideGameBars() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        bridge = null;
    }
}
