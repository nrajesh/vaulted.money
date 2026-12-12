import { useCallback, useRef, useState, type DragEvent } from "react";

const hasFiles = (event: DragEvent) =>
  Array.from(event.dataTransfer?.types ?? []).includes("Files");

/**
 * Lets a file be dropped on a transaction row or card (desktop, website, and
 * iPhone/iPad drag from another app). Only file drags react; text or link
 * drags and the row's own gestures are left alone. `dropping` is true while a
 * file is over the target, for a highlight.
 */
export const useFileDrop = (onFile: ((file: File) => void) | undefined) => {
  const [dropping, setDropping] = useState(false);
  // dragenter/dragleave fire for every child, so count them.
  const depth = useRef(0);

  const onDragEnter = useCallback(
    (event: DragEvent) => {
      if (!onFile || !hasFiles(event)) return;
      event.preventDefault();
      depth.current += 1;
      setDropping(true);
    },
    [onFile],
  );
  const onDragOver = useCallback(
    (event: DragEvent) => {
      if (!onFile || !hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    },
    [onFile],
  );
  const onDragLeave = useCallback(() => {
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDropping(false);
  }, []);
  const onDrop = useCallback(
    (event: DragEvent) => {
      if (!onFile || !hasFiles(event)) return;
      event.preventDefault();
      event.stopPropagation();
      depth.current = 0;
      setDropping(false);
      const file = event.dataTransfer.files?.[0];
      if (file) onFile(file);
    },
    [onFile],
  );

  return {
    dropping,
    dropProps: onFile ? { onDragEnter, onDragOver, onDragLeave, onDrop } : {},
  };
};
