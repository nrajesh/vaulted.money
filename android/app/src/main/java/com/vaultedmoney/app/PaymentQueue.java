package com.vaultedmoney.app;

import android.content.Context;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Payments noted for the person to check later. Kept in a file inside the app's
 * own storage until each is saved or discarded; not part of the ledger until
 * then. A file that cannot be read throws, so it is never overwritten.
 */
final class PaymentQueue {

    private PaymentQueue() {}

    private static AtomicFile file(Context context) {
        return new AtomicFile(new File(context.getFilesDir(), "waiting-payments.json"));
    }

    static synchronized JSONArray all(Context context) throws IOException, JSONException {
        AtomicFile file = file(context);
        if (!file.getBaseFile().exists()) return new JSONArray();
        return new JSONArray(new String(file.readFully(), StandardCharsets.UTF_8));
    }

    static synchronized void add(Context context, String amount, String payee, boolean income)
            throws IOException, JSONException {
        JSONObject payment = new JSONObject();
        payment.put("id", UUID.randomUUID().toString());
        payment.put("amount", amount);
        payment.put("payee", payee);
        payment.put("card", "");
        payment.put("income", income);
        payment.put("date", Instant.now().truncatedTo(ChronoUnit.SECONDS).toString());
        write(context, all(context).put(payment));
    }

    static synchronized void remove(Context context, String id) throws IOException, JSONException {
        JSONArray payments = all(context);
        JSONArray kept = new JSONArray();
        for (int i = 0; i < payments.length(); i++) {
            JSONObject payment = payments.getJSONObject(i);
            if (!payment.getString("id").equals(id)) kept.put(payment);
        }
        write(context, kept);
    }

    private static void write(Context context, JSONArray payments) throws IOException {
        AtomicFile file = file(context);
        FileOutputStream out = file.startWrite();
        try {
            out.write(payments.toString().getBytes(StandardCharsets.UTF_8));
            file.finishWrite(out);
        } catch (IOException error) {
            file.failWrite(out);
            throw error;
        }
    }
}
