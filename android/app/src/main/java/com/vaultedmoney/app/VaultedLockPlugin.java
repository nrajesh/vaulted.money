package com.vaultedmoney.app;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.security.GeneralSecurityException;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Fingerprint / face / screen-lock prompts and the Keystore secret store.
 * JavaScript side: src/lib/nativeLock.ts (keep the two in step).
 *
 * Android 11 and newer: BiometricPrompt, strong biometrics or the screen lock.
 * Android 8 to 10: the system "confirm your screen lock" screen only, because
 * BiometricPrompt cannot offer the screen lock there.
 */
@CapacitorPlugin(name = "VaultedLock")
public class VaultedLockPlugin extends Plugin {

    private SecretVault vault;
    /** Keystore calls run one at a time, off the main thread. */
    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    private SecretVault vault() {
        if (vault == null) vault = new SecretVault(getContext());
        return vault;
    }

    @Override
    public void load() {
        applySecureFlag();
    }

    private boolean hasScreenLock() {
        KeyguardManager keyguard = (KeyguardManager) getContext().getSystemService(Context.KEYGUARD_SERVICE);
        return keyguard != null && keyguard.isDeviceSecure();
    }

    /**
     * Before Android 13 the only way to hide the app in the recents list is
     * FLAG_SECURE, which also blocks screenshots. Use it only while the lock
     * is on there. (MainActivity hides the thumbnail without it on 13+.)
     */
    private void applySecureFlag() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) return;
        boolean on = vault().lockRequired();
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        });
    }

    // ---- Status ------------------------------------------------------------

    @PluginMethod
    public void status(PluginCall call) {
        String biometry = "none";
        int canAuth = BiometricManager.from(getContext()).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG);
        if (canAuth == BiometricManager.BIOMETRIC_SUCCESS) biometry = "fingerprint";
        JSObject result = new JSObject();
        result.put("hasPasscode", hasScreenLock());
        result.put("biometry", biometry);
        result.put("lockRequired", vault().lockRequired());
        call.resolve(result);
    }

    // ---- Authentication ----------------------------------------------------

    private interface AuthResult {
        void done(boolean ok, boolean cancelled, String failure);
    }

    private void authenticate(String reason, AuthResult result) {
        if (!hasScreenLock()) {
            result.done(false, false, "no_passcode");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            promptBiometric(reason, result);
        } else {
            promptScreenLock(reason, result);
        }
    }

    private void promptBiometric(String reason, AuthResult result) {
        FragmentActivity activity = (FragmentActivity) getActivity();
        activity.runOnUiThread(() -> {
            BiometricPrompt prompt = new BiometricPrompt(
                activity,
                ContextCompat.getMainExecutor(activity),
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                        result.done(true, false, null);
                    }

                    @Override
                    public void onAuthenticationError(int errorCode, CharSequence errString) {
                        boolean cancelled =
                            errorCode == BiometricPrompt.ERROR_USER_CANCELED ||
                            errorCode == BiometricPrompt.ERROR_CANCELED ||
                            errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON;
                        result.done(false, cancelled, cancelled ? null : String.valueOf(errString));
                    }
                }
            );
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(getContext().getString(R.string.app_name))
                .setSubtitle(reason)
                .setAllowedAuthenticators(
                    BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.DEVICE_CREDENTIAL
                )
                .build();
            prompt.authenticate(info);
        });
    }

    private AuthResult pendingScreenLock;

    private void promptScreenLock(String reason, AuthResult result) {
        KeyguardManager keyguard = (KeyguardManager) getContext().getSystemService(Context.KEYGUARD_SERVICE);
        Intent intent = keyguard.createConfirmDeviceCredentialIntent(getContext().getString(R.string.app_name), reason);
        if (intent == null) {
            result.done(false, false, "no_passcode");
            return;
        }
        pendingScreenLock = result;
        getActivity().runOnUiThread(() -> startActivityForResult(null, intent, "screenLockResult"));
    }

    @ActivityCallback
    private void screenLockResult(PluginCall unused, ActivityResult activityResult) {
        AuthResult result = pendingScreenLock;
        pendingScreenLock = null;
        if (result == null) return;
        if (activityResult.getResultCode() == Activity.RESULT_OK) result.done(true, false, null);
        else result.done(false, true, null);
    }

    @PluginMethod
    public void authenticate(PluginCall call) {
        String reason = call.getString("reason", "Unlock Vaulted Money");
        authenticate(reason, (ok, cancelled, failure) -> {
            JSObject result = new JSObject();
            if (ok) {
                result.put("ok", true);
                call.resolve(result);
            } else if (cancelled) {
                result.put("ok", false);
                result.put("cancelled", true);
                call.resolve(result);
            } else {
                call.reject(failure == null ? "failed" : failure);
            }
        });
    }

    // ---- Reading and writing -----------------------------------------------

    private void resolveReadAll(PluginCall call) {
        worker.execute(() -> {
            JSObject result = new JSObject();
            try {
                Map<String, String> secrets = vault().readAll();
                JSObject map = new JSObject();
                for (Map.Entry<String, String> entry : secrets.entrySet()) map.put(entry.getKey(), entry.getValue());
                result.put("state", "ok");
                result.put("secrets", map);
            } catch (SecretVault.LockedException e) {
                result.put("state", "needs_auth");
                result.put("secrets", new JSObject());
            } catch (SecretVault.LostException e) {
                // The key is gone: clear the dead items so new ones can be saved.
                vault().discardAll();
                applySecureFlag();
                result.put("state", "unreadable");
                result.put("secrets", new JSObject());
            }
            call.resolve(result);
        });
    }

    @PluginMethod
    public void readAll(PluginCall call) {
        boolean prompt = Boolean.TRUE.equals(call.getBoolean("prompt", false));
        String reason = call.getString("reason", "Unlock Vaulted Money");
        if (!vault().lockRequired()) {
            resolveReadAll(call);
            return;
        }
        if (!prompt) {
            JSObject result = new JSObject();
            result.put("state", "needs_auth");
            result.put("secrets", new JSObject());
            call.resolve(result);
            return;
        }
        authenticate(reason, (ok, cancelled, failure) -> {
            if (ok) {
                resolveReadAll(call);
                return;
            }
            JSObject result = new JSObject();
            result.put("secrets", new JSObject());
            if (cancelled) {
                result.put("state", "cancelled");
            } else if ("no_passcode".equals(failure)) {
                // The screen lock was removed: the secrets cannot come back.
                vault().discardAll();
                applySecureFlag();
                result.put("state", "unreadable");
            } else {
                call.reject("Authentication failed");
                return;
            }
            call.resolve(result);
        });
    }

    @PluginMethod
    public void read(PluginCall call) {
        String name = call.getString("name");
        if (name == null) {
            call.reject("name is required");
            return;
        }
        worker.execute(() -> {
            try {
                JSObject result = new JSObject();
                result.put("value", vault().read(name));
                call.resolve(result);
            } catch (SecretVault.LockedException e) {
                call.reject("locked");
            } catch (SecretVault.LostException e) {
                call.reject("lost");
            }
        });
    }

    @PluginMethod
    public void write(PluginCall call) {
        String name = call.getString("name");
        String value = call.getString("value");
        if (name == null || value == null) {
            call.reject("name and value are required");
            return;
        }
        worker.execute(() -> {
            try {
                vault().write(name, value);
                call.resolve();
            } catch (GeneralSecurityException e) {
                call.reject("Saving the secret failed: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void remove(PluginCall call) {
        String name = call.getString("name");
        if (name == null) {
            call.reject("name is required");
            return;
        }
        worker.execute(() -> {
            vault().remove(name);
            call.resolve();
        });
    }

    // ---- Lock switch -------------------------------------------------------

    @PluginMethod
    public void setLockRequired(PluginCall call) {
        boolean required = Boolean.TRUE.equals(call.getBoolean("required", false));
        String reason = call.getString("reason", "Confirm it is you");
        JSObject done = new JSObject();
        if (required == vault().lockRequired()) {
            done.put("ok", true);
            call.resolve(done);
            return;
        }
        if (!required && !hasScreenLock()) {
            // No screen lock any more: the protected secrets are already gone.
            worker.execute(() -> {
                vault().discardAll();
                applySecureFlag();
                done.put("ok", true);
                call.resolve(done);
            });
            return;
        }
        authenticate(reason, (ok, cancelled, failure) -> {
            if (!ok) {
                if (cancelled) {
                    done.put("ok", false);
                    done.put("cancelled", true);
                    call.resolve(done);
                } else {
                    call.reject("no_passcode".equals(failure) ? "no_passcode" : "Authentication failed");
                }
                return;
            }
            worker.execute(() -> {
                try {
                    vault().rekey(required);
                    applySecureFlag();
                    done.put("ok", true);
                    call.resolve(done);
                } catch (Exception e) {
                    call.reject("Changing the lock failed: " + e.getMessage());
                }
            });
        });
    }

    /** The key window closes by itself; there is no session to drop here. */
    @PluginMethod
    public void lock(PluginCall call) {
        call.resolve();
    }
}
