/**
 * Needs requirements: items whose spec or context is missing. The desk shows the
 * item, its source, what is known, and numbered questions the owner answers
 * inline. Saved answers go to the owning agent (and the builder, if named).
 * Pure helpers shared by DeskOS and the private desk.
 */

export const REQUIREMENTS_STATUS = "Needs requirements";
export const REQUIREMENTS_ANSWER_MAX = 2000;
export const REQUIREMENTS_QUESTIONS_MAX = 12;

export type RequirementsItem = {
  /** Desk row id (Notion page id) or any stable id. */
  id: string;
  title: string;
  /** Owning agent; receives the answers. */
  owner: string;
  /** Agent that builds once scoped, if different. Also receives the answers. */
  builder: string | null;
  /** Where the item came from, as text ("chat: research lab"). */
  source: string | null;
  /** Link to the source (Notion task, desk row, doc), if any. */
  sourceUrl: string | null;
  /** What we know so far, one fact per line. */
  known: string[];
  /** Clarifying questions, in order (numbered 1..n on the page). */
  questions: string[];
  at: string;
};

export type RequirementsAnswers = {
  id: string;
  answers: Record<string, string>;
  savedAt: string | null;
};

const clean = (x: unknown, max: number): string | null => {
  if (typeof x !== "string") return null;
  const t = x.replace(/\s+/g, " ").trim();
  if (!t) return null;
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

const safeUrl = (x: unknown): string | null => {
  const u = clean(x, 2000);
  return u && /^(https?:\/\/|\/)/.test(u) ? u : null;
};

export function requirementsItemFromUnknown(value: unknown): RequirementsItem | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const id = clean(v.id, 200);
  const title = clean(v.title, 240);
  const owner = clean(v.owner, 60);
  const list = (x: unknown, n: number, max: number) =>
    Array.isArray(x) ? x.map((q) => clean(q, max)).filter((q): q is string => Boolean(q)).slice(0, n) : [];
  const questions = list(v.questions, REQUIREMENTS_QUESTIONS_MAX, 400);
  if (!id || !title || !owner || questions.length === 0) return null;
  const at = clean(v.at, 40);
  return {
    id,
    title,
    owner,
    builder: clean(v.builder, 60),
    source: clean(v.source, 300),
    sourceUrl: safeUrl(v.sourceUrl ?? v.source_url),
    known: list(v.known, 20, 400),
    questions,
    at: at && !Number.isNaN(Date.parse(at)) ? new Date(Date.parse(at)).toISOString() : new Date(0).toISOString(),
  };
}

export type ParsedRequirementsBody =
  | { ok: true; value: { id: string; answers: Record<string, string> } }
  | { ok: false; error: string; field: string };

/** POST body: `{ row_id, answers: { "1": "text", … } }`. Blank answers are dropped; at least one is needed. */
export function parseRequirementsBody(body: unknown, questionCount: number): ParsedRequirementsBody {
  if (!body || typeof body !== "object") return { ok: false, error: "body must be an object", field: "body" };
  const b = body as Record<string, unknown>;
  const id = clean(b.row_id ?? b.id, 200);
  if (!id) return { ok: false, error: "row_id is required", field: "row_id" };
  if (!b.answers || typeof b.answers !== "object") return { ok: false, error: "answers is required", field: "answers" };
  const answers: Record<string, string> = {};
  for (const [k, raw] of Object.entries(b.answers as Record<string, unknown>)) {
    const n = Number(k);
    if (!Number.isInteger(n) || n < 1 || n > questionCount) return { ok: false, error: `no question ${k}`, field: "answers" };
    if (typeof raw !== "string") return { ok: false, error: `answer ${k} must be text`, field: "answers" };
    const text = raw.trim();
    if (text.length > REQUIREMENTS_ANSWER_MAX) return { ok: false, error: `answer ${k} is over ${REQUIREMENTS_ANSWER_MAX} characters`, field: "answers" };
    if (text) answers[String(n)] = text;
  }
  if (Object.keys(answers).length === 0) return { ok: false, error: "answer at least one question", field: "answers" };
  return { ok: true, value: { id, answers } };
}

/** Merge new answers over saved ones (a blank never erases a saved answer). */
export function mergeAnswers(saved: RequirementsAnswers | null, id: string, answers: Record<string, string>, now: Date): RequirementsAnswers {
  return { id, answers: { ...(saved?.answers ?? {}), ...answers }, savedAt: now.toISOString() };
}

/** The follow-up note: every question with its answer, one per line. */
export function requirementsNote(item: RequirementsItem, answers: Record<string, string>): string {
  return item.questions
    .map((q, i) => (answers[String(i + 1)] ? `Q${i + 1} ${q} A: ${answers[String(i + 1)]}` : null))
    .filter((l): l is string => Boolean(l))
    .join(" | ");
}

/** Agents to notify: the owner, then the builder when different. */
export function requirementsRecipients(item: RequirementsItem): string[] {
  return item.builder && item.builder.toLowerCase() !== item.owner.toLowerCase() ? [item.owner, item.builder] : [item.owner];
}
