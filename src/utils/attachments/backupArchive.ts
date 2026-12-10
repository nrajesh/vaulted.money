import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import type { AttachmentInfo, AttachmentMimeType } from "@/types/dataProvider";
import { sha256Hex } from "./hash";

/**
 * Backups with attached bills (spec 036): a zip holding
 *   backup.json            the usual backup (envelope), unchanged
 *   manifest.json          one entry per bill: its details and where it is
 *   attachments/<id>.<ext> the bills, named by their own id
 * Bills are named by id, never by date, payee or amount, so two bills that
 * look alike never collide. Encrypted backups stay text: the zip is carried
 * inside, base64, behind ENCRYPTED_ZIP_PREFIX.
 */

export const BACKUP_JSON = "backup.json";
export const MANIFEST_JSON = "manifest.json";
/** Marks a decrypted backup whose plaintext is a zip, not JSON. */
export const ENCRYPTED_ZIP_PREFIX = "VMZIP1:";

const EXTENSIONS: Record<AttachmentMimeType, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "application/pdf": "pdf",
};

/** A bill as it travels in a backup. */
export interface BackupAttachment {
  info: AttachmentInfo;
  /** Hash of the stored bytes, to catch a damaged file. */
  data_sha256: string;
  data: ArrayBuffer;
}

interface ManifestEntry extends AttachmentInfo {
  path: string;
  data_sha256: string;
}

export const isZip = (bytes: Uint8Array) =>
  bytes.length > 3 && bytes[0] === 0x50 && bytes[1] === 0x4b;

export const buildBackupArchive = (
  envelope: unknown,
  attachments: BackupAttachment[],
): Uint8Array => {
  const files: Record<string, Uint8Array> = {
    [BACKUP_JSON]: strToU8(JSON.stringify(envelope)),
  };
  const manifest: ManifestEntry[] = attachments.map(
    ({ info, data_sha256, data }) => {
      const path = `attachments/${info.id}.${EXTENSIONS[info.mime_type] ?? "bin"}`;
      // Already compressed (WebP, JPEG, PDF): store, don't deflate again.
      files[path] = new Uint8Array(data);
      return { ...info, path, data_sha256 };
    },
  );
  files[MANIFEST_JSON] = strToU8(
    JSON.stringify({ version: 1, attachments: manifest }),
  );
  return zipSync(files, { level: 0 });
};

const ID = /^[A-Za-z0-9-]{1,64}$/;
const MIME_TYPES = new Set(Object.keys(EXTENSIONS));

/** A manifest entry comes from a file: accept only well-formed details. */
export const isValidInfo = (info: Partial<AttachmentInfo>) =>
  typeof info.id === "string" &&
  ID.test(info.id) &&
  typeof info.transaction_id === "string" &&
  ID.test(info.transaction_id) &&
  MIME_TYPES.has(info.mime_type as string) &&
  typeof info.file_name === "string" &&
  !/[\\/]/.test(info.file_name) &&
  info.file_name.length <= 255;

/** Result of reading a zip backup. */
export interface ReadArchive {
  backupText: string;
  attachments: BackupAttachment[];
  /** Manifest entries whose file is missing, renamed or damaged. */
  notFound: number;
}

/**
 * Reads a zip backup. A bill whose file is missing, renamed beyond its id, or
 * damaged is skipped and counted; it never stops the rest. A file moved to
 * another folder is still found by its id.
 */
export const readBackupArchive = async (
  bytes: Uint8Array,
): Promise<ReadArchive> => {
  const files = unzipSync(bytes);
  const backup = files[BACKUP_JSON];
  if (!backup) throw new Error("Invalid data format");
  let manifest: ManifestEntry[] = [];
  try {
    const parsed = JSON.parse(strFromU8(files[MANIFEST_JSON] ?? strToU8("{}")));
    if (Array.isArray(parsed?.attachments)) manifest = parsed.attachments;
  } catch {
    manifest = [];
  }
  const byBaseName = new Map<string, Uint8Array>();
  for (const [name, data] of Object.entries(files)) {
    byBaseName.set(name.split("/").pop()!, data);
  }

  const attachments: BackupAttachment[] = [];
  let notFound = 0;
  for (const entry of manifest) {
    const { path, data_sha256, ...info } = entry;
    const base = typeof path === "string" ? path.split("/").pop()! : "";
    const file = files[path] ?? byBaseName.get(base);
    if (!file || !isValidInfo(info)) {
      notFound += 1;
      continue;
    }
    const data = file.slice().buffer as ArrayBuffer;
    if (data_sha256 && (await sha256Hex(data)) !== data_sha256) {
      notFound += 1;
      continue;
    }
    attachments.push({ info: info as AttachmentInfo, data_sha256, data });
  }
  return { backupText: strFromU8(backup), attachments, notFound };
};

const toBase64 = (bytes: Uint8Array) => {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
};

const fromBase64 = (text: string) => {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

/** Plaintext to encrypt for a zip backup. */
export const zipToEncryptablePlaintext = (zip: Uint8Array) =>
  ENCRYPTED_ZIP_PREFIX + toBase64(zip);

/** The zip inside decrypted plaintext, or null when the plaintext is JSON. */
export const zipFromDecryptedPlaintext = (plaintext: string) =>
  plaintext.startsWith(ENCRYPTED_ZIP_PREFIX)
    ? fromBase64(plaintext.slice(ENCRYPTED_ZIP_PREFIX.length))
    : null;
