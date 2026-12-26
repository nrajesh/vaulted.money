import { useEffect, useState, type ReactNode } from "react";

/**
 * The first line of the phone top bar: the app's name, or the page's name once
 * its heading has scrolled under the bar, so look-alike lists (Transactions and
 * Scheduled transactions) are not mixed up.
 */
export const HeaderTitle = ({
  pathname,
  children,
}: {
  pathname: string;
  /** The line shown while the page's heading is in view. */
  children: ReactNode;
}) => {
  const [page, setPage] = useState("");

  useEffect(() => {
    const read = () => {
      const heading = document.querySelector(".app-page-title");
      const bar = document.querySelector("header");
      const hidden =
        !!heading &&
        !!bar &&
        heading.getBoundingClientRect().bottom <
          bar.getBoundingClientRect().bottom;
      setPage(hidden ? (heading.textContent ?? "") : "");
    };
    setPage("");
    // Capture, because the page may scroll inside a box rather than the window.
    window.addEventListener("scroll", read, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", read, { capture: true });
  }, [pathname]);

  return page ? (
    <p className="line-clamp-2 text-sm font-bold leading-tight">{page}</p>
  ) : (
    children
  );
};
