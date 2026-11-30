package com.kingsworld.app;

import android.graphics.Color;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdLoader;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.VideoOptions;
import com.google.android.gms.ads.nativead.MediaView;
import com.google.android.gms.ads.nativead.NativeAd;
import com.google.android.gms.ads.nativead.NativeAdOptions;
import com.google.android.gms.ads.nativead.NativeAdView;

@CapacitorPlugin(name = "CouncilTestAd")
public final class CouncilTestAdPlugin extends Plugin {
    private static final String TEST_UNIT = "ca-app-pub-3940256099942544/2247696110";
    private String activeId;
    private NativeAd ad;
    private NativeAdView view;
    private boolean initialized;

    @PluginMethod
    public void loadVideo(PluginCall call) {
        String id = call.getString("id");
        getActivity().runOnUiThread(() -> {
            clear();
            activeId = id;
            if (!initialized) {
                MobileAds.initialize(getContext());
                initialized = true;
            }
            new AdLoader.Builder(getContext(), TEST_UNIT)
                .withNativeAdOptions(new NativeAdOptions.Builder()
                    .setVideoOptions(new VideoOptions.Builder().setStartMuted(true).build()).build())
                .withAdListener(new AdListener() {
                    @Override public void onAdFailedToLoad(LoadAdError error) {
                        call.resolve(new JSObject().put("loaded", false));
                    }
                })
                .forNativeAd(candidate -> {
                    if (id == null || !id.equals(activeId) || candidate.getMediaContent() == null
                        || !candidate.getMediaContent().hasVideoContent()) {
                        candidate.destroy();
                        call.resolve(new JSObject().put("loaded", false));
                        return;
                    }
                    ad = candidate;
                    call.resolve(new JSObject().put("loaded", true));
                })
                .build().loadAd(new AdRequest.Builder().build());
        });
    }

    @PluginMethod
    public void position(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (ad != null && activeId.equals(call.getString("id"))) {
                if (call.getBoolean("visible", false)) place(call);
                else if (view != null) view.setVisibility(View.INVISIBLE);
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void close(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (activeId != null && activeId.equals(call.getString("id"))) clear();
            call.resolve();
        });
    }

    private void place(PluginCall call) {
        WebView web = getBridge().getWebView();
        if (!(web.getParent() instanceof ViewGroup parent)) return;
        double width = call.getDouble("viewport", 0.0);
        if (width <= 0) return;
        double scale = web.getWidth() / width;
        int left = (int) Math.round(call.getDouble("left", 0.0) * scale);
        int top = (int) Math.round(call.getDouble("top", 0.0) * scale);
        int w = (int) Math.round(call.getDouble("width", 0.0) * scale);
        int h = (int) Math.round(call.getDouble("height", 0.0) * scale);
        if (left < 0 || top < 0 || w <= 0 || h <= 0 || left + w > web.getWidth() + 1 || top + h > web.getHeight() + 1) {
            if (view != null) view.setVisibility(View.INVISIBLE);
            return;
        }
        if (view == null) {
            view = new NativeAdView(getContext());
            view.setBackgroundColor(Color.rgb(33, 27, 24));
            LinearLayout content = new LinearLayout(getContext());
            content.setOrientation(LinearLayout.VERTICAL);
            content.setGravity(Gravity.CENTER_HORIZONTAL);
            TextView label = text("Publicidade · anúncio de teste", 12);
            TextView headline = text(ad.getHeadline(), 14);
            headline.setSingleLine();
            MediaView media = new MediaView(getContext());
            content.addView(label);
            content.addView(headline);
            content.addView(media, new LinearLayout.LayoutParams(-1, 0, 1));
            view.addView(content, new ViewGroup.LayoutParams(-1, -1));
            view.setHeadlineView(headline);
            view.setMediaView(media);
            media.setMediaContent(ad.getMediaContent());
            view.setNativeAd(ad);
            parent.addView(view, new ViewGroup.LayoutParams(w, h));
        }
        ViewGroup.LayoutParams params = view.getLayoutParams();
        if (params.width != w || params.height != h) {
            params.width = w;
            params.height = h;
            view.setLayoutParams(params);
        }
        view.setX(web.getX() + left);
        view.setY(web.getY() + top);
        view.setVisibility(View.VISIBLE);
    }

    private TextView text(String value, int size) {
        TextView text = new TextView(getContext());
        text.setText(value);
        text.setTextSize(size);
        text.setTextColor(Color.WHITE);
        text.setGravity(Gravity.CENTER);
        return text;
    }

    private void clear() {
        activeId = null;
        if (view != null) {
            if (view.getParent() instanceof ViewGroup parent) parent.removeView(view);
            view.destroy();
            view = null;
        }
        if (ad != null) {
            ad.destroy();
            ad = null;
        }
    }

    @Override protected void handleOnPause() {
        if (view != null) view.setVisibility(View.INVISIBLE);
    }

    @Override protected void handleOnDestroy() {
        clear();
    }
}
