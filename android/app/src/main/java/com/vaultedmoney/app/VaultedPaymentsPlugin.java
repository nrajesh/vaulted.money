package com.vaultedmoney.app;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** JavaScript side: `src/lib/nativePayments.ts`. */
@CapacitorPlugin(name = "VaultedPayments")
public class VaultedPaymentsPlugin extends Plugin {

    @PluginMethod
    public void list(PluginCall call) {
        try {
            JSObject result = new JSObject();
            result.put("payments", new JSArray(PaymentQueue.all(getContext()).toString()));
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not read the waiting payments", error);
        }
    }

    @PluginMethod
    public void remove(PluginCall call) {
        try {
            PaymentQueue.remove(getContext(), call.getString("id", ""));
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not remove the payment", error);
        }
    }
}
