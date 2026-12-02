"use client";

import Link from "next/link";
import { useState } from "react";

import { withBasePath } from "@/lib/base-path";
import {
  ANALYSIS_MAX,
  ANALYSIS_NOTE_MAX,
  REQUIREMENTS_ANSWER_MAX,
  type AnalysisRef,
  type RequirementsAnswers,
  type RequirementsItem,
} from "../../contract";

export type RequirementsCard = { item: RequirementsItem; deskHref: string | null; saved: RequirementsAnswers | null };

/** DeskOS static Pages cannot take private uploads; pass allowUploads={false} for links only. */
export function RequirementsList({ cards, allowUploads = true }: { cards: RequirementsCard[]; allowUploads?: boolean }) {
  if (cards.length === 0) return <p className="empty fb-empty">Nothing is waiting on requirements.</p>;
  return (
    <ol className="fb-list sc-list" aria-label="Needs requirements">
      {cards.map((card) => (
        <RequirementsItemCard key={card.item.id} card={card} allowUploads={allowUploads} />
      ))}
    </ol>
  );
}

function newAnalysis(): AnalysisRef {
  return { id: `a-${crypto.randomUUID()}`, url: null, file: null, fileName: null, label: null, note: "" };
}

function RequirementsItemCard({ card, allowUploads }: { card: RequirementsCard; allowUploads: boolean }) {
  const { item } = card;
  const [answers, setAnswers] = useState<Record<string, string>>(card.saved?.answers ?? {});
  const [analyses, setAnalyses] = useState<AnalysisRef[]>(card.saved?.analyses ?? []);
  const [savedAt, setSavedAt] = useState<string | null>(card.saved?.savedAt ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recipients = item.builder && item.builder !== item.owner ? `${item.owner} and ${item.builder}` : item.owner;
  const long = item.questions.length > 8;
  const canSave = Object.values(answers).some((a) => a.trim()) || analyses.some((a) => a.url || a.file);

  async function save() {
    setBusy(true);
    setError(null);
    const res = await fetch(withBasePath("/api/needs-requirements"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ row_id: item.id, answers, analyses: analyses.filter((a) => a.url || a.file) }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const body = res ? ((await res.json().catch(() => ({}))) as { error?: string }) : {};
      setError(body.error ? `Not saved: ${body.error}.` : "Not saved. Try again.");
      return;
    }
    const data = (await res.json()) as { answers: RequirementsAnswers };
    setSavedAt(data.answers.savedAt);
    if (data.answers.analyses) setAnalyses(data.answers.analyses);
  }

  async function upload(index: number, file: File) {
    setBusy(true);
    setError(null);
    const body = new FormData();
    body.set("row_id", item.id);
    body.set("file", file);
    const res = await fetch(withBasePath("/api/needs-requirements/upload"), { method: "POST", body }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const data = res ? ((await res.json().catch(() => ({}))) as { error?: string }) : {};
      setError(data.error ? `Upload failed: ${data.error}.` : "Upload failed. Try again.");
      return;
    }
    const saved = (await res.json()) as { key: string; fileName: string };
    setAnalyses((list) => list.map((a, i) => (i === index ? { ...a, file: saved.key, fileName: saved.fileName, url: a.url } : a)));
  }

  return (
    <li className="fb-item sc-item">
      <p className="fb-meta">
        <span>Needs requirements</span>
        <span aria-hidden="true">·</span>
        <span>Owner {item.owner}</span>
        {item.builder ? (
          <>
            <span aria-hidden="true">·</span>
            <span>{item.builder} builds</span>
          </>
        ) : null}
      </p>
      <h3 className="fb-title">{card.deskHref ? <Link href={card.deskHref}>{item.title}</Link> : item.title}</h3>
      <p className="fb-links">
        {item.source ? <span className="sc-source">Source: {item.source}</span> : null}
        {item.sourceUrl ? (
          <a href={item.sourceUrl.startsWith("/") ? withBasePath(item.sourceUrl) : item.sourceUrl} target="_blank" rel="noreferrer">
            Open source ↗
          </a>
        ) : null}
      </p>
      {item.known.length > 0 ? (
        <div className="sc-known">
          <h4 className="sc-h">What we know</h4>
          <ul>
            {item.known.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <h4 className="sc-h">Questions</h4>
      <ol className="sc-questions">
        {item.questions.map((q, i) => {
          const n = String(i + 1);
          return (
            <li key={n}>
              <label className="note-label sc-q" htmlFor={`sc-${item.id}-${n}`}>
                {q}
              </label>
              <textarea
                id={`sc-${item.id}-${n}`}
                className="note fb-textarea"
                rows={long ? 4 : 2}
                maxLength={REQUIREMENTS_ANSWER_MAX}
                value={answers[n] ?? ""}
                onChange={(e) => setAnswers((a) => ({ ...a, [n]: e.target.value }))}
                placeholder="Your answer"
              />
            </li>
          );
        })}
      </ol>
      {item.askAnalyses ? (
        <div className="sc-analyses">
          <h4 className="sc-h">Past analyses (3–5, wins and losses)</h4>
          <p className="sc-hint">A TradingView or other link, or a screenshot / PDF made at the time. Up to {ANALYSIS_MAX}. Optional win/loss label and a short note.</p>
          <ol className="sc-analysis-list">
            {analyses.map((a, i) => (
              <li key={a.id} className="sc-analysis">
                <div className="sc-analysis-row">
                  <label className="sc-sr" htmlFor={`sc-url-${a.id}`}>
                    Link
                  </label>
                  <input
                    id={`sc-url-${a.id}`}
                    className="note sc-url"
                    type="url"
                    placeholder="https://…"
                    value={a.url ?? ""}
                    onChange={(e) =>
                      setAnalyses((list) => list.map((x) => (x.id === a.id ? { ...x, url: e.target.value || null } : x)))
                    }
                  />
                  <label className="sc-sr" htmlFor={`sc-lab-${a.id}`}>
                    Win or loss
                  </label>
                  <select
                    id={`sc-lab-${a.id}`}
                    className="sc-label"
                    value={a.label ?? ""}
                    onChange={(e) =>
                      setAnalyses((list) =>
                        list.map((x) => (x.id === a.id ? { ...x, label: (e.target.value || null) as AnalysisRef["label"] } : x)),
                      )
                    }
                  >
                    <option value="">Unlabelled</option>
                    <option value="win">Win</option>
                    <option value="loss">Loss</option>
                  </select>
                  <button type="button" className="text-btn" onClick={() => setAnalyses((list) => list.filter((x) => x.id !== a.id))}>
                    Remove
                  </button>
                </div>
                {allowUploads ? (
                  <div className="sc-analysis-row">
                    <label className="sc-file">
                      {a.fileName ? `Uploaded: ${a.fileName}` : "Upload a file (photo, PDF or text, under 10 MB)"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain"
                        disabled={busy}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (f) void upload(i, f);
                        }}
                      />
                    </label>
                    {a.file ? (
                      <a href={withBasePath(`/api/needs-requirements/uploads/${a.file.slice("desk-feedback/requirements/uploads/".length)}`)} target="_blank" rel="noreferrer">
                        Open upload ↗
                      </a>
                    ) : null}
                  </div>
                ) : a.fileName ? (
                  <p className="sc-hint">File: {a.fileName} (open this desk signed in to view private uploads)</p>
                ) : null}
                <label className="sc-sr" htmlFor={`sc-note-${a.id}`}>
                  Note
                </label>
                <input
                  id={`sc-note-${a.id}`}
                  className="note sc-url"
                  maxLength={ANALYSIS_NOTE_MAX}
                  placeholder="Optional note (date, market, what happened)"
                  value={a.note}
                  onChange={(e) => setAnalyses((list) => list.map((x) => (x.id === a.id ? { ...x, note: e.target.value } : x)))}
                />
              </li>
            ))}
          </ol>
          {analyses.length < ANALYSIS_MAX ? (
            <button type="button" className="text-btn" onClick={() => setAnalyses((list) => [...list, newAnalysis()])}>
              Add an analysis
            </button>
          ) : null}
        </div>
      ) : null}
      <div className="fb-note-actions">
        <button type="button" className="btn btn-approve" disabled={busy || !canSave} onClick={() => void save()}>
          {busy ? "Saving…" : "Save answers"}
        </button>
      </div>
      {error ? (
        <p className="fb-error" role="alert">
          {error}
        </p>
      ) : savedAt ? (
        <p className="fb-saved" role="status">
          Saved. Sent to {recipients}.
        </p>
      ) : null}
    </li>
  );
}
