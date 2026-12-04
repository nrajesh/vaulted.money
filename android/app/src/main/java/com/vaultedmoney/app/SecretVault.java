package com.vaultedmoney.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.security.keystore.UserNotAuthenticatedException;
import android.util.Base64;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.SecureRandom;
import java.security.UnrecoverableKeyException;
import java.security.spec.MGF1ParameterSpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.HashMap;
import java.util.Map;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.OAEPParameterSpec;
import javax.crypto.spec.PSource;
import javax.crypto.spec.SecretKeySpec;

/**
 * The Android side of SecureSecrets: encrypted values in app preferences, the
 * keys in the Android Keystore.
 *
 * Two modes, chosen by the "App lock" switch:
 *   - lock off: one AES key with no authentication requirement;
 *   - lock on: an RSA key pair that needs the screen lock (or a fingerprint or
 *     face) to DECRYPT, within a short window after the person authenticates.
 *     Encrypting uses the public half and never asks, so saving a secret
 *     later never prompts. Each value gets its own random AES key, wrapped
 *     with the RSA public key.
 *
 * There is no CryptoObject: Android 10 and older cannot combine a CryptoObject
 * with the screen lock, so the key carries a validity window instead and the
 * caller authenticates first (see VaultedLockPlugin).
 *
 * Two generations (a and b) hold the values and keys. Switching the lock
 * writes everything into the idle generation in the new mode, reads it back,
 * then flips the active generation and deletes the old one. A crash before the
 * flip leaves the old data active; the idle generation is cleared on start.
 */
final class SecretVault {

    /** The lock is on and the person has not authenticated recently. */
    static final class LockedException extends Exception {}

    /** The key is gone (screen lock removed): the secrets cannot come back. */
    static final class LostException extends Exception {}

    /** How long after authenticating the lock-on key can decrypt. */
    static final int AUTH_WINDOW_SECONDS = 30;

    private static final String KEYSTORE = "AndroidKeyStore";
    private static final String OAEP = "RSA/ECB/OAEPWithSHA-256AndMGF1Padding";
    private static final int GCM_TAG_BITS = 128;
    private static final int GCM_IV_BYTES = 12;

    private final Context context;
    private final SharedPreferences meta;
    private final SecureRandom random = new SecureRandom();

    SecretVault(Context context) {
        this.context = context.getApplicationContext();
        this.meta = this.context.getSharedPreferences("vaulted_lock_meta", Context.MODE_PRIVATE);
        // Finish a switch that was interrupted after the flip.
        deleteGeneration(idleGeneration());
    }

    boolean lockRequired() {
        return meta.getBoolean("required", false);
    }

    private int activeGeneration() {
        return meta.getInt("generation", 0) % 2;
    }

    private int idleGeneration() {
        return (activeGeneration() + 1) % 2;
    }

    private SharedPreferences prefs(int generation) {
        return context.getSharedPreferences("vaulted_secrets_" + generation, Context.MODE_PRIVATE);
    }

    private String alias(int generation) {
        return "vaulted_key_" + generation;
    }

    // ---- Reading -----------------------------------------------------------

    /** Every secret, or throws Locked (authenticate first) or Lost (gone). */
    Map<String, String> readAll() throws LockedException, LostException {
        return readAll(activeGeneration(), lockRequired());
    }

    private Map<String, String> readAll(int generation, boolean protectedMode)
        throws LockedException, LostException {
        Map<String, String> result = new HashMap<>();
        for (Map.Entry<String, ?> entry : prefs(generation).getAll().entrySet()) {
            if (entry.getValue() instanceof String) {
                result.put(entry.getKey(), decrypt(generation, protectedMode, (String) entry.getValue()));
            }
        }
        return result;
    }

    String read(String name) throws LockedException, LostException {
        String blob = prefs(activeGeneration()).getString(name, null);
        return blob == null ? "" : decrypt(activeGeneration(), lockRequired(), blob);
    }

    // ---- Writing -----------------------------------------------------------

    void write(String name, String value) throws GeneralSecurityException {
        write(activeGeneration(), lockRequired(), name, value);
    }

    private void write(int generation, boolean protectedMode, String name, String value)
        throws GeneralSecurityException {
        String blob = encrypt(generation, protectedMode, value);
        // commit(), not apply(): the caller is told it is stored only once it is.
        if (!prefs(generation).edit().putString(name, blob).commit()) {
            throw new GeneralSecurityException("Could not save the secret");
        }
    }

