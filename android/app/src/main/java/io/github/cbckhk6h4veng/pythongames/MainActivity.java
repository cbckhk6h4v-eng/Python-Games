package io.github.cbckhk6h4veng.pythongames;

import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.BackEventCompat;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        WebView web = bridge.getWebView();

        // The page sizes everything from the system font size, so the WebView mustn't enlarge the text a second time.
        web.getSettings().setTextZoom(100);
        web.addJavascriptInterface(new Device(getResources().getConfiguration().fontScale), "PipAndroid");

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

    /** Read by shell.js when the page loads. Android restarts the activity when the font size changes. */
    public static class Device {

        private final float scale;

        Device(float scale) {
            this.scale = scale;
        }

        @JavascriptInterface
        public float fontScale() {
            return scale;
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
