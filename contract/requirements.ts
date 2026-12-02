/**
 * Needs requirements: items whose spec or context is missing. The desk shows the
 * item, its source, what is known, and numbered questions the owner answers
 * inline. Saved answers go to the owning agent (and the builder, if named).
 * Pure helpers shared by DeskOS and the private desk.
 */

export const REQUIREMENTS_STATUS = "Needs requirements";
export const REQUIREMENTS_ANSWER_MAX = 8000;
export const REQUIREMENTS_QUESTIONS_MAX = 20;
export const ANALYSIS_MAX = 5;
export const ANALYSIS_NOTE_MAX = 400;
export const ANALYSIS_LABELS = ["win", "loss"] as const;
export type AnalysisLabel = (typeof ANALYSIS_LABELS)[number];
export const REQUIREMENTS_UPLOAD_MAX = 10 * 1024 * 1024;

/** A past analysis: a link and/or a private upload, optional win/loss label and note. */
export type AnalysisRef = {
  id: string;
  url: string | null;
  /** Private store key under desk-feedback/requirements/uploads/<item>/. */
  file: string | null;
  fileName: string | null;
  label: AnalysisLabel | null;
  note: string;
};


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
  /** Show the 3–5 past-analyses field (links or uploads). */
  askAnalyses: boolean;
  at: string;
};

export type RequirementsAnswers = {
  id: string;
  answers: Record<string, string>;
  analyses: AnalysisRef[];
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
  const questions = list(v.questions, REQUIREMENTS_QUESTIONS_MAX, 500);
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
    askAnalyses: v.askAnalyses === true,
    at: at && !Number.isNaN(Date.parse(at)) ? new Date(Date.parse(at)).toISOString() : new Date(0).toISOString(),
  };
}


export function analysisFromUnknown(value: unknown): AnalysisRef | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const id = clean(v.id, 80);
  const url = safeUrl(v.url);
  const file = clean(v.file, 400);
  const fileName = clean(v.fileName ?? v.file_name, 200);
  if (!id || (!url && !file)) return null;
  if (file && !/^desk-feedback\/requirements\/uploads\/[\w./-]+$/.test(file)) return null;
  const label = typeof v.label === "string" && (ANALYSIS_LABELS as readonly string[]).includes(v.label) ? (v.label as AnalysisLabel) : null;
  return { id, url, file, fileName, label, note: clean(v.note, ANALYSIS_NOTE_MAX) ?? "" };
}

export function parseAnalyses(raw: unknown): { ok: true; value: AnalysisRef[] } | { ok: false; error: string; field: string } {
  if (raw == null) return { ok: true, value: [] };
  if (!Array.isArray(raw)) return { ok: false, error: "analyses must be a list", field: "analyses" };
  if (raw.length > ANALYSIS_MAX) return { ok: false, error: `at most ${ANALYSIS_MAX} past analyses`, field: "analyses" };
  const out: AnalysisRef[] = [];
  for (const [i, item] of raw.entries()) {
    const a = analysisFromUnknown(item);
    if (!a) return { ok: false, error: `analysis ${i + 1} needs a link or an upload`, field: "analyses" };
    out.push(a);
  }
  return { ok: true, value: out };
}

export type ParsedRequirementsBody =
  | { ok: true; value: { id: string; answers: Record<string, string>; analyses: AnalysisRef[] } }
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
  const analyses = parseAnalyses(b.analyses);
  if (!analyses.ok) return analyses;
  if (Object.keys(answers).length === 0 && analyses.value.length === 0) return { ok: false, error: "answer at least one question or add a past analysis", field: "answers" };
  return { ok: true, value: { id, answers, analyses: analyses.value } };
}

/** Merge new answers over saved ones (a blank never erases a saved answer). */
export function mergeAnswers(saved: RequirementsAnswers | null, id: string, answers: Record<string, string>, now: Date, analyses?: AnalysisRef[]): RequirementsAnswers {
  return { id, answers: { ...(saved?.answers ?? {}), ...answers }, analyses: analyses ?? saved?.analyses ?? [], savedAt: now.toISOString() };
}

/** The follow-up note: every question with its answer, one per line. */
export function requirementsNote(item: RequirementsItem, answers: Record<string, string>, analyses: AnalysisRef[] = []): string {
  const qs = item.questions
    .map((q, i) => (answers[String(i + 1)] ? `Q${i + 1} ${q} A: ${answers[String(i + 1)]}` : null))
    .filter((l): l is string => Boolean(l));
  const as = analyses.map((a, i) => {
    const kind = a.label ? a.label : "analysis";
    const ref = a.url ?? (a.fileName ? `upload: ${a.fileName}` : a.file);
    return `Analysis ${i + 1} (${kind}): ${ref}${a.note ? ` — ${a.note}` : ""}`;
  });
  return [...qs, ...as].join(" | ");
}

/** Agents to notify: the owner, then the builder when different. */
export function requirementsRecipients(item: RequirementsItem): string[] {
  return item.builder && item.builder.toLowerCase() !== item.owner.toLowerCase() ? [item.owner, item.builder] : [item.owner];
}