    void remove(String name) {
        prefs(activeGeneration()).edit().remove(name).commit();
    }

    // ---- Switching the lock ------------------------------------------------

    /** Moves every secret into the other mode; the caller has just authenticated. */
    void rekey(boolean required) throws GeneralSecurityException, LockedException, LostException {
        Map<String, String> current = readAll();
        int target = idleGeneration();
        deleteGeneration(target);
        for (Map.Entry<String, String> entry : current.entrySet()) {
            write(target, required, entry.getKey(), entry.getValue());
        }
        // Prove every copy before the old ones go.
        if (!readAll(target, required).equals(current)) {
            deleteGeneration(target);
            throw new GeneralSecurityException("The copy did not match");
        }
        int old = activeGeneration();
        boolean oldRequired = lockRequired();
        // commit() returns false when the flip did not reach disk. The next start
        // would then still see the old generation as active and clear this copy
        // as idle, so the old secrets must stay. commit() has already changed the
        // in-memory values, so point them back at the old generation too.
        if (!meta.edit().putInt("generation", target).putBoolean("required", required).commit()) {
            meta.edit().putInt("generation", old).putBoolean("required", oldRequired).commit();
            deleteGeneration(target);
            throw new GeneralSecurityException("Could not switch to the new copy");
        }
        deleteGeneration(old);
    }

    /** The screen lock is gone and with it the key: drop everything, lock off. */
    void discardAll() {
        deleteGeneration(activeGeneration());
        meta.edit().putBoolean("required", false).commit();
    }

    private void deleteGeneration(int generation) {
        prefs(generation).edit().clear().commit();
        try {
            KeyStore keyStore = KeyStore.getInstance(KEYSTORE);
            keyStore.load(null);
            if (keyStore.containsAlias(alias(generation))) keyStore.deleteEntry(alias(generation));
        } catch (Exception ignored) {
            // Nothing to delete.
        }
    }

    // ---- Crypto ------------------------------------------------------------

    private String encrypt(int generation, boolean protectedMode, String value)
        throws GeneralSecurityException {
        byte[] plain = value.getBytes(StandardCharsets.UTF_8);
        return Base64.encodeToString(
            protectedMode ? encryptHybrid(generation, plain) : encryptDirect(generation, plain),
            Base64.NO_WRAP
        );
    }

    private String decrypt(int generation, boolean protectedMode, String blob)
        throws LockedException, LostException {
        try {
            byte[] raw = Base64.decode(blob, Base64.NO_WRAP);
            byte[] plain = protectedMode ? decryptHybrid(generation, raw) : decryptDirect(generation, raw);
            return new String(plain, StandardCharsets.UTF_8);
        } catch (UserNotAuthenticatedException e) {
            throw new LockedException();
        } catch (KeyPermanentlyInvalidatedException | UnrecoverableKeyException e) {
            throw new LostException();
        } catch (GeneralSecurityException e) {
            // Includes an invalidated key reported as InvalidKeyException, and
            // a key that no longer exists.
            throw new LostException();
        }
    }

    // Lock off: one AES-GCM key, no authentication.

    private SecretKey aesKey(int generation, boolean create) throws GeneralSecurityException {
        try {
            KeyStore keyStore = KeyStore.getInstance(KEYSTORE);
            keyStore.load(null);
            if (keyStore.containsAlias(alias(generation))) {
                return (SecretKey) keyStore.getKey(alias(generation), null);
            }
        } catch (java.io.IOException e) {
            throw new GeneralSecurityException(e);
        }
        if (!create) throw new UnrecoverableKeyException("No key");
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE);
        generator.init(
            new KeyGenParameterSpec.Builder(
                alias(generation),
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        );
        return generator.generateKey();
    }

