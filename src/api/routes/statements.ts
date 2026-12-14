import { z } from "zod";
import { pdfPasswordProblem } from "@/utils/attachments/pdfjs";
import { matchPayee } from "@/utils/billScan/extractBillFields";
import { forAccountKind } from "@/utils/statementImport/forAccountKind";
import { parseStatement } from "@/utils/statementImport/parseStatement";
import {
  readStatementPdf,
  MAX_STATEMENT_PAGES,
  StatementHasNoTextError,
  StatementTooLongError,
} from "@/utils/statementImport/readStatementPdf";
import {
  alreadyInAccount,
  saveStatementRows,
} from "@/utils/statementImport/saveStatementRows";
import { formatDateToYYYYMMDD } from "@/lib/utils";
import { ApiError, badRequest, json, notFound, parse } from "../http";
import type { RouteDef } from "../router";
import { cleanBase64, decodeBase64, tooLarge } from "./attachments";
import { loadAccountResources, requireLedger } from "./shared";

/** Statements run long; a little over the bill limit. */
const MAX_STATEMENT_BYTES = 40 * 1024 * 1024;

const importSchema = z
  .object({
    /** The file's name: "statement.pdf". */
    file_name: z.string().trim().min(1).max(200),
    /** The PDF's bytes, base64 encoded. */
    content_base64: z.string().min(1),
    /** The PDF's password, if it has one. Used to open it, never stored. */
    password: z.string().min(1).optional(),
    /** The account this statement is for (its name). */
    account: z.string().trim().min(1),
    /** Category for every added row. */
    category: z.string().trim().min(1).default("Uncategorized"),
    /** Sub-category for every added row; must belong to `category`. */
    sub_category: z.string().trim().min(1).optional(),
    /** How to read 03/04/2026 when no date in the statement settles it. Default DMY. */
    date_order: z.enum(["DMY", "MDY"]).default("DMY"),
    /** Report what would be added without adding it. */
    dry_run: z.boolean().default(false),
    /** Also add rows that look already entered (same day and amount). */
    include_duplicates: z.boolean().default(false),
  })
  .strict();

/**
 * Reads a bank statement PDF the way "Import bank statement" does and adds
 * its transactions. Shares the parser, the card rule, the duplicate check
 * and the save (one Change history entry) with the app.
 */
