import { ChartFigure } from "@/components/charts/ChartFigure";
import { useTranslation } from "react-i18next";
import React from "react";
import {
  ThemedCard,
  ThemedCardContent,
  ThemedCardDescription,
  ThemedCardHeader,
  ThemedCardTitle,
} from "@/components/ThemedCard";
import { ResponsiveContainer, Sankey, Tooltip } from "recharts";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useElementWidth } from "@/hooks/useElementWidth";
import {
  CHART_MARGIN_Y,
  NODE_PADDING,
  flowChartHeight,
} from "@/utils/flowChartHeight";

import { Transaction } from "@/data/finance-data";
import { Payee } from "@/components/dialogs/AddEditPayeeDialog";

// The Charts page's colours, so a category looks the same here as in the
// spending ring.
const FLOW_COLOURS = [
  "#6366f1",
  "#ec4899",
  "#22c55e",
  "#f59e0b",
  "#06b6d4",
  "#8b5cf6",
  "#ef4444",
  "#14b8a6",
  "#f97316",
  "#3b82f6",
];

/** A colour that stays the same for a name from one render to the next. */
const colourFor = (name = "") => {
  // Money coming in is always green, never the red a hash might pick.
  if (name.startsWith("Income")) return "#10b981";
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return FLOW_COLOURS[hash % FLOW_COLOURS.length];
};

/**
 * A flow between two nodes, shaded from the colour of where the money came
 * from to the colour of where it went.
 */
