import { useState } from "react";
import { useTranslation } from "react-i18next";
import { acknowledgments } from "@/data/acknowledgments.generated";
import { ChevronDown, ChevronUp } from "lucide-react";

export default function AcknowledgmentsPage() {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggle = (name: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  return (
    <div className="flex-1 space-y-6 p-6">
      <div className="app-page-header">
        <h1 className="app-gradient-title app-page-title">
          {t("acknowledgments.title", {
            defaultValue: "Open source licenses",
          })}
        </h1>
        <p className="app-page-subtitle">
          {t("acknowledgments.intro", {
            defaultValue:
              "Vaulted Money is built on the work of many open-source projects. The libraries below are bundled in this app under their respective licenses.",
          })}
        </p>
      </div>

      {/* One row per library; two columns from 1024px. items-start: a row
          whose licence text is open grows without stretching its neighbour.
          Names wrap rather than truncate, so Larger text never clips them. */}
      <ul className="grid grid-cols-1 items-start gap-2 lg:grid-cols-2">
        {acknowledgments.map((ack) => {
          const isOpen = expanded.has(ack.name);
          const textId = `licence-text-${ack.name.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
          const label = isOpen
            ? t("acknowledgments.hide", { defaultValue: "Hide license text" })
            : t("acknowledgments.show", { defaultValue: "Show license text" });
          const summary = (
            <>
              <span className="min-w-0 flex-1 break-words font-mono text-sm font-semibold">
                {ack.name}
                <span className="ml-2 inline-block whitespace-nowrap text-xs font-normal text-muted-foreground">
                  v{ack.version}
                </span>
              </span>
              <span className="shrink-0 text-sm text-muted-foreground">
                {ack.license}
              </span>
            </>
          );
          return (
            <li
              key={ack.name}
              className="min-w-0 rounded-lg border bg-card/60 text-card-foreground"
            >
              {ack.licenseText ? (
                // The whole row is the button, so the text opens in place
                // from anywhere on it and by keyboard.
                <button
                  type="button"
                  className="flex min-h-[3.25rem] w-full items-center gap-3 rounded-lg bg-transparent px-3 py-2 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? textId : undefined}
                  onClick={() => toggle(ack.name)}
                >
                  {summary}
                  <span className="sr-only">{label}</span>
                  {isOpen ? (
                    <ChevronUp
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  ) : (
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                </button>
              ) : (
                <div className="flex min-h-[3.25rem] items-center gap-3 px-3 py-2">
                  {summary}
                </div>
              )}
              {isOpen && ack.licenseText && (
                <pre
                  id={textId}
                  className="max-h-96 overflow-y-auto whitespace-pre-wrap border-t px-3 py-2 text-xs text-muted-foreground"
                >
                  {ack.licenseText}
                </pre>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