export const statementRoutes: RouteDef[] = [
  {
    method: "POST",
    path: "/ledgers/:ledgerId/statements/import",
    summary:
      'Import a bank statement PDF (base64, optional password): reads every transaction row and adds them to an account; dry_run previews (mirrors "Import bank statement")',
    body: importSchema,
    handler: async ({ params, body, services }) => {
      await requireLedger(services, params.ledgerId);
      const request = parse(importSchema, body);
      const dp = services.dataProvider;

      const account = (
        await loadAccountResources(services, params.ledgerId)
      ).find((a) => a.name.toLowerCase() === request.account.toLowerCase());
      if (!account) throw notFound(`Account "${request.account}"`);
      if (
        request.category !== "Uncategorized" &&
        !(await dp.getUserCategories(params.ledgerId)).some(
          (c) => c.name === request.category,
        )
      ) {
        throw notFound(`Category "${request.category}"`);
      }
      if (request.sub_category) {
        const categoryId = (await dp.getUserCategories(params.ledgerId)).find(
          (c) => c.name === request.category,
        )?.id;
        const known = (await dp.getSubCategories(params.ledgerId)).some(
          (sub) =>
            sub.category_id === categoryId && sub.name === request.sub_category,
        );
        if (!known) {
          throw notFound(
            `Sub-category "${request.sub_category}" in "${request.category}"`,
          );
        }
      }

      const base64 = cleanBase64(request.content_base64);
      const roughSize = Math.floor((base64.length * 3) / 4);
      if (roughSize > MAX_STATEMENT_BYTES + 3) throw tooLarge(roughSize);
      const bytes = decodeBase64(base64);
      if (bytes.length === 0) throw badRequest("The file is empty");
      if (!/\.pdf$/i.test(request.file_name)) {
        throw badRequest(
          "Send the statement as a PDF (file_name ending .pdf).",
        );
      }

      let pages;
      try {
        ({ pages } = await readStatementPdf(
          bytes.buffer.slice(
            bytes.byteOffset,
            bytes.byteOffset + bytes.byteLength,
          ) as ArrayBuffer,
          request.password,
        ));
      } catch (error) {
        const problem = pdfPasswordProblem(error);
        if (problem === "needed") {
          throw new ApiError(
            400,
            "password_needed",
            "This PDF is protected. Send its password in `password`.",
          );
        }
        if (problem === "wrong") {
          throw new ApiError(
            400,
            "wrong_password",
            "That password did not open the PDF.",
          );
        }
        if (error instanceof StatementTooLongError) {
          throw badRequest(
            `This statement has ${error.pageCount} pages; at most ${MAX_STATEMENT_PAGES} can be read. Download a shorter period.`,
          );
        }
        if (error instanceof StatementHasNoTextError) {
          throw badRequest(
            "This PDF is a scan with no text to read. Download the statement from the bank's website or app instead.",
          );
        }
        throw badRequest("This PDF could not be read.");
      }

      const rows = forAccountKind(
        parseStatement(pages, { dateOrder: request.date_order }),
        account.type === "Credit Card",
      );
      if (rows.length === 0) {
        throw badRequest("No transactions were found in this PDF.");
      }

      const payees = (await dp.getAllVendors(params.ledgerId)).map(
        (v) => v.name,
      );
      const existing = await dp.getTransactions(params.ledgerId);
      const duplicates = alreadyInAccount(
        rows.map((row) => ({
          index: row.index,
          date: formatDateToYYYYMMDD(row.date),
          amount: row.amount,
        })),
        existing.map((tx) => ({
          ...tx,
          date: formatDateToYYYYMMDD(tx.date),
        })),
        account.name,
      );

      const planned = rows.map((row) => {
        const payee = matchPayee(row.payee, payees) ?? row.payee;
        return {
          date: formatDateToYYYYMMDD(row.date),
          payee,
          amount: row.amount,
          description: row.description,
          already_in_account: duplicates.has(row.index),
          needs_check: !row.signSure || row.dateUnclear || !payee,
          // Why, in the words the app's red rows use: "sign" (in or out is
          // unclear), "date" (day and month may be swapped), "payee" (none).
          check_reasons: [
            ...(!row.signSure ? ["sign"] : []),
            ...(row.dateUnclear ? ["date"] : []),
            ...(!payee ? ["payee"] : []),
          ],
        };
      });
      // A row without a payee cannot be added; it is reported instead.
      const toAdd = planned.filter(
        (row) =>
          row.payee && (request.include_duplicates || !row.already_in_account),
      );

      let added = 0;
      if (!request.dry_run && toAdd.length > 0) {
        const result = await saveStatementRows(
          dp,
          params.ledgerId,
          toAdd.map((row) => ({
            date: new Date(`${row.date}T12:00:00`).toISOString(),
            vendor: row.payee,
            amount: row.amount,
            remarks: row.description,
            ...(request.sub_category && {
              sub_category: request.sub_category,
            }),
          })),
          {
            account: account.name,
            currency: account.currency,
            category: request.category,
          },
        );
        added = result.added.length;
      }

      return json({
        dry_run: request.dry_run,
        account: account.name,
        category: request.category,
        sub_category: request.sub_category ?? null,
        found: planned.length,
        would_add: toAdd.length,
        added,
        skipped_already_in_account: request.include_duplicates
          ? 0
          : planned.filter((row) => row.already_in_account).length,
        skipped_without_payee: planned.filter((row) => !row.payee).length,
        rows: planned,
      });
    },
  },
];
