import { describe, expect, it } from "vitest";
import {
  CHART_MARGIN_Y,
  NODE_PADDING,
  flowChartHeight,
} from "./flowChartHeight";

const perNode = NODE_PADDING + 16;
const heightFor = (fullestColumn: number) =>
  fullestColumn * perNode + 2 * CHART_MARGIN_Y;

describe("flowChartHeight", () => {
  it("has a floor for an empty or tiny chart", () => {
    expect(flowChartHeight([], 0)).toBe(160);
    expect(flowChartHeight([{ source: 0, target: 1 }], 2)).toBe(160);
  });

  it("sizes by the fullest column, not by the number of nodes", () => {
    // Income (0) -> Account (1) -> eleven expense categories (2..12).
    const links = [{ source: 0, target: 1 }];
    for (let category = 2; category <= 12; category++) {
      links.push({ source: 1, target: category });
    }
    expect(flowChartHeight(links, 13)).toBe(heightFor(11));
    // Thirteen nodes at one per row would have asked for much more.
    expect(flowChartHeight(links, 13)).toBeLessThan(13 * perNode);
  });

  it("puts a node that only spends money in the first column", () => {
    // Two accounts and no income: both are start nodes; their five
    // categories are the fullest column.
    const links = [
      { source: 0, target: 2 },
      { source: 0, target: 3 },
      { source: 1, target: 4 },
      { source: 1, target: 5 },
      { source: 1, target: 6 },
    ];
    expect(flowChartHeight(links, 7)).toBe(heightFor(5));
  });

  it("moves a node with no outgoing flow to the last column", () => {
    // Transfer In (0) -> Account (1) -> Transfer Out (2), and Income (3) ->
    // Account (1) -> Groceries (4): the last column holds two sinks.
    const links = [
      { source: 0, target: 1 },
      { source: 3, target: 1 },
      { source: 1, target: 2 },
      { source: 1, target: 4 },
    ];
    expect(flowChartHeight(links, 5)).toBe(160);
    const many = [...links];
    for (let extra = 5; extra < 12; extra++)
      many.push({ source: 1, target: extra });
    expect(flowChartHeight(many, 12)).toBe(heightFor(9));
  });
});
