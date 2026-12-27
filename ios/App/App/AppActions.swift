import AppIntents
import Capacitor
import UIKit

/// Hands a shortcut or Siri request to the web app, which opens the matching
/// window. No URL scheme is registered, so only this app can send these.
enum AppAction {
    @MainActor
    static func open(_ action: String, query: [URLQueryItem] = []) {
        var address = URLComponents()
        address.scheme = "vaultedmoney"
        address.host = action
        address.queryItems = query.isEmpty ? nil : query
        guard let url = address.url else { return }
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
    }
}

/// For Siri and Shortcuts, including a "when I tap my card" automation. It only
/// fills in the form: the person checks it and saves.
struct AddTransactionIntent: AppIntent {
    static let title: LocalizedStringResource = "Add transaction"
    static let description = IntentDescription("Opens the form for a new transaction. Nothing is saved until you press Save.")
    static let openAppWhenRun = true

    @Parameter(title: "Amount", inclusiveRange: (0, 1_000_000_000_000))
    var amount: Double?
    @Parameter(title: "Payee") var payee: String?
    @Parameter(title: "Account") var account: String?

    @MainActor
    func perform() async throws -> some IntentResult {
        var query: [URLQueryItem] = []
        if let amount { query.append(URLQueryItem(name: "amount", value: String(amount))) }
        if let payee { query.append(URLQueryItem(name: "payee", value: payee)) }
        if let account { query.append(URLQueryItem(name: "account", value: account)) }
        AppAction.open("add-transaction", query: query)
        return .result()
    }
}

/// A card payment noted for the person to check later.
struct WaitingPayment: Codable {
    let id: String
    let amount: String
    let payee: String
    let card: String
    let date: String
    /// Money received. Missing in notes saved before this was added.
    var income: Bool? = nil
}

/// Kept in a file inside the app's own storage until the person saves or
/// discards each one. Not part of the ledger until then.
enum PaymentQueue {
    private static let lock = NSLock()
    private static var file: URL {
        let folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder.appendingPathComponent("waiting-payments.json")
    }

    static func all() throws -> [WaitingPayment] {
        lock.lock()
        defer { lock.unlock() }
        return try read()
    }

    static func add(_ payment: WaitingPayment) throws {
        try change { $0 + [payment] }
    }

    static func remove(_ id: String) throws {
        try change { $0.filter { $0.id != id } }
    }

    private static func read() throws -> [WaitingPayment] {
        guard FileManager.default.fileExists(atPath: file.path) else { return [] }
        return try JSONDecoder().decode([WaitingPayment].self, from: Data(contentsOf: file))
    }

    // A file that cannot be read throws, so it is never overwritten.
    private static func change(_ edit: ([WaitingPayment]) -> [WaitingPayment]) throws {
        lock.lock()
        defer { lock.unlock() }
        let data = try JSONEncoder().encode(edit(try read()))
        try data.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
}

/// The number in an amount as typed or as the card automation hands it over
/// ("€ 12,50", "EUR 8.00"), or nil when it is not an amount.
enum NotedAmount {
    static func checked(_ text: String) -> String? {
        let typed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        // Currency signs and codes may surround the figure; nothing else may.
        let figure = typed.replacingOccurrences(
            of: #"[A-Z]{0,3}\p{Sc}|\b[A-Z]{3}\b|\b(kr|Kr|Fr|Rs)\b\.?|zł|Kč|元"#,
            with: "",
            options: .regularExpression
        )
        let pattern = #"^[\s+-]*\d[\d.,'’\s]*-?\s*$"#
        guard figure.range(of: pattern, options: .regularExpression) != nil,
              figure.range(of: "[1-9]", options: .regularExpression) != nil
        else { return nil }
        // Only the number is kept: the account decides the currency.
        return figure.filter { !$0.isWhitespace }
    }
}

/// For a "when I tap my card" automation: notes the payment without opening the
/// app. The person checks it next time they do.
struct RecordCardPaymentIntent: AppIntent {
    static let title: LocalizedStringResource = "Record card payment"
    static let description = IntentDescription("Notes a card payment without opening the app. You check and save it later.")
    static let openAppWhenRun = false

