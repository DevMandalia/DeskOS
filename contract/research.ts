/**
 * Research page: one card per line of a research index
 * (`date | title | owner | Notion URL | takeaway [| topic]`), newest first,
 * a "master plan" line pinned on top, filterable by owner and topic.
 * Pure helpers shared by DeskOS and the private desk.
 */

export type ResearchEntry = {
  id: string;
  /** YYYY-MM-DD. */
  date: string;
  title: string;
  owner: string;
  /** Link to the doc (opens in a new tab). */
  url: string;
  takeaway: string | null;
  /** Lower-case topic from the 6th column or a `#tag`, if any. */
  topic: string | null;
  /** Pinned first and highlighted. */
  master: boolean;
};

export type ResearchSnapshot = {
  builtAt: string | null;
  /** Lines skipped as malformed when this snapshot was built. */
  skipped: number;
  entries: ResearchEntry[];
};

export function emptyResearch(): ResearchSnapshot {
  return { builtAt: null, skipped: 0, entries: [] };
}

const clean = (x: unknown, max: number): string | null => {
  if (typeof x !== "string") return null;
  const t = x.replace(/\s+/g, " ").trim();
  if (!t) return null;
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

export function researchEntryFromUnknown(value: unknown): ResearchEntry | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const id = clean(v.id, 120);
  const date = clean(v.date, 10);
  const title = clean(v.title, 240);
  const owner = clean(v.owner, 60);
  const url = clean(v.url, 2000);
  if (!id || !title || !owner || !url || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^https?:\/\//.test(url)) return null;
  const topic = clean(v.topic, 40)?.toLowerCase() ?? null;
  return { id, date, title, owner, url, takeaway: clean(v.takeaway, 600), topic, master: v.master === true };
}

export function researchFromUnknown(value: unknown): ResearchSnapshot {
  if (!value || typeof value !== "object") return emptyResearch();
  const v = value as Record<string, unknown>;
  const entries = (Array.isArray(v.entries) ? v.entries : []).map(researchEntryFromUnknown).filter((e): e is ResearchEntry => Boolean(e));
  return { builtAt: clean(v.builtAt, 40), skipped: typeof v.skipped === "number" ? v.skipped : 0, entries: sortResearch(entries) };
}

/** Master plan first, then newest date first (a stable sort keeps later lines above earlier ones on a tie). */
export function sortResearch(entries: ResearchEntry[]): ResearchEntry[] {
  return entries
    .map((e, i) => ({ e, i }))
    .sort((a, b) => Number(b.e.master) - Number(a.e.master) || b.e.date.localeCompare(a.e.date) || b.i - a.i)
    .map(({ e }) => e);
}

export const researchOwners = (entries: ResearchEntry[]): string[] => [...new Set(entries.map((e) => e.owner))].sort((a, b) => a.localeCompare(b));
export const researchTopics = (entries: ResearchEntry[]): string[] =>
  [...new Set(entries.flatMap((e) => (e.topic ? [e.topic] : [])))].sort((a, b) => a.localeCompare(b));

export function filterResearch(entries: ResearchEntry[], f: { owner?: string | null; topic?: string | null }): ResearchEntry[] {
  return entries.filter((e) => (!f.owner || e.owner === f.owner) && (!f.topic || e.topic === f.topic));
}
