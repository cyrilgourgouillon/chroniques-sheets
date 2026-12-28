import { parseSheet, serializeSheet } from '@/shared/sheet/model';

/** Stable v2 representation used to compare browser and file contents. */
const canonical = (text: string) => serializeSheet(parseSheet(text));

/** Browser changes not yet reflected by the known file baseline. */
export function hasLocalChanges(local: Record<string, unknown>, baselineText: string | null): boolean {
  if (baselineText === null) return false;
  try {
    return serializeSheet(local) !== canonical(baselineText);
  } catch {
    return true;
  }
}

/** A file rewrite that only changes formatting is not a conflict. */
export function fileDiffersFromBaseline(fileText: string, baselineText: string | null): boolean {
  if (baselineText === null) return true;
  try {
    return canonical(fileText) !== canonical(baselineText);
  } catch {
    return true;
  }
}

/**
 * Both the file and the browser moved away from the common baseline: neither
 * side can win silently. In particular, polling must not call `onLoad` here,
 * because that would overwrite the pending local edits.
 */
export function isSyncConflict(
  local: Record<string, unknown>,
  fileText: string,
  baselineText: string | null,
): boolean {
  if (baselineText === null) return false;
  return hasLocalChanges(local, baselineText) && fileDiffersFromBaseline(fileText, baselineText);
}

export type LinkedFileSnapshot = {
  fileName: string;
  text: string;
};

export type LinkedFileConflict = {
  fileName: string;
  file: LinkedFileSnapshot;
};

/**
 * Pure state transition for a linked-file read.
 * - unchanged file: nothing to do;
 * - local clean: load the external change;
 * - local dirty + external change: report a conflict and keep local data.
 */
export type SyncDecision =
  | { kind: 'unchanged' }
  | { kind: 'load'; sheet: Record<string, unknown> }
  | { kind: 'conflict'; conflict: LinkedFileConflict };

export function decideLinkedFileSync({
  local,
  fileText,
  baselineText,
  fileName,
}: {
  local: Record<string, unknown>;
  fileText: string;
  baselineText: string | null;
  fileName: string;
}): SyncDecision {
  if (baselineText !== null && !fileDiffersFromBaseline(fileText, baselineText)) return { kind: 'unchanged' };
  if (isSyncConflict(local, fileText, baselineText)) {
    return {
      kind: 'conflict',
      conflict: {
        fileName,
        file: { fileName, text: fileText },
      },
    };
  }
  return { kind: 'load', sheet: parseSheet(fileText) };
}
