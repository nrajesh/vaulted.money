import Foundation
import LocalAuthentication
import Security

/// The iOS side of SecureSecrets: one Keychain item per secret.
///
/// Two modes, chosen by the "App lock" switch:
///   - lock off: items readable whenever the phone is unlocked
///     (`WhenUnlockedThisDeviceOnly`), so they survive a passcode change;
///   - lock on: items need Face ID, Touch ID or the passcode
///     (`.userPresence`) and exist only while a passcode is set
///     (`WhenPasscodeSetThisDeviceOnly`). `.userPresence` keeps working when
///     fingers are added or Face ID is re-enrolled; `.biometryCurrentSet`
///     would not, so it is not used.
///
/// Items live under one of two Keychain services. Changing the switch writes
/// every item into the idle service in the new mode, reads each back, then
/// flips which service is active and deletes the old items. A crash before
/// the flip leaves the old items active; after it, the old copies are
/// removed the next time the store opens.
final class SecretStore {
    enum StoreError: Error {
        case locked
        case failed(OSStatus)
    }

    private let defaults = UserDefaults.standard
    private let services = ["com.vaultedmoney.secrets.a", "com.vaultedmoney.secrets.b"]
    private let requiredKey = "vm.lock.required"
    private let serviceKey = "vm.lock.service"

    /// Authenticated for this session (set by the plugin after Face ID or the
    /// passcode succeeds, dropped when the app locks).
    /// Read and written from the main thread and the Keychain queue.
    var sessionContext: LAContext? {
        get { contextLock.withLock { storedContext } }
        set { contextLock.withLock { storedContext = newValue } }
    }
    private let contextLock = NSLock()
    private var storedContext: LAContext?

    var lockRequired: Bool { defaults.bool(forKey: requiredKey) }

    private var activeService: String { services[defaults.integer(forKey: serviceKey) % 2] }
    private var idleService: String { services[(defaults.integer(forKey: serviceKey) + 1) % 2] }

    init() {
        // Finish a re-key that was interrupted after the flip.
        deleteAll(in: idleService)
    }

    // MARK: Reading

    /// Every secret in the active service. Throws `.locked` when the lock is
    /// on and there is no authenticated context. Returns nil when the phone
    /// discarded the items (passcode removed): they are deleted so the store
    /// can be used again.
    func readAll(context: LAContext?) throws -> [String: String]? {
        try readAll(service: activeService, protected: lockRequired, context: context)
    }

    private func readAll(service: String, protected: Bool, context: LAContext?) throws -> [String: String]? {
        if protected && context == nil { throw StoreError.locked }
        var query = baseQuery(service: service)
        query[kSecMatchLimit as String] = kSecMatchLimitAll
        query[kSecReturnAttributes as String] = true
        query[kSecReturnData as String] = true
        if let context { query[kSecUseAuthenticationContext as String] = context }

        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        switch status {
        case errSecSuccess:
            var secrets: [String: String] = [:]
            for item in (result as? [[String: Any]]) ?? [] {
                if let name = item[kSecAttrAccount as String] as? String,
                   let data = item[kSecValueData as String] as? Data,
                   let value = String(data: data, encoding: .utf8) {
                    secrets[name] = value
                }
            }
            return secrets
        case errSecItemNotFound:
            return [:]
        case errSecInteractionNotAllowed:
            // The phone is locked right now; not the same as lost secrets.
            throw StoreError.failed(status)
        case errSecAuthFailed, errSecDecode:
            // Passcode removed or the key discarded: the items cannot be
            // read again. Clear them so new secrets can be saved.
            deleteAll(in: service)
            return nil
        default:
            // Anything else (for example a missing entitlement in an unsigned
            // build) says nothing about the secrets: report it, delete nothing.
            throw StoreError.failed(status)
        }
    }

    func read(name: String) throws -> String {
        if lockRequired && sessionContext == nil { throw StoreError.locked }
        var query = baseQuery(service: activeService, name: name)
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        if let sessionContext { query[kSecUseAuthenticationContext as String] = sessionContext }
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        if status == errSecItemNotFound { return "" }
        guard status == errSecSuccess, let data = result as? Data,
              let value = String(data: data, encoding: .utf8) else {
            throw StoreError.failed(status)
        }
        return value
    }

    // MARK: Writing

    func write(name: String, value: String) throws {
        if lockRequired && sessionContext == nil { throw StoreError.locked }
        try write(name: name, value: value, service: activeService, protected: lockRequired, context: sessionContext)
    }

    private func write(name: String, value: String, service: String, protected: Bool, context: LAContext?) throws {
        let data = Data(value.utf8)
        // Update first: it is atomic, where delete-then-add could lose the
        // value if the app died in between.
        var lookup = baseQuery(service: service, name: name)
        if let context { lookup[kSecUseAuthenticationContext as String] = context }
        let updated = SecItemUpdate(lookup as CFDictionary, [kSecValueData as String: data] as CFDictionary)
        if updated == errSecSuccess { return }
        guard updated == errSecItemNotFound else { throw StoreError.failed(updated) }

        var add = baseQuery(service: service, name: name)
        add[kSecValueData as String] = data
        if protected {
            var error: Unmanaged<CFError>?
            guard let access = SecAccessControlCreateWithFlags(
                nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .userPresence, &error
            ) else { throw StoreError.failed(errSecParam) }
            add[kSecAttrAccessControl as String] = access
            if let context { add[kSecUseAuthenticationContext as String] = context }
        } else {
            add[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        }
        let status = SecItemAdd(add as CFDictionary, nil)
        guard status == errSecSuccess else { throw StoreError.failed(status) }
    }

    func remove(name: String) throws {
        let status = SecItemDelete(baseQuery(service: activeService, name: name) as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else {
            throw StoreError.failed(status)
        }
    }

    /// The phone's passcode is gone and with it the key to every protected
    /// item: delete them and go back to the unlocked mode.
    func discardAll() {
        deleteAll(in: activeService)
        defaults.set(false, forKey: requiredKey)
        sessionContext = nil
    }

    // MARK: Switching the lock on or off

    /// Moves every secret into the other mode, safely (see the type comment).
    /// `context` must already be authenticated.
    func rekey(required: Bool, context: LAContext) throws {
        guard let current = try readAll(service: activeService, protected: lockRequired, context: lockRequired ? context : nil) else {
            // Nothing readable: start clean in the new mode.
            defaults.set(required, forKey: requiredKey)
            return
        }
        let target = idleService
        deleteAll(in: target)
        for (name, value) in current {
            try write(name: name, value: value, service: target, protected: required, context: context)
        }
        // Prove each copy before the old one goes.
        guard let copied = try readAll(service: target, protected: required, context: required ? context : nil),
              copied == current else {
            deleteAll(in: target)
            throw StoreError.failed(errSecDecode)
        }
        let oldService = activeService
        defaults.set((defaults.integer(forKey: serviceKey) + 1) % 2, forKey: serviceKey)
        defaults.set(required, forKey: requiredKey)
        deleteAll(in: oldService)
    }

    // MARK: Helpers

    private func baseQuery(service: String, name: String? = nil) -> [String: Any] {
        var query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service
        ]
        if let name { query[kSecAttrAccount as String] = name }
        return query
    }

    private func deleteAll(in service: String) {
        SecItemDelete(baseQuery(service: service) as CFDictionary)
    }
}
