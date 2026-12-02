"use client";

import Link from "next/link";
import { useState } from "react";

import { withBasePath } from "@/lib/base-path";
import { REQUIREMENTS_ANSWER_MAX, type RequirementsAnswers, type RequirementsItem } from "../../contract";

export type RequirementsCard = { item: RequirementsItem; deskHref: string | null; saved: RequirementsAnswers | null };

export function RequirementsList({ cards }: { cards: RequirementsCard[] }) {
  if (cards.length === 0) return <p className="empty fb-empty">Nothing is waiting on requirements.</p>;
  return (
    <ol className="fb-list sc-list" aria-label="Needs requirements">
      {cards.map((card) => (
        <RequirementsItemCard key={card.item.id} card={card} />
      ))}
    </ol>
  );
}

function RequirementsItemCard({ card }: { card: RequirementsCard }) {
  const { item } = card;
  const [answers, setAnswers] = useState<Record<string, string>>(card.saved?.answers ?? {});
  const [savedAt, setSavedAt] = useState<string | null>(card.saved?.savedAt ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recipients = item.builder && item.builder !== item.owner ? `${item.owner} and ${item.builder}` : item.owner;

  async function save() {
    setBusy(true);
    setError(null);
    const res = await fetch(withBasePath("/api/needs-requirements"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ row_id: item.id, answers }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const body = res ? ((await res.json().catch(() => ({}))) as { error?: string }) : {};
      setError(body.error ? `Not saved: ${body.error}.` : "Not saved. Try again.");
      return;
    }
    const data = (await res.json()) as { answers: RequirementsAnswers };
    setSavedAt(data.answers.savedAt);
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
                rows={2}
                maxLength={REQUIREMENTS_ANSWER_MAX}
                value={answers[n] ?? ""}
                onChange={(e) => setAnswers((a) => ({ ...a, [n]: e.target.value }))}
                placeholder="Your answer"
              />
            </li>
          );
        })}
      </ol>
      <div className="fb-note-actions">
        <button
          type="button"
          className="btn btn-approve"
          disabled={busy || !Object.values(answers).some((a) => a.trim())}
          onClick={() => void save()}
        >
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
