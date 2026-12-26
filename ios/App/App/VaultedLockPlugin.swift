import Capacitor
import LocalAuthentication
import UIKit

/// Face ID / Touch ID / passcode prompts and the Keychain secret store.
/// JavaScript side: `src/lib/nativeLock.ts` (keep the two in step).
@objc(VaultedLockPlugin)
public class VaultedLockPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VaultedLockPlugin"
    public let jsName = "VaultedLock"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "authenticate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readAll", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setLockRequired", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lock", returnType: CAPPluginReturnPromise)
    ]

    private let store = SecretStore()
    /// Keychain calls run one at a time, off the main thread.
    private let queue = DispatchQueue(label: "com.vaultedmoney.lock")

    // MARK: Status

    @objc func status(_ call: CAPPluginCall) {
        let context = LAContext()
        var error: NSError?
        let hasPasscode = context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &error)
        let biometryContext = LAContext()
        var biometryError: NSError?
        var biometry = "none"
        if biometryContext.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &biometryError) {
            switch biometryContext.biometryType {
            case .faceID: biometry = "face"
            case .touchID: biometry = "touch"
            default: biometry = "other"
            }
        }
        call.resolve([
            "hasPasscode": hasPasscode,
            "biometry": biometry,
            "lockRequired": store.lockRequired
        ])
    }

    // MARK: Authentication

    /// Face ID, Touch ID or the passcode. Calls back with an authenticated
    /// context, or the reason it failed.
    private func authenticate(reason: String, completion: @escaping (LAContext?, Bool, String?) -> Void) {
        let context = LAContext()
        var error: NSError?
        guard context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &error) else {
            completion(nil, false, "no_passcode")
            return
        }
        context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason) { success, evaluationError in
            if success {
                completion(context, false, nil)
                return
            }
            let code = (evaluationError as? LAError)?.code
            let cancelled = code == .userCancel || code == .appCancel || code == .systemCancel
            completion(nil, cancelled, cancelled ? nil : "failed")
        }
    }

    @objc func authenticate(_ call: CAPPluginCall) {
        let reason = call.getString("reason") ?? "Unlock Vaulted Money"
        authenticate(reason: reason) { context, cancelled, failure in
            if let context {
                self.store.sessionContext = context
                call.resolve(["ok": true])
            } else if cancelled {
                call.resolve(["ok": false, "cancelled": true])
            } else {
                call.reject(failure ?? "failed")
            }
        }
    }

    // MARK: Reading and writing

    @objc func readAll(_ call: CAPPluginCall) {
        let prompt = call.getBool("prompt") ?? false
        let reason = call.getString("reason") ?? "Unlock Vaulted Money"

        let load: (LAContext?) -> Void = { context in
            self.queue.async {
                do {
                    if let secrets = try self.store.readAll(context: context) {
                        call.resolve(["state": "ok", "secrets": secrets])
                    } else {
                        call.resolve(["state": "unreadable", "secrets": [String: String]()])
                    }
                } catch SecretStore.StoreError.locked {
                    call.resolve(["state": "needs_auth", "secrets": [String: String]()])
                } catch {
                    call.reject("Reading secrets failed: \(error)")
                }
            }
        }

        guard store.lockRequired else {
            load(nil)
            return
        }
        if let context = store.sessionContext {
            load(context)
            return
        }
        guard prompt else {
            call.resolve(["state": "needs_auth", "secrets": [String: String]()])
            return
        }
        authenticate(reason: reason) { context, cancelled, failure in
            if let context {
                self.store.sessionContext = context
                load(context)
            } else if cancelled {
                call.resolve(["state": "cancelled", "secrets": [String: String]()])
            } else if failure == "no_passcode" {
                // The passcode was removed: the secrets cannot be read again.
                self.queue.async {
                    self.store.discardAll()
                    call.resolve(["state": "unreadable", "secrets": [String: String]()])
                }
            } else {
                call.reject("Authentication failed")
            }
        }
    }

    @objc func read(_ call: CAPPluginCall) {
        guard let name = call.getString("name") else { return call.reject("name is required") }
        queue.async {
            do {
                call.resolve(["value": try self.store.read(name: name)])
            } catch SecretStore.StoreError.locked {
                call.reject("locked")
            } catch {
                call.reject("Reading the secret failed: \(error)")
            }
        }
    }

    @objc func write(_ call: CAPPluginCall) {
        guard let name = call.getString("name"), let value = call.getString("value") else {
            return call.reject("name and value are required")
        }
        queue.async {
            do {
                try self.store.write(name: name, value: value)
                call.resolve()
            } catch SecretStore.StoreError.locked {
                call.reject("locked")
            } catch {
                call.reject("Saving the secret failed: \(error)")
            }
        }
    }

    @objc func remove(_ call: CAPPluginCall) {
        guard let name = call.getString("name") else { return call.reject("name is required") }
        queue.async {
            do {
                try self.store.remove(name: name)
                call.resolve()
            } catch {
                call.reject("Removing the secret failed: \(error)")
            }
        }
    }

    // MARK: Lock switch

    @objc func setLockRequired(_ call: CAPPluginCall) {
        let required = call.getBool("required") ?? false
        let reason = call.getString("reason") ?? "Confirm it is you"
        guard required != store.lockRequired else {
            return call.resolve(["ok": true])
        }
        if !required {
            var error: NSError?
            if !LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: &error) {
                // No passcode any more: nothing to confirm with, and the
                // protected secrets are already unreadable. Drop them.
                queue.async {
                    self.store.discardAll()
                    call.resolve(["ok": true])
                }
                return
            }
        }
        authenticate(reason: reason) { context, cancelled, failure in
            guard let context else {
                if cancelled { call.resolve(["ok": false, "cancelled": true]) } else {
                    call.reject(failure == "no_passcode" ? "no_passcode" : "Authentication failed")
                }
                return
            }
            self.queue.async {
                do {
                    try self.store.rekey(required: required, context: context)
                    // Switching on leaves the app unlocked; off drops the session.
                    self.store.sessionContext = required ? context : nil
                    call.resolve(["ok": true])
                } catch {
                    call.reject("Changing the lock failed: \(error)")
                }
            }
        }
    }

    @objc func lock(_ call: CAPPluginCall) {
        store.sessionContext?.invalidate()
        store.sessionContext = nil
        call.resolve()
    }
}

/// The app's web view controller, with the in-repo plugin registered.
/// (Capacitor registers plugins from `node_modules` by itself; ones that live
/// in the app target are added here.)
class VaultedBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(VaultedLockPlugin())
        bridge?.registerPluginInstance(VaultedFolderPlugin())
        bridge?.registerPluginInstance(VaultedPaymentsPlugin())
        // Swipe from the screen edge to go back, as in other iPhone apps.
        bridge?.webView?.allowsBackForwardNavigationGestures = true
    }
}
