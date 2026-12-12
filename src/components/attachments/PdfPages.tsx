import { useEffect, useRef, useState } from "react";
import { openPdf } from "@/utils/attachments/pdfjs";
import { MAX_PDF_PAGES } from "@/utils/attachments/limits";
import { useTranslation } from "react-i18next";

/**
 * Draws a stored PDF's pages as canvases (pdf.js). No <iframe>: a blob frame
 * is blocked by Electron's security policy and unreliable on iPhone.
 */
export const PdfPages = ({
  data,
  label,
  onError,
}: {
  data: ArrayBuffer;
  label: string;
  onError: () => void;
}) => {
  const container = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState(0);
  const { t } = useTranslation();

  useEffect(() => {
    let cancelled = false;
    let destroy: (() => unknown) | undefined;
    const host = container.current;
    (async () => {
      try {
        const pdf = await openPdf(data);
        destroy = () => pdf.loadingTask.destroy();
        if (cancelled) return;
        const count = Math.min(pdf.numPages, MAX_PDF_PAGES * 4);
        setPageCount(pdf.numPages);
        const width = host?.clientWidth || 600;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        for (let n = 1; n <= count && !cancelled; n++) {
          const page = await pdf.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({
            scale: (width / base.width) * ratio,
          });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.className = "block h-auto w-full rounded border bg-white";
          canvas.setAttribute("role", "img");
          canvas.setAttribute(
            "aria-label",
            t("attachments.pageLabel", {
              name: label,
              page: n,
              count: pdf.numPages,
              defaultValue: "{{name}}, page {{page}} of {{count}}",
            }),
          );
          await page.render({ canvas, viewport }).promise;
          if (!cancelled) host?.appendChild(canvas);
          page.cleanup();
        }
      } catch {
        if (!cancelled) onError();
      }
    })();
    return () => {
      cancelled = true;
      void destroy?.();
      host?.replaceChildren();
    };
  }, [data, label, onError, t]);

  return (
    <div
      ref={container}
      className="flex flex-col gap-3"
      data-page-count={pageCount}
    />
  );
};
