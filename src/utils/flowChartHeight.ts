const MIN_CHART_HEIGHT = 160;
export const CHART_MARGIN_Y = 12;

/** Space between two nodes of a column, and the least a node takes. */
export const NODE_PADDING = 24;
const MIN_NODE_SPACE = 16;

/**
 * How tall the Money flow chart needs to be. The chart is as tall as its
 * fullest column (income sources, accounts, expense categories), not as the
 * number of nodes in all of them: a column of eleven categories next to one
 * income source needs room for eleven labels, and no more.
 *
 * Columns follow how the chart lays them out: a node with no incoming flow
 * is in the first column, a node with no outgoing flow in the last, and
 * every other node one column after the latest of its sources.
 */
export const flowChartHeight = (
  links: { source: number; target: number }[],
  nodeCount: number,
): number => {
  if (nodeCount === 0) return MIN_CHART_HEIGHT;
  const depth = new Array<number>(nodeCount).fill(0);
  // Longest path from a start node; nodeCount passes settle any chain.
  for (let pass = 0; pass < nodeCount; pass++) {
    let changed = false;
    for (const link of links) {
      if (depth[link.target] < depth[link.source] + 1) {
        depth[link.target] = depth[link.source] + 1;
        changed = true;
      }
    }
    if (!changed) break;
  }
  const hasOutgoing = new Set(links.map((link) => link.source));
  const lastColumn = Math.max(...depth);
  const perColumn = new Map<number, number>();
  depth.forEach((d, node) => {
    const column = hasOutgoing.has(node) ? d : lastColumn;
    perColumn.set(column, (perColumn.get(column) ?? 0) + 1);
  });
  const fullest = Math.max(...perColumn.values());
  return Math.max(
    MIN_CHART_HEIGHT,
    fullest * (NODE_PADDING + MIN_NODE_SPACE) + 2 * CHART_MARGIN_Y,
  );
};