const FlowLink = (props: {
  sourceX?: number;
  targetX?: number;
  sourceY?: number;
  targetY?: number;
  sourceControlX?: number;
  targetControlX?: number;
  linkWidth?: number;
  index?: number;
  payload?: { source?: { name: string }; target?: { name: string } };
}) => {
  const {
    sourceX = 0,
    targetX = 0,
    sourceY = 0,
    targetY = 0,
    sourceControlX = 0,
    targetControlX = 0,
    linkWidth = 0,
    index = 0,
    payload,
  } = props;
  const gradientId = `flow-link-${index}`;
  return (
    <g>
      <defs>
        <linearGradient
          id={gradientId}
          gradientUnits="userSpaceOnUse"
          x1={sourceX}
          x2={targetX}
        >
          <stop offset="0" stopColor={colourFor(payload?.source?.name)} />
          <stop offset="1" stopColor={colourFor(payload?.target?.name)} />
        </linearGradient>
      </defs>
      <path
        d={`M${sourceX},${sourceY} C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={Math.max(linkWidth, 1)}
        strokeOpacity={0.5}
      />
    </g>
  );
};

/**
 * A node with its name beside it, so the chart reads without hovering:
 * income on the left, accounts in the middle, where the money went on the
 * right. Node names are "Income: Salary", "Account: Savings" and so on.
 */
const FlowNode = (props: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: { name: string };
}) => {
  const { x = 0, y = 0, width = 0, height = 0, payload } = props;
  const [kind, ...rest] = (payload?.name ?? "").split(": ");
  const label = rest.join(": ") || kind;
  const onLeft = kind === "Income";
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={Math.max(height, 2)}
        rx={2}
        fill={colourFor(payload?.name)}
      />
      <text
        x={onLeft ? x - 8 : x + width + 8}
        y={y + height / 2}
        textAnchor={onLeft ? "end" : "start"}
        dominantBaseline="middle"
        className="fill-slate-700 text-[10px] font-medium dark:fill-slate-200"
      >
        {label}
      </text>
    </g>
  );
};

/**
 * Below this width the chart's labels collide, so a ranked list shows instead.
 * A phone turned sideways has about 540 to 600 left and gets the chart.
 */
const LIST_BELOW_WIDTH = 520;
/** Under this one the names get less room beside the chart. */
const ROOMY_WIDTH = 640;
const LIST_LENGTH = 10;

/** "Income: Salary" becomes "Salary"; the chart's node names carry their kind. */
const plainName = (name = "") => name.split(": ").slice(1).join(": ") || name;

interface SankeyChartProps {
  transactions: Transaction[];
  accounts: Payee[];
}

const SankeyChart: React.FC<SankeyChartProps> = ({
  transactions,
  accounts,
}) => {
  const { formatCurrency, convertBetweenCurrencies, selectedCurrency } =
    useCurrency();
  const { t } = useTranslation();
  const [contentRef, contentWidth] = useElementWidth<HTMLDivElement>();
  // 0 until measured (and in tests): draw the chart, which is the default.
  const showList = contentWidth > 0 && contentWidth < LIST_BELOW_WIDTH;
  const tight = contentWidth > 0 && contentWidth < ROOMY_WIDTH;

  const { sankeyData, chartHeight } = React.useMemo(() => {
    // Only names that carry money get a node: an account with no flow would
    // be a label with no ribbon, and each one made the chart taller.
    const incomeCategories = new Set<string>();
    const expenseCategories = new Set<string>();
    const accountNames = new Set(accounts.map((a) => a.name));
    let hasTransfers = false;

    transactions.forEach((t) => {
      if (t.category === "Transfer") {
        hasTransfers = true;
      } else if (t.amount > 0) {
        incomeCategories.add(t.category);
      } else {
        expenseCategories.add(t.category);
      }
    });

    const candidates = [
      ...[...incomeCategories].map((name) => `Income: ${name}`),
      ...[...accountNames].map((name) => `Account: ${name}`),
      ...[...expenseCategories].map((name) => `Expense: ${name}`),
      ...(hasTransfers ? ["Transfer Out", "Transfer In"] : []),
    ];
    const candidateNames = new Set(candidates);

    // Define links, summing the amounts between the same two nodes.
    const linkTotals = new Map<
      string,
      { source: string; target: string; value: number }
    >();
    transactions.forEach((t) => {
      const convertedAmount = Math.abs(
        convertBetweenCurrencies(t.amount, t.currency, selectedCurrency),
      );
      let sourceNode: string;
      let targetNode: string;

      if (t.category === "Transfer") {
        if (t.amount < 0) {
          // Debit - money leaving an account
          sourceNode = `Account: ${t.account}`;
          targetNode = "Transfer Out";
        } else {
          // Credit - money entering an account
          sourceNode = "Transfer In";
          targetNode = `Account: ${t.account}`;
        }
      } else if (t.amount > 0) {
        // Income flow
        sourceNode = `Income: ${t.category}`;
        targetNode = `Account: ${t.account}`;
      } else {
        // Expense flow
        sourceNode = `Account: ${t.account}`;
        targetNode = `Expense: ${t.category}`;
      }

      if (candidateNames.has(sourceNode) && candidateNames.has(targetNode)) {
        const key = `${sourceNode}\u0000${targetNode}`;
        const existing = linkTotals.get(key);
        if (existing) existing.value += convertedAmount;
        else
          linkTotals.set(key, {
            source: sourceNode,
            target: targetNode,
            value: convertedAmount,
          });
      }
    });

    // Filter out links with zero value, then keep the nodes they touch.
    const flowing = [...linkTotals.values()].filter((link) => link.value > 0);
    const used = new Set(flowing.flatMap((link) => [link.source, link.target]));
    const nodes = candidates
      .filter((name) => used.has(name))
      .map((name) => ({ name }));
    const indexOf = new Map(nodes.map((node, i) => [node.name, i]));
    const links = flowing.map((link) => ({
      source: indexOf.get(link.source)!,
      target: indexOf.get(link.target)!,
      value: link.value,
    }));

    return {
      sankeyData: { nodes, links },
      chartHeight: flowChartHeight(links, nodes.length),
    };
  }, [transactions, accounts, selectedCurrency, convertBetweenCurrencies]);

  // The two transfer nodes are named in English inside the chart data.
  const flowName = (name = "") =>
    name === "Transfer Out"
      ? t("sankey.transferOut", { defaultValue: "Transfer out" })
      : name === "Transfer In"
        ? t("sankey.transferIn", { defaultValue: "Transfer in" })
        : plainName(name);

  const rankedFlows = React.useMemo(
    () =>
      [...sankeyData.links]
        .sort((a, b) => b.value - a.value)
        .slice(0, LIST_LENGTH),
    [sankeyData.links],
  );

  return (
    <ThemedCard className="col-span-1 md:col-span-2">
      <ThemedCardHeader>
        <ThemedCardTitle as="h2" className="app-gradient-title">
          {t("sankey.title", { defaultValue: "Money flow" })}
        </ThemedCardTitle>
        <ThemedCardDescription>
          {t("sankey.description", {
            defaultValue:
              "How money moves from income sources through accounts to expense categories.",
          })}
        </ThemedCardDescription>
      </ThemedCardHeader>
      <ThemedCardContent>
        <div ref={contentRef}>
          {sankeyData.nodes.length > 1 && sankeyData.links.length > 0 ? (
            showList ? (
              <div>
                <p className="mb-2 text-sm text-muted-foreground">
                  {t("sankey.listIntro", {
                    defaultValue: "Biggest flows first",
                  })}
                </p>
                <ol className="divide-y divide-border">
                  {rankedFlows.map((link, index) => (
                    <li
                      key={`${link.source}-${link.target}`}
                      className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2"
                    >
                      <span className="min-w-[8rem] flex-1 break-words text-sm">
                        {index + 1}.{" "}
                        {t("sankey.flow", {
                          defaultValue: "{{from}} to {{to}}",
                          from: flowName(sankeyData.nodes[link.source]?.name),
                          to: flowName(sankeyData.nodes[link.target]?.name),
                        })}
                      </span>
                      <span className="whitespace-nowrap font-medium tabular-nums">
                        {formatCurrency(link.value)}
                      </span>
                    </li>
                  ))}
                </ol>
                {sankeyData.links.length > rankedFlows.length && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {t("sankey.showing", {
                      defaultValue: "Showing {{shown}} of {{total}} flows",
                      shown: rankedFlows.length,
                      total: sankeyData.links.length,
                    })}
                  </p>
                )}
              </div>
            ) : (
              <ChartFigure
                label={t("a11y.charts.sankey", {
                  defaultValue:
                    "Flow chart of money from income sources through accounts to expense categories.",
                })}
                table={{
                  headers: [
                    t("a11y.charts.col.from", { defaultValue: "From" }),
                    t("a11y.charts.col.to", { defaultValue: "To" }),
                    t("a11y.charts.col.amount", { defaultValue: "Amount" }),
                  ],
                  rows: sankeyData.links.map((link) => [
                    sankeyData.nodes[link.source]?.name ?? "",
                    sankeyData.nodes[link.target]?.name ?? "",
                    formatCurrency(link.value),
                  ]),
                }}
              >
                <ResponsiveContainer width="100%" height={chartHeight}>
                  <Sankey
                    data={sankeyData}
                    nodePadding={NODE_PADDING}
                    margin={{
                      left: tight ? 90 : 120,
                      right: tight ? 105 : 130,
                      top: CHART_MARGIN_Y,
                      bottom: CHART_MARGIN_Y,
                    }}
                    link={<FlowLink />}
                    node={<FlowNode />}
                  >
                    <Tooltip
                      formatter={(value: unknown) =>
                        formatCurrency(value as number)
                      }
                      contentStyle={{ fontSize: "12px" }}
                    />
                  </Sankey>
                </ResponsiveContainer>
              </ChartFigure>
            )
          ) : (
            <div className="flex h-64 items-center justify-center text-center">
              <p className="text-muted-foreground">
                {t("sankey.empty", {
                  defaultValue:
                    "Not enough data to show the money flow. Add more transactions to see it.",
                })}
              </p>
            </div>
          )}
        </div>
      </ThemedCardContent>
    </ThemedCard>
  );
};

export default SankeyChart;
