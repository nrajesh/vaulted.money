package com.vaultedmoney.app;

import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;
import androidx.documentfile.provider.DocumentFile;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Reads and writes files in a folder the person picked (Downloads, Drive,
 * Dropbox, an SD card). Android only keeps access to such a folder after the
 * app asks to keep it, and the standard Filesystem plugin cannot write into one
 * at all. JavaScript side: src/lib/nativeFolder.ts (keep the two in step). The
 * folder's "bookmark" here is its tree address.
 */
@CapacitorPlugin(name = "VaultedFolder")
public class VaultedFolderPlugin extends Plugin {

    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    /** Keeps access to the picked folder across app restarts. */
    @PluginMethod
    public void persist(PluginCall call) {
        String bookmark = call.getString("bookmark");
        if (bookmark == null) {
            call.reject("bookmark is required.");
            return;
        }
        try {
            getContext().getContentResolver().takePersistableUriPermission(
                Uri.parse(bookmark),
                Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            );
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not keep access to the folder.", "no_access", e);
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        String bookmark = call.getString("bookmark");
        String name = call.getString("name");
        String content = call.getString("content");
        String subfolder = call.getString("subfolder");
        if (bookmark == null || name == null || content == null) {
            call.reject("bookmark, name and content are required.");
            return;
        }
        worker.execute(() -> {
            try {
                DocumentFile folder = folder(bookmark);
                requireBareName(name);
                folder = inSubfolder(folder, subfolder, true);
                DocumentFile file = folder.findFile(name);
                if (file == null) {
                    file = folder.createFile("application/octet-stream", name);
                }
                if (file == null) {
                    call.reject("Could not create the file.", "io_failed");
                    return;
                }
                // "wt" truncates, so a shorter file never keeps old bytes.
                try (OutputStream out = getContext().getContentResolver().openOutputStream(file.getUri(), "wt")) {
                    if (out == null) {
                        call.reject("Could not open the file.", "io_failed");
                        return;
                    }
                    out.write(content.getBytes(StandardCharsets.UTF_8));
                }
                call.resolve();
            } catch (FolderException e) {
                call.reject(e.getMessage(), e.code);
            } catch (Exception e) {
                call.reject(e.getMessage(), "io_failed", e);
            }
        });
    }

    @PluginMethod
    public void read(PluginCall call) {
        String bookmark = call.getString("bookmark");
        String name = call.getString("name");
        String subfolder = call.getString("subfolder");
        if (bookmark == null || name == null) {
            call.reject("bookmark and name are required.");
            return;
        }
        worker.execute(() -> {
            try {
                DocumentFile folder = folder(bookmark);
                requireBareName(name);
                folder = inSubfolder(folder, subfolder, false);
                DocumentFile file = folder.findFile(name);
                if (file == null) {
                    call.reject("File not found.", "not_found");
                    return;
                }
                ContentResolver resolver = getContext().getContentResolver();
                try (InputStream in = resolver.openInputStream(file.getUri())) {
                    if (in == null) {
                        call.reject("Could not open the file.", "io_failed");
                        return;
                    }
                    ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                    byte[] chunk = new byte[8192];
                    int read;
                    while ((read = in.read(chunk)) != -1) {
                        buffer.write(chunk, 0, read);
                    }
                    JSObject result = new JSObject();
                    result.put("content", buffer.toString("UTF-8"));
                    call.resolve(result);
                }
            } catch (FolderException e) {
                call.reject(e.getMessage(), e.code);
            } catch (Exception e) {
                call.reject(e.getMessage(), "io_failed", e);
            }
        });
    }

    /** Deletes an attached bill's own file; any other name is refused, and one already gone is fine. */
    @PluginMethod
    public void deleteBill(PluginCall call) {
        String bookmark = call.getString("bookmark");
        String name = call.getString("name");
        String subfolder = call.getString("subfolder");
        if (bookmark == null || name == null) {
            call.reject("bookmark and name are required.");
            return;
        }
        worker.execute(() -> {
            try {
                if (!name.matches("vm-bill-[A-Za-z0-9-]+\\.json")) {
                    throw new FolderException("Invalid file name.", "bad_name");
                }
                DocumentFile file = inSubfolder(folder(bookmark), subfolder, false).findFile(name);
                if (file != null && !file.delete()) {
                    call.reject("Could not delete the file.", "io_failed");
                    return;
                }
                call.resolve();
            } catch (FolderException e) {
                if (e.code.equals("not_found")) {
                    call.resolve(); // No bills folder, so nothing to delete.
                } else {
                    call.reject(e.getMessage(), e.code);
                }
            } catch (Exception e) {
                call.reject(e.getMessage(), "io_failed", e);
            }
        });
    }

    private DocumentFile folder(String bookmark) throws FolderException {
        DocumentFile folder = DocumentFile.fromTreeUri(getContext(), Uri.parse(bookmark));
        if (folder == null || !folder.exists() || !folder.isDirectory()) {
            throw new FolderException("The folder is no longer available. Pick it again.", "bookmark_invalid");
        }
        if (!folder.canWrite()) {
            throw new FolderException("No permission for this folder. Pick it again.", "no_access");
        }
        return folder;
    }

    /** A bare file name only: never a path that could leave the folder. */
    private void requireBareName(String name) throws FolderException {
        if (name.isEmpty() || name.equals(".") || name.equals("..") || name.contains("/") || name.contains("\\")) {
            throw new FolderException("Invalid file name.", "bad_name");
        }
    }

    /**
     * The one fixed subfolder (attached bills) inside the picked folder, or the
     * folder itself when none is asked for. Any other name is refused, and the
     * subfolder is created only when writing; reading a missing one is "not found".
     */
    private DocumentFile inSubfolder(DocumentFile folder, String subfolder, boolean create) throws FolderException {
        if (subfolder == null) {
            return folder;
        }
        if (!subfolder.equals("bills")) {
            throw new FolderException("Invalid file name.", "bad_name");
        }
        DocumentFile child = folder.findFile(subfolder);
        if (child == null && create) {
            child = folder.createDirectory(subfolder);
        }
        if (child == null) {
            throw new FolderException("File not found.", "not_found");
        }
        if (!child.isDirectory()) {
            throw new FolderException("Could not open the bills folder.", "io_failed");
        }
        return child;
    }

    private static class FolderException extends Exception {

        final String code;

        FolderException(String message, String code) {
            super(message);
            this.code = code;
        }
    }
}
