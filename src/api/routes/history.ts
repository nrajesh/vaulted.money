/** Read-only access to the history of bulk actions. Undo stays in the app. */
import { json, notFound } from "../http";
import type { RouteDef } from "../router";
import { requireLedger } from "./shared";

export const historyRoutes: RouteDef[] = [
  {
    method: "GET",
    path: "/ledgers/:ledgerId/history",
    summary: "List the change history of bulk actions",
    handler: async ({ params, services }) => {
      await requireLedger(services, params.ledgerId);
      const runs = await services.dataProvider.listChangeRuns(params.ledgerId);
      return json({
        items: runs.map(({ rows, ...run }) => ({
          ...run,
          transaction_count: rows.length,
        })),
      });
    },
  },
  {
    method: "GET",
    path: "/ledgers/:ledgerId/history/:runId",
    summary: "Get one change history run with its transactions",
    handler: async ({ params, services }) => {
      await requireLedger(services, params.ledgerId);
      const run = await services.dataProvider.getChangeRun(params.runId);
      if (!run || run.ledger_id !== params.ledgerId) {
        throw notFound(`History run "${params.runId}"`);
      }
      return json({ ...run, transaction_count: run.rows.length });
    },
  },
];
