import { z } from "zod";
import { readAiApiKeyFromStorage } from "@/constants/aiApiKeyStorage";
import { consentDestination, hasAiConsent } from "@/utils/aiConsent";
import { isAiReady } from "@/utils/aiModels";
import { MAX_ATTACHMENT_BYTES } from "@/utils/attachments/limits";
import { readBillWithAi } from "@/utils/billScan/aiBillFields";
import {
  extractBillFields,
  type BillFields,
} from "@/utils/billScan/extractBillFields";
import { createBillReader } from "@/utils/billScan/readBillText";
import { ApiError, badRequest, json, parse } from "../http";
import type { RouteDef } from "../router";
import { cleanBase64, decodeBase64, tooLarge } from "./attachments";
import { requireLedger } from "./shared";

/**
 * Reads a bill the way "Scan bills" does (spec 036) and reports what it
 * found. Nothing is saved: a script adds the transaction (POST
 * /transactions) and attaches the file (PUT .../attachment) itself.
 * The bill is read on this computer; `use_ai: true` also sends its text to
 * the default AI provider, the same opt-in per request as categorising.
 */

const readSchema = z
  .object({
    /** The file's name, with its extension: "receipt.pdf", "bill.jpg". */
    file_name: z.string().trim().min(1).max(200),
    /** The file's bytes, base64 encoded. */
    content_base64: z.string().min(1),
    /** MIME type, when the name has no telling extension. */
    content_type: z.string().trim().optional(),
    /** How to read 03/04/2026. Default DMY. */
    date_order: z.enum(["DMY", "MDY"]).default("DMY"),
    /** No longer needed: every language is read at once. Kept for older scripts. */
    language: z.string().trim().default("en"),
    /** Ask the AI provider when the device reading is unsure. Sends the text. */
    use_ai: z.boolean().default(false),
    /** Return the text that was read, for your own parsing. */
    include_text: z.boolean().default(false),
  })
  .strict();

const describe = (fields: BillFields) => ({
  date: fields.date?.value.slice(0, 10) ?? null,
  payee: fields.payee?.value ?? null,
  payee_is_new: fields.payee?.isNew ?? null,
  amount: fields.amount?.value ?? null,
  confidence: {
    date: fields.date?.confidence ?? null,
    amount: fields.amount?.confidence ?? null,
    payee: fields.payee?.confidence ?? null,
  },
});

const unsure = (fields: BillFields) =>
  !fields.date ||
  fields.date.confidence === "low" ||
  !fields.amount ||
  fields.amount.confidence === "low" ||
  !fields.payee;

export const billRoutes: RouteDef[] = [
  {
    method: "POST",
    path: "/ledgers/:ledgerId/bills/read",
    summary:
      'Read a bill or receipt (PDF or photo, base64) and report its date, payee and amount; saves nothing (mirrors "Scan bills")',
    body: readSchema,
    handler: async ({ params, body, services }) => {
      const ledger = await requireLedger(services, params.ledgerId);
      const request = parse(readSchema, body);
      const base64 = cleanBase64(request.content_base64);
      const roughSize = Math.floor((base64.length * 3) / 4);
      if (roughSize > MAX_ATTACHMENT_BYTES + 3) throw tooLarge(roughSize);
      const bytes = decodeBase64(base64);
      if (bytes.length === 0) throw badRequest("The file is empty");
      const file = new File([bytes], request.file_name, {
        type: request.content_type ?? "",
      });
      if (
        !/\.(pdf|jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.name) &&
        !/^(image\/|application\/pdf)/.test(file.type)
      ) {
        throw badRequest(
          "Send a PDF or a photo (JPEG, PNG, WebP, HEIC) with its extension.",
        );
      }

      const dp = services.dataProvider;
      const payees = (await dp.getAllVendors(params.ledgerId)).map(
        (v) => v.name,
      );
      const reader = createBillReader();
      let text: string;
      try {
        text = await reader.read(file);
      } catch {
        throw badRequest("This file could not be read as a bill.");
      } finally {
        await reader.close();
      }
      let fields = extractBillFields(text, {
        dateOrder: request.date_order,
        payees,
        currency: ledger.currency,
      });
      let source: "device" | "ai" = "device";
      let currency: string | null = null;

      if (request.use_ai && unsure(fields) && text.trim()) {
        const provider = (await dp.getAIProviders()).find((p) => p.isDefault);
        const apiKey = provider ? readAiApiKeyFromStorage(provider.id) : "";
        if (!provider || !isAiReady(provider, apiKey)) {
          throw new ApiError(
            400,
            "ai_not_configured",
            "No default AI provider is configured, or it has no API key. Set one via /ai-providers, or call with use_ai=false.",
          );
        }
        if (!hasAiConsent(provider)) {
          throw new ApiError(
            409,
            "ai_permission_needed",
            `Sending to ${consentDestination(provider)} has not been allowed on this device. Allow it in the app (AI & agents), then try again.`,
          );
        }
        const found = await readBillWithAi(provider, apiKey, text);
        fields = {
          ...fields,
          ...(found.date &&
            fields.date?.confidence !== "high" && { date: found.date }),
          ...(found.amount &&
            fields.amount?.confidence !== "high" && { amount: found.amount }),
          ...(found.payee &&
            fields.payee?.confidence !== "high" && { payee: found.payee }),
        };
        currency = found.currency ?? null;
        source = "ai";
      }

      return json({
        ...describe(fields),
        currency,
        needs_check: unsure(fields),
        source,
        ...(source === "ai" && {
          sent_to_ai: "the text read from this bill (not the file)",
        }),
        ...(request.include_text && { text }),
      });
    },
  },
];