    @Parameter(title: "Amount", inputOptions: String.IntentInputOptions(keyboardType: .numbersAndPunctuation))
    var amount: String
    @Parameter(title: "Payee") var payee: String?
    @Parameter(title: "Card") var card: String?

    func perform() async throws -> some IntentResult {
        guard let checked = NotedAmount.checked(amount) else {
            throw $amount.needsValueError("Enter a number, such as 12.50")
        }
        try PaymentQueue.add(WaitingPayment(
            id: UUID().uuidString,
            amount: checked,
            payee: payee ?? "",
            card: card ?? "",
            date: ISO8601DateFormatter().string(from: Date())
        ))
        return .result()
    }
}

/// For noting money spent by hand. "Record card payment" stays for the card
/// automation, which hands the amount over as text.
struct RecordExpenseIntent: AppIntent {
    static let title: LocalizedStringResource = "Record expense"
    static let description = IntentDescription("Notes money spent without opening the app. You check and save it later.")
    static let openAppWhenRun = false

    // A number, so Shortcuts asks with a number keypad.
    @Parameter(title: "Amount", inclusiveRange: (0, 1_000_000_000_000))
    var amount: Double
    @Parameter(title: "Payee") var payee: String?

    func perform() async throws -> some IntentResult {
        guard amount > 0 else {
            throw $amount.needsValueError("Enter a number, such as 12.50")
        }
        try PaymentQueue.add(WaitingPayment(
            id: UUID().uuidString,
            amount: String(amount),
            payee: payee ?? "",
            card: "",
            date: ISO8601DateFormatter().string(from: Date())
        ))
        return .result()
    }
}

/// The same for money received.
struct RecordIncomeIntent: AppIntent {
    static let title: LocalizedStringResource = "Record income"
    static let description = IntentDescription("Notes money received without opening the app. You check and save it later.")
    static let openAppWhenRun = false

    // A number, so Shortcuts asks with a number keypad.
    @Parameter(title: "Amount", inclusiveRange: (0, 1_000_000_000_000))
    var amount: Double
    @Parameter(title: "Payee") var payee: String?

    func perform() async throws -> some IntentResult {
        guard amount > 0 else {
            throw $amount.needsValueError("Enter a number, such as 12.50")
        }
        try PaymentQueue.add(WaitingPayment(
            id: UUID().uuidString,
            amount: String(amount),
            payee: payee ?? "",
            card: "",
            date: ISO8601DateFormatter().string(from: Date()),
            income: true
        ))
        return .result()
    }
}

/// JavaScript side: `src/lib/nativePayments.ts`.
@objc(VaultedPaymentsPlugin)
public class VaultedPaymentsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VaultedPaymentsPlugin"
    public let jsName = "VaultedPayments"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "list", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise)
    ]

    @objc func list(_ call: CAPPluginCall) {
        do {
            let payments = try PaymentQueue.all().map {
                [
                    "id": $0.id, "amount": $0.amount, "payee": $0.payee, "card": $0.card, "date": $0.date,
                    "income": $0.income ?? false
                ]
            }
            call.resolve(["payments": payments])
        } catch {
            call.reject("Could not read the waiting payments", nil, error)
        }
    }

    @objc func remove(_ call: CAPPluginCall) {
        do {
            try PaymentQueue.remove(call.getString("id") ?? "")
            call.resolve()
        } catch {
            call.reject("Could not remove the payment", nil, error)
        }
    }
}

struct VaultedShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: AddTransactionIntent(),
            phrases: [
                "Add a transaction to \(.applicationName)",
                "Record a payment in \(.applicationName)",
                "Add a transaction in \(.applicationName)",
                "Record a transaction in \(.applicationName)",
                "Add a payment to \(.applicationName)",
                "Add a payment in \(.applicationName)",
            ],
            shortTitle: "Add transaction",
            systemImageName: "plus"
        )
    }
}
