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
    static let openAppWhenRun = true

    @Parameter(title: "Amount") var amount: Double?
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

struct VaultedShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: AddTransactionIntent(),
            phrases: [
                "Add a transaction to \(.applicationName)",
                "Record a payment in \(.applicationName)",
            ],
            shortTitle: "Add transaction",
            systemImageName: "plus"
        )
    }
}
