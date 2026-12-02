/**
 * Feedback page: "done since you last checked". Agents ship work, the owner
 * reacts after the fact with a tag (Good / Change / Revert / Overkill) and an
 * optional note, and each reaction becomes a follow-up for the owning agent.
 * Pure helpers shared by DeskOS and the private desk.
 */

export const FEEDBACK_TAGS = ["Good", "Change", "Revert", "Overkill"] as const;
export type FeedbackTag = (typeof FEEDBACK_TAGS)[number];

export const FEEDBACK_KINDS = ["night-lab", "pr", "deploy", "design", "content", "decision", "requirements", "other"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_KIND_LABEL: Record<FeedbackKind, string> = {
  "night-lab": "Night Lab",
  pr: "Merged PR",
  deploy: "Deploy",
  design: "Design",
  content: "Content",
  decision: "Closed decision",
  requirements: "Needs requirements",
  other: "Done",
};

export const FEEDBACK_NOTE_MAX = 2000;
/** With no "last checked" yet, items from the last N days count as new. */
export const FEEDBACK_FIRST_VISIT_DAYS = 7;

export const ITEM_LINK_KINDS = ["pr", "commit", "deploy", "live", "preview", "notion", "handoff", "link"] as const;
export type ItemLinkKind = (typeof ITEM_LINK_KINDS)[number];

/** A reference on the detail view. `url` is null for ids that have no URL on record (deploy ids, commit SHAs). */
export type ItemLink = { kind: ItemLinkKind; label: string; url: string | null };

/** A labelled screenshot ("Before", "After · 390"). `image` is a store key, https URL, or desk path. */
export type ItemShot = { label: string; image: string };

/**
 * The depth behind a feed item, taken from the handoff / log row it came from.
 * Nothing here is invented: a missing part is null or empty, and the page says "not recorded".
 */
export type ItemDetail = {
  /** What was done and why, fuller than `why`. */
  summary: string | null;
  links: ItemLink[];
  /** How to undo it (deploy to promote, commit to revert, …) as written in the source. */
  revert: string | null;
  shots: ItemShot[];
  /** Path of the handoff / log file the item came from. */
  handoff: string | null;
};

/** One finished piece of work. `at` is an ISO timestamp. */
export type DoneItem = {
  id: string;
  kind: FeedbackKind;
  title: string;
  why: string | null;
  bot: string;
  at: string;
  link: string | null;
  linkLabel: string | null;
  /** Store key of a screenshot (served through the desk), or null. */
  image: string | null;
  /** Where the item came from (handoff path, FYI line, …). Plain text. */
  source: string | null;
  detail?: ItemDetail | null;
};

export type FeedbackEntry = {
  itemId: string;
  tag: FeedbackTag | null;
  note: string;
  at: string;
  bot: string;
  title: string;
};

/** What the owning agent receives. */
export type FeedbackFollowUp = FeedbackEntry & {
  id: string;
  kind: FeedbackKind;
  link: string | null;
  source: string | null;
};

export type FeedbackState = {
  lastChecked: string | null;
  entries: Record<string, FeedbackEntry>;
};

export function emptyFeedbackState(): FeedbackState {
  return { lastChecked: null, entries: {} };
}

export function isFeedbackTag(value: unknown): value is FeedbackTag {
  return typeof value === "string" && (FEEDBACK_TAGS as readonly string[]).includes(value);
}

export function isFeedbackKind(value: unknown): value is FeedbackKind {
  return typeof value === "string" && (FEEDBACK_KINDS as readonly string[]).includes(value);
}

export type ParsedFeedback =
  | { ok: true; value: { itemId: string; tag: FeedbackTag | null; note: string } }
  | { ok: false; error: string; field: string };

/** Validate a POST body: `{ item_id, tag?, note? }`. A tag or a note is required. */
export function parseFeedbackBody(body: unknown): ParsedFeedback {
  if (!body || typeof body !== "object") return { ok: false, error: "body must be an object", field: "body" };
  const b = body as Record<string, unknown>;
  const itemId = typeof b.item_id === "string" ? b.item_id.trim() : typeof b.itemId === "string" ? b.itemId.trim() : "";
  if (!itemId || itemId.length > 200) return { ok: false, error: "item_id is required", field: "item_id" };
  const rawTag = b.tag ?? null;
  if (rawTag !== null && rawTag !== "" && !isFeedbackTag(rawTag)) {
    return { ok: false, error: `tag must be one of ${FEEDBACK_TAGS.join(", ")}`, field: "tag" };
  }
  const tag = isFeedbackTag(rawTag) ? rawTag : null;
  const note = typeof b.note === "string" ? b.note.trim() : "";
  if (note.length > FEEDBACK_NOTE_MAX) return { ok: false, error: `note is over ${FEEDBACK_NOTE_MAX} characters`, field: "note" };
  if (!tag && !note) return { ok: false, error: "pick a tag or write a note", field: "tag" };
  return { ok: true, value: { itemId, tag, note } };
}

function detailFromUnknown(value: unknown): ItemDetail | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const str = (x: unknown, max: number): string | null => {
    if (typeof x !== "string") return null;
    const t = x.replace(/\s+/g, " ").trim();
    return t ? (t.length > max ? `${t.slice(0, max - 1)}…` : t) : null;
  };
  const links: ItemLink[] = [];
  for (const raw of Array.isArray(v.links) ? v.links.slice(0, 40) : []) {
    const l = (raw ?? {}) as Record<string, unknown>;
    const label = str(l.label, 160);
    const url = str(l.url, 2000);
    const kind = (ITEM_LINK_KINDS as readonly string[]).includes(l.kind as string) ? (l.kind as ItemLinkKind) : "link";
    if (label) links.push({ kind, label, url: url && /^(https?:\/\/|\/)/.test(url) ? url : null });
  }
  const shots: ItemShot[] = [];
  for (const raw of Array.isArray(v.shots) ? v.shots.slice(0, 12) : []) {
    const sh = (raw ?? {}) as Record<string, unknown>;
    const label = str(sh.label, 80);
    const image = str(sh.image, 400);
    if (label && image) shots.push({ label, image });
  }
  const detail: ItemDetail = { summary: str(v.summary, 1400), links, revert: str(v.revert, 800), shots, handoff: str(v.handoff, 400) };
  return detail.summary || links.length || detail.revert || shots.length || detail.handoff ? detail : null;
}

