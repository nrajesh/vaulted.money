package com.vaultedmoney.app;

import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // In-repo plugins are registered before the bridge is built.
        registerPlugin(VaultedLockPlugin.class);
        registerPlugin(VaultedFolderPlugin.class);
        registerPlugin(VaultedPaymentsPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Hide the app's thumbnail in the recents list so it never shows
        // amounts, while screenshots stay allowed. (Before Android 13 the
        // plugin uses FLAG_SECURE, only while the app lock is on.)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            setRecentsScreenshotEnabled(false);
        }
    }
}