    private byte[] encryptDirect(int generation, byte[] plain) throws GeneralSecurityException {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, aesKey(generation, true));
        byte[] iv = cipher.getIV();
        byte[] cipherText = cipher.doFinal(plain);
        return ByteBuffer.allocate(iv.length + cipherText.length).put(iv).put(cipherText).array();
    }

    private byte[] decryptDirect(int generation, byte[] raw) throws GeneralSecurityException {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(
            Cipher.DECRYPT_MODE,
            aesKey(generation, false),
            new GCMParameterSpec(GCM_TAG_BITS, raw, 0, GCM_IV_BYTES)
        );
        return cipher.doFinal(raw, GCM_IV_BYTES, raw.length - GCM_IV_BYTES);
    }

    // Lock on: RSA key pair (decrypt needs authentication) wrapping a one-off AES key.

    private KeyPair rsaKeyPair(int generation, boolean create) throws GeneralSecurityException {
        try {
            KeyStore keyStore = KeyStore.getInstance(KEYSTORE);
            keyStore.load(null);
            if (keyStore.containsAlias(alias(generation))) {
                PrivateKey privateKey = (PrivateKey) keyStore.getKey(alias(generation), null);
                PublicKey publicKey = keyStore.getCertificate(alias(generation)).getPublicKey();
                return new KeyPair(publicKey, privateKey);
            }
        } catch (java.io.IOException e) {
            throw new GeneralSecurityException(e);
        }
        if (!create) throw new UnrecoverableKeyException("No key");
        KeyPairGenerator generator = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_RSA, KEYSTORE);
        KeyGenParameterSpec.Builder spec = new KeyGenParameterSpec.Builder(
            alias(generation),
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
            .setKeySize(2048)
            .setDigests(KeyProperties.DIGEST_SHA256, KeyProperties.DIGEST_SHA1)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_RSA_OAEP)
            .setUserAuthenticationRequired(true)
            // A new fingerprint or face must not wipe the secrets.
            .setInvalidatedByBiometricEnrollment(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            spec.setUserAuthenticationParameters(
                AUTH_WINDOW_SECONDS,
                KeyProperties.AUTH_BIOMETRIC_STRONG | KeyProperties.AUTH_DEVICE_CREDENTIAL
            );
        } else {
            spec.setUserAuthenticationValidityDurationSeconds(AUTH_WINDOW_SECONDS);
        }
        generator.initialize(spec.build());
        return generator.generateKeyPair();
    }

    private static OAEPParameterSpec oaepSpec() {
        // The Keystore always uses SHA-1 for the mask function.
        return new OAEPParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA1, PSource.PSpecified.DEFAULT);
    }

    private byte[] encryptHybrid(int generation, byte[] plain) throws GeneralSecurityException {
        // The public half, as a plain key, so no Keystore call (and no prompt).
        PublicKey stored = rsaKeyPair(generation, true).getPublic();
        PublicKey publicKey = KeyFactory.getInstance(stored.getAlgorithm())
            .generatePublic(new X509EncodedKeySpec(stored.getEncoded()));

        byte[] dataKey = new byte[32];
        random.nextBytes(dataKey);
        Cipher wrap = Cipher.getInstance(OAEP);
        wrap.init(Cipher.ENCRYPT_MODE, publicKey, oaepSpec());
        byte[] wrapped = wrap.doFinal(dataKey);

        Cipher data = Cipher.getInstance("AES/GCM/NoPadding");
        data.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(dataKey, "AES"));
        byte[] iv = data.getIV();
        byte[] cipherText = data.doFinal(plain);
        return ByteBuffer.allocate(2 + wrapped.length + iv.length + cipherText.length)
            .putShort((short) wrapped.length)
            .put(wrapped)
            .put(iv)
            .put(cipherText)
            .array();
    }

    private byte[] decryptHybrid(int generation, byte[] raw) throws GeneralSecurityException {
        ByteBuffer buffer = ByteBuffer.wrap(raw);
        byte[] wrapped = new byte[buffer.getShort() & 0xFFFF];
        buffer.get(wrapped);
        byte[] iv = new byte[GCM_IV_BYTES];
        buffer.get(iv);
        byte[] cipherText = new byte[buffer.remaining()];
        buffer.get(cipherText);

        Cipher unwrap = Cipher.getInstance(OAEP);
        unwrap.init(Cipher.DECRYPT_MODE, rsaKeyPair(generation, false).getPrivate(), oaepSpec());
        byte[] dataKey = unwrap.doFinal(wrapped);

        Cipher data = Cipher.getInstance("AES/GCM/NoPadding");
        data.init(Cipher.DECRYPT_MODE, new SecretKeySpec(dataKey, "AES"), new GCMParameterSpec(GCM_TAG_BITS, iv));
        return data.doFinal(cipherText);
    }
}
