import { z } from "zod";
import {
  AttachmentTooLargeError,
  convertAttachment,
  UnreadableAttachmentError,
} from "@/utils/attachments/convertAttachment";
import { MAX_ATTACHMENT_BYTES } from "@/utils/attachments/limits";
import {
  ApiError,
  badRequest,
  fileResponse,
  json,
  noContent,
  notFound,
  parse,
} from "../http";
import type { RouteContext, RouteDef } from "../router";
import { getTransactionInLedger, requireLedger } from "./shared";

/**
 * A transaction's bill over the Local API (spec 036). The same rules as
 * attaching a file in the app: one bill per transaction (a new one replaces
 * it), 25 MB at most, small PDFs kept as they are, photos and large PDFs made
 * smaller. The body is JSON, so the file travels as base64.
 */

const uploadSchema = z
  .object({
    /** The file's name, with its extension: "receipt.pdf", "bill.jpg". */
    file_name: z.string().trim().min(1).max(200),
    /** The file's bytes, base64 encoded. */
    content_base64: z.string().min(1),
    /** MIME type, when the name has no telling extension. */
    content_type: z.string().trim().optional(),
  })
  .strict();

const deleteSchema = z
  .object({
    /** Required: removing a bill cannot be undone. */
    confirm_delete: z.boolean().default(false),
  })
  .strict();

/** The base64 itself: no data-URL prefix, no line breaks. */
export const cleanBase64 = (text: string) =>
  text.replace(/^data:[^,]*,/, "").replace(/\s/g, "");

export const decodeBase64 = (clean: string): Uint8Array<ArrayBuffer> => {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 === 1) {
    throw badRequest("content_base64 is not valid base64");
  }
  let binary: string;
  try {
    binary = atob(clean);
  } catch {
    throw badRequest("content_base64 is not valid base64");
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

export const tooLarge = (size: number) =>
  new ApiError(
    413,
    "payload_too_large",
    `The file is ${size} bytes. Files up to ${MAX_ATTACHMENT_BYTES} bytes (25 MB) can be attached.`,
  );

/** The transaction, checked to be in the ledger (404 otherwise). */
const transactionOf = async ({ params, services }: RouteContext) => {
  await requireLedger(services, params.ledgerId);
  return getTransactionInLedger(
    services,
    params.ledgerId,
    params.transactionId,
  );
};

const PATH = "/ledgers/:ledgerId/transactions/:transactionId/attachment";

export const attachmentRoutes: RouteDef[] = [
  {
    method: "PUT",
    path: PATH,
    summary:
      "Attach a bill (PDF or photo, base64) to a transaction, replacing any it has; mirrors the Bill field in the app",
    body: uploadSchema,
    handler: async (context) => {
      const transaction = await transactionOf(context);
      const upload = parse(uploadSchema, context.body);
      // Refuse before decoding: base64 is 4 characters for every 3 bytes.
      // Measured after removing line breaks and a data-URL prefix.
      const base64 = cleanBase64(upload.content_base64);
      const roughSize = Math.floor((base64.length * 3) / 4);
      if (roughSize > MAX_ATTACHMENT_BYTES + 3) throw tooLarge(roughSize);
      const bytes = decodeBase64(base64);
      if (bytes.length === 0) throw badRequest("The file is empty");

      let converted;
      try {
        converted = await convertAttachment(
          new File([bytes], upload.file_name, {
            type: upload.content_type ?? "",
          }),
        );
      } catch (problem) {
        if (problem instanceof AttachmentTooLargeError) {
          throw tooLarge(problem.sizeBytes);
        }
        if (problem instanceof UnreadableAttachmentError) {
          throw badRequest(
            "This file could not be read. Attach a PDF or a photo (JPEG, PNG, WebP, HEIC).",
          );
        }
        throw problem;
      }

      const dp = context.services.dataProvider;
      // The same bill on another transaction is allowed (the app asks first);
      // say where it is so a script can decide.
      const sameFile = (
        await dp.findAttachmentsByHash(
          context.params.ledgerId,
          converted.sha256,
        )
      )
        .map((a) => a.transaction_id)
        .filter((id) => id !== transaction.id);
      const info = await dp.saveAttachment({
        ...converted,
        transaction_id: transaction.id,
      });
      return json({ ...info, also_attached_to: sameFile }, 201);
    },
  },
  {
    method: "GET",
    path: PATH,
    summary:
      "Download a transaction's attached bill (the stored PDF or image file)",
    query: {
      format:
        "json for the bill's details (name, type, size, sha256) instead of the file",
    },
    handler: async (context) => {
      const transaction = await transactionOf(context);
      const attachment = await context.services.dataProvider.getAttachment(
        transaction.id,
      );
      if (!attachment) throw notFound(`Attachment of "${transaction.id}"`);
      const { data, ...info } = attachment;
      if (context.query.format === "json") return json(info);
      if (context.query.format !== undefined) {
        throw badRequest('format must be "json" or left out');
      }
      const bytes = new Uint8Array(data);
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      return fileResponse(
        btoa(binary),
        info.mime_type,
        info.file_name,
        "base64",
      );
    },
  },
  {
    method: "DELETE",
    path: PATH,
    summary:
      "Remove the bill attached to a transaction (requires confirm_delete; the transaction stays)",
    body: deleteSchema,
    handler: async (context) => {
      const transaction = await transactionOf(context);
      const { confirm_delete } = parse(deleteSchema, context.body ?? {});
      if (!confirm_delete) {
        throw badRequest("Set confirm_delete: true to remove the bill");
      }
      const dp = context.services.dataProvider;
      const has = await dp.listAttachmentTransactionIds([transaction.id]);
      if (has.length === 0) throw notFound(`Attachment of "${transaction.id}"`);
      await dp.deleteAttachment(transaction.id);
      return noContent();
    },
  },
];
