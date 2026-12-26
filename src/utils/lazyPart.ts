import { lazy, type ComponentType } from "react";

/**
 * A part of the app that loads after the first screen and is not a page. If its
 * file cannot be fetched (the connection dropped, or the site was updated while
 * a tab was open), `whenMissing` takes its place, so the rest keeps working. A
 * plain `lazy` would take the whole app down.
 */
export const lazyPart = <Props extends object>(
  load: () => Promise<{ default: ComponentType<Props> }>,
  whenMissing: ComponentType<Props> = () => null,
) =>
  lazy(() =>
    load().catch((error: unknown) => {
      console.error("Part of the app could not be loaded", error);
      return { default: whenMissing };
    }),
  );
