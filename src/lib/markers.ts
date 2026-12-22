/**
 * Every file gets a highlighter. The colour follows the file everywhere it is quoted: in the
 * documents list and in the margin beside each answer.
 */
const MARKERS = ['yellow', 'pink', 'green', 'blue', 'orange'] as const;
export type Marker = (typeof MARKERS)[number];
export type MarkerMap = Record<string, Marker>;

/** Assigns colours oldest file first, so adding a file never recolours the others. */
export function assignMarkers(documents: { id: string; created_at: string }[]): MarkerMap {
  return Object.fromEntries(
    [...documents]
      .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
      .map((doc, index) => [doc.id, MARKERS[index % MARKERS.length]])
  );
}

export const markerColor = (marker: Marker = 'yellow') => `hsl(var(--marker-${marker}))`;