/** Validate a DoneItem from an agent or a generated feed. Unknown kinds become "other". */
export function doneItemFromUnknown(value: unknown): DoneItem | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const str = (x: unknown, max: number): string | null => {
    if (typeof x !== "string") return null;
    const t = x.replace(/\s+/g, " ").trim();
    if (!t) return null;
    return t.length > max ? `${t.slice(0, max - 1)}…` : t;
  };
  const id = str(v.id, 200);
  const title = str(v.title, 240);
  const at = str(v.at, 40);
  if (!id || !title || !at || Number.isNaN(Date.parse(at))) return null;
  const link = str(v.link, 2000);
  return {
    id,
    kind: isFeedbackKind(v.kind) ? v.kind : "other",
    title,
    why: str(v.why, 400),
    bot: str(v.bot, 60) ?? "Agent",
    at: new Date(Date.parse(at)).toISOString(),
    link: link && /^(https?:\/\/|\/)/.test(link) ? link : null,
    linkLabel: str(v.linkLabel ?? v.link_label, 120),
    image: str(v.image, 400),
    source: str(v.source, 400),
    detail: detailFromUnknown(v.detail),
  };
}

/** Newest first; one item per id (the first list wins). */
export function mergeDoneItems(...lists: DoneItem[][]): DoneItem[] {
  const seen = new Set<string>();
  const out: DoneItem[] = [];
  for (const list of lists) {
    for (const item of list) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at) || a.title.localeCompare(b.title));
}

/** Cut-off for "new": last checked, or N days back on a first visit. */
export function feedbackCutoff(lastChecked: string | null, now: Date, firstVisitDays = FEEDBACK_FIRST_VISIT_DAYS): string {
  if (lastChecked && !Number.isNaN(Date.parse(lastChecked))) return new Date(Date.parse(lastChecked)).toISOString();
  return new Date(now.getTime() - firstVisitDays * 86_400_000).toISOString();
}

/** Split into new (after the cut-off) and earlier. Both newest first. */
export function splitByChecked(
  items: DoneItem[],
  lastChecked: string | null,
  now: Date,
  firstVisitDays = FEEDBACK_FIRST_VISIT_DAYS,
): { fresh: DoneItem[]; earlier: DoneItem[]; cutoff: string } {
  const cutoff = feedbackCutoff(lastChecked, now, firstVisitDays);
  const sorted = mergeDoneItems(items);
  return {
    fresh: sorted.filter((i) => i.at > cutoff),
    earlier: sorted.filter((i) => i.at <= cutoff),
    cutoff,
  };
}

/** Stable short id (FNV-1a, 32-bit hex) for feed items built from files. */
export function feedbackItemId(...parts: string[]): string {
  let h = 0x811c9dc5;
  for (const ch of parts.join("\u241f")) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function buildFeedbackEntry(
  input: { itemId: string; tag: FeedbackTag | null; note: string },
  item: Pick<DoneItem, "bot" | "title">,
  now: Date,
): FeedbackEntry {
  return { itemId: input.itemId, tag: input.tag, note: input.note, at: now.toISOString(), bot: item.bot, title: item.title };
}

export function buildFollowUp(entry: FeedbackEntry, item: DoneItem): FeedbackFollowUp {
  return {
    ...entry,
    id: `${entry.at.replace(/[:.]/g, "-")}-${entry.itemId}`,
    kind: item.kind,
    link: item.link,
    source: item.source,
  };
}

const PT = "America/Los_Angeles";

/** "Dec 2, 10:40 AM PT". */
export function feedbackTimeLabel(iso: string, timeZone = PT): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone }).format(d);
  return `${day}, ${time} ${timeZone === PT ? "PT" : ""}`.trim();
}

/** "Dec 2". */
export function feedbackDayLabel(iso: string, timeZone = PT): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone }).format(d);
}

/** One markdown line for the owning agent's inbox. */
export function followUpLine(f: FeedbackFollowUp, timeZone = PT): string {
  const what = f.tag ?? "Note";
  const note = f.note ? ` — "${f.note.replace(/\s+/g, " ")}"` : "";
  const ref = [f.link, f.source].filter(Boolean).join(" · ");
  return `- [ ] ${feedbackTimeLabel(f.at, timeZone)} · ${what} · ${f.title}${note}${ref ? ` (${ref})` : ""} [${f.itemId}]`;
}

/** Plain-language instruction for the tag, used in follow-ups. */
export function followUpAsk(tag: FeedbackTag | null): string {
  switch (tag) {
    case "Good":
      return "Keep it. No action unless the note asks for one.";
    case "Change":
      return "Make the change in the note, then report back.";
    case "Revert":
      return "Revert it (no force-push, no deletes without the owner's OK) and report back.";
    case "Overkill":
      return "Scale back next time; trim this if cheap. Note why it was too much.";
    default:
      return "Read the note and reply if it needs action.";
  }
}
