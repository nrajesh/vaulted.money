import Capacitor
import Foundation

/// Reads and writes files in a folder the person picked (iCloud Drive, "On
/// My iPhone", another provider). iOS only lets an app into such a folder
/// while it holds the folder's saved bookmark open, which the standard
/// Capacitor Filesystem plugin never does.
/// JavaScript side: `src/lib/nativeFolder.ts` (keep the two in step).
@objc(VaultedFolderPlugin)
public class VaultedFolderPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VaultedFolderPlugin"
    public let jsName = "VaultedFolder"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deleteBill", returnType: CAPPluginReturnPromise)
    ]

    private let queue = DispatchQueue(label: "com.vaultedmoney.folder")

    private enum FolderError: Error {
        case badBookmark
        case noAccess
        case badName
    }

    /// iOS can mark a saved bookmark stale (the folder moved, the system
    /// updated). The JavaScript side keeps the bookmark it first received, so
    /// the refreshed copy is kept here, keyed by that original.
    private let refreshedKey = "VaultedFolderRefreshedBookmarks"

    private func refreshedBookmarks() -> [String: String] {
        UserDefaults.standard.dictionary(forKey: refreshedKey) as? [String: String] ?? [:]
    }

    /// Opens the folder, runs `work`, and closes it again.
    private func withFolder<T>(bookmark: String, work: (URL) throws -> T) throws -> T {
        let current = refreshedBookmarks()[bookmark] ?? bookmark
        guard let data = Data(base64Encoded: current) else { throw FolderError.badBookmark }
        var stale = false
        guard let folder = try? URL(resolvingBookmarkData: data, options: [], relativeTo: nil, bookmarkDataIsStale: &stale) else {
            throw FolderError.badBookmark
        }
        guard folder.startAccessingSecurityScopedResource() else { throw FolderError.noAccess }
        defer { folder.stopAccessingSecurityScopedResource() }
        if stale, let fresh = try? folder.bookmarkData() {
            var all = refreshedBookmarks()
            all[bookmark] = fresh.base64EncodedString()
            UserDefaults.standard.set(all, forKey: refreshedKey)
        }
        return try work(folder)
    }

    /// The only subfolder allowed inside the picked folder (attached bills).
    private let allowedSubfolders: Set<String> = ["bills"]

    /// A bare file name only: never a path that could leave the folder. With a
    /// `subfolder`, it must be exactly one of the fixed names (no path), and
    /// is created only when writing.
    private func fileURL(in folder: URL, name: String, subfolder: String?, create: Bool) throws -> URL {
        guard !name.isEmpty, name != ".", name != "..", !name.contains("/"), !name.contains("\\") else {
            throw FolderError.badName
        }
        var directory = folder
        if let subfolder = subfolder {
            guard allowedSubfolders.contains(subfolder) else { throw FolderError.badName }
            directory = folder.appendingPathComponent(subfolder, isDirectory: true)
            if create {
                try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
            }
        }
        return directory.appendingPathComponent(name, isDirectory: false)
    }

    private func reject(_ call: CAPPluginCall, _ error: Error) {
        switch error {
        case FolderError.badBookmark:
            call.reject("The folder is no longer available. Pick it again.", "bookmark_invalid")
        case FolderError.noAccess:
            call.reject("No permission for this folder. Pick it again.", "no_access")
        case FolderError.badName:
            call.reject("Invalid file name.", "bad_name")
        default:
            call.reject(error.localizedDescription, "io_failed")
        }
    }

    @objc func write(_ call: CAPPluginCall) {
        guard let bookmark = call.getString("bookmark"),
              let name = call.getString("name"),
              let content = call.getString("content") else {
            call.reject("bookmark, name and content are required.")
            return
        }
        let subfolder = call.getString("subfolder")
        queue.async {
            do {
                try self.withFolder(bookmark: bookmark) { folder in
                    let target = try self.fileURL(in: folder, name: name, subfolder: subfolder, create: true)
                    var coordinationError: NSError?
                    var writeError: Error?
                    NSFileCoordinator().coordinate(writingItemAt: target, options: .forReplacing, error: &coordinationError) { url in
                        do {
                            try Data(content.utf8).write(to: url, options: .atomic)
                        } catch {
                            writeError = error
                        }
                    }
                    if let failure = coordinationError ?? writeError { throw failure }
                }
                call.resolve()
            } catch {
                self.reject(call, error)
            }
        }
    }

    /// Only an attached bill's own file may ever be deleted.
    private func isBillFile(_ name: String) -> Bool {
        name.range(of: "\\Avm-bill-[A-Za-z0-9-]+\\.json\\z", options: .regularExpression) != nil
    }

    @objc func deleteBill(_ call: CAPPluginCall) {
        guard let bookmark = call.getString("bookmark"),
              let name = call.getString("name") else {
            call.reject("bookmark and name are required.")
            return
        }
        let subfolder = call.getString("subfolder")
        queue.async {
            do {
                guard self.isBillFile(name) else { throw FolderError.badName }
                try self.withFolder(bookmark: bookmark) { folder in
                    let target = try self.fileURL(in: folder, name: name, subfolder: subfolder, create: false)
                    var coordinationError: NSError?
                    var deleteError: Error?
                    NSFileCoordinator().coordinate(writingItemAt: target, options: .forDeleting, error: &coordinationError) { url in
                        do {
                            try FileManager.default.removeItem(at: url)
                        } catch CocoaError.fileNoSuchFile {
                            // Already gone.
                        } catch {
                            deleteError = error
                        }
                    }
                    if let failure = coordinationError ?? deleteError { throw failure }
                }
                call.resolve()
            } catch {
                self.reject(call, error)
            }
        }
    }

    @objc func read(_ call: CAPPluginCall) {
        guard let bookmark = call.getString("bookmark"),
              let name = call.getString("name") else {
            call.reject("bookmark and name are required.")
            return
        }
        let subfolder = call.getString("subfolder")
        queue.async {
            do {
                let text: String = try self.withFolder(bookmark: bookmark) { folder in
                    let target = try self.fileURL(in: folder, name: name, subfolder: subfolder, create: false)
                    var coordinationError: NSError?
                    var result: Result<String, Error> = .failure(FolderError.noAccess)
                    NSFileCoordinator().coordinate(readingItemAt: target, options: [], error: &coordinationError) { url in
                        result = Result { try String(contentsOf: url, encoding: .utf8) }
                    }
                    if let failure = coordinationError { throw failure }
                    return try result.get()
                }
                call.resolve(["content": text])
            } catch {
                self.reject(call, error)
            }
        }
    }
}
