package io.github.cbckhk6h4veng.pythongames;

import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.BackEventCompat;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.util.Locale;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        WebView web = bridge.getWebView();

        // The page sizes everything from the system font size, so the WebView mustn't enlarge the text a second time.
        web.getSettings().setTextZoom(100);
        Device device = new Device(getResources().getConfiguration().fontScale);
        web.addJavascriptInterface(device, "PipAndroid");
        drawBehindSystemBars(web, device);

        // Back goes up one screen inside the app. On the first screen the callback is off,
        // so Android shows its own preview of leaving the app.
        BackCallback back = new BackCallback(web);
        getOnBackPressedDispatcher().addCallback(this, back);
        bridge.setWebViewClient(
            new BridgeWebViewClient(bridge) {
                @Override
                public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
                    super.doUpdateVisitedHistory(view, url, isReload);
                    back.setEnabled(view.canGoBack());
                }
            }
        );
    }

    /**
     * The page fills the whole screen and keeps its own controls clear of the system bars.
     * Older WebViews don't report the size of the bars to the page, so it's passed on here.
     * The keyboard is different: the page shrinks to sit above it.
     */
    private void drawBehindSystemBars(WebView web, Device device) {
        View frame = (View) web.getParent();
        float density = getResources().getDisplayMetrics().density;
        ViewCompat.setOnApplyWindowInsetsListener(frame, (view, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            int keyboard = insets.isVisible(WindowInsetsCompat.Type.ime()) ? insets.getInsets(WindowInsetsCompat.Type.ime()).bottom : 0;
            view.setPadding(0, 0, 0, keyboard);
            device.insets = String.format(
                Locale.US,
                "%.1f,%.1f,%.1f,%.1f",
                bars.top / density,
                bars.right / density,
                keyboard > 0 ? 0 : bars.bottom / density,
                bars.left / density
            );
            web.evaluateJavascript("window.pipInsets && pipInsets()", null);
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(frame);
    }

    /** Read by shell.js when the page loads. Android restarts the activity when the font size changes. */
    public static class Device {

        private final float scale;
        volatile String insets = "0,0,0,0";

        Device(float scale) {
            this.scale = scale;
        }

        @JavascriptInterface
        public float fontScale() {
            return scale;
        }

        /** Top, right, bottom and left, in CSS pixels. */
        @JavascriptInterface
        public String insets() {
            return insets;
        }
    }

    /** Shrinks the screen slightly while the back gesture is in progress, as Material's predictive back does. */
    private static class BackCallback extends OnBackPressedCallback {

        private final WebView web;

        BackCallback(WebView web) {
            super(false);
            this.web = web;
        }

        @Override
        public void handleOnBackProgressed(BackEventCompat event) {
            float size = 1 - 0.08f * event.getProgress();
            web.setScaleX(size);
            web.setScaleY(size);
        }

        @Override
        public void handleOnBackCancelled() {
            web.animate().scaleX(1).scaleY(1).setDuration(150);
        }

        @Override
        public void handleOnBackPressed() {
            handleOnBackCancelled();
            web.evaluateJavascript("window.pipBack && pipBack()", null);
        }
    }
}
