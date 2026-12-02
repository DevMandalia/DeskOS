"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";

import { FeedbackDetailBody, type DetailShot } from "@/components/feedback-detail";
import { withBasePath } from "@/lib/base-path";
import {
  FEEDBACK_KIND_LABEL,
  FEEDBACK_NOTE_MAX,
  FEEDBACK_TAGS,
  feedbackDayLabel,
  type DoneItem,
  type FeedbackEntry,
  type FeedbackTag,
} from "../../contract";

export type FeedbackCard = DoneItem & { imageUrl: string | null };

const TAG_HINT: Record<FeedbackTag, string> = {
  Good: "Keep it",
  Change: "Needs a change",
  Revert: "Undo it",
  Overkill: "Too much",
};

const SCROLL_KEY = "desk-feedback-scroll";

export function FeedbackList({
  fresh,
  earlier,
  entries,
}: {
  fresh: FeedbackCard[];
  earlier: FeedbackCard[];
  entries: Record<string, FeedbackEntry>;
}) {
  const router = useRouter();
  // Coming back from an item's detail view: put the list where it was.
  useLayoutEffect(() => {
    const [at, y] = (window.sessionStorage.getItem(SCROLL_KEY) ?? "").split(":").map(Number);
    window.sessionStorage.removeItem(SCROLL_KEY);
    if (y > 0 && Date.now() - at < 30 * 60_000) window.scrollTo(0, y);
  }, []);
  const [showEarlier, setShowEarlier] = useState(false);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function markAll() {
    setMarking(true);
    setError(null);
    const res = await fetch(withBasePath("/api/feedback/checked"), { method: "POST" }).catch(() => null);
    setMarking(false);
    if (!res?.ok) {
      setError("Couldn’t save. Try again.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="fb">
      <div className="fb-bar">
        <button type="button" className="btn fb-mark" onClick={() => void markAll()} disabled={marking || fresh.length === 0}>
          {marking ? "Saving…" : "Mark all checked"}
        </button>
        {earlier.length > 0 ? (
          <button type="button" className="text-btn fb-toggle" aria-expanded={showEarlier} onClick={() => setShowEarlier((v) => !v)}>
            {showEarlier ? "Hide earlier" : `Show earlier (${earlier.length})`}
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="fb-error" role="alert">
          {error}
        </p>
      ) : null}
      {fresh.length === 0 ? <p className="empty fb-empty">You’re caught up. New work lands here as bots finish it.</p> : null}
      <ol className="fb-list" aria-label="New since you last checked">
        {fresh.map((item) => (
          <FeedbackItem key={item.id} item={item} entry={entries[item.id] ?? null} />
        ))}
      </ol>
      {showEarlier && earlier.length > 0 ? (
        <section className="fb-earlier" aria-labelledby="fb-earlier">
          <h2 id="fb-earlier" className="home-h2">
            Earlier
          </h2>
          <ol className="fb-list">
            {earlier.map((item) => (
              <FeedbackItem key={item.id} item={item} entry={entries[item.id] ?? null} />
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}

export function FeedbackItem({
  item,
  entry,
  detail = false,
  shots = [],
}: {
  item: FeedbackCard;
  entry: FeedbackEntry | null;
  detail?: boolean;
  shots?: DetailShot[];
}) {
  const router = useRouter();
  const [saved, setSaved] = useState<FeedbackEntry | null>(entry);
  const [tag, setTag] = useState<FeedbackTag | null>(entry?.tag ?? null);
  const [note, setNote] = useState(entry?.note ?? "");
  const [noteOpen, setNoteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(nextTag: FeedbackTag | null, nextNote: string) {
    setBusy(true);
    setError(null);
    const res = await fetch(withBasePath("/api/feedback"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_id: item.id, tag: nextTag, note: nextNote }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const body = res ? ((await res.json().catch(() => ({}))) as { error?: string }) : {};
      setError(body.error ? `Not saved: ${body.error}.` : "Not saved. Try again.");
      return;
    }
    const { entry: next } = (await res.json()) as { entry: FeedbackEntry };
    setSaved(next);
    // The list behind this page must show the new tag when Back returns to it.
    if (detail) router.refresh();
    setNoteOpen(false);
  }

  function pick(next: FeedbackTag) {
    const value = tag === next ? null : next;
    setTag(value);
    if (value || note.trim()) void send(value, note.trim());
  }

  const internal = item.link?.startsWith("/");
  return (
    <li id={`fb-${item.id}`} className={`fb-item ${detail ? "fb-detail" : ""}`}>
      <p className="fb-meta">
        <span>{FEEDBACK_KIND_LABEL[item.kind]}</span>
        <span aria-hidden="true">·</span>
        <span>{item.bot}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={item.at}>{feedbackDayLabel(item.at)}</time>
      </p>
      <h3 className="fb-title">{detail ? item.title : <Link href={`/feedback/${item.id}`} onClick={() => window.sessionStorage.setItem(SCROLL_KEY, `${Date.now()}:${window.scrollY}`)}>{item.title}</Link>}</h3>
      {detail ? (
        <FeedbackDetailBody item={item} shots={shots} />
      ) : (
        <>
        {item.why ? <p className="fb-why">{item.why}</p> : null}
        {item.imageUrl ? (
          <a className="fb-shot" href={item.imageUrl.startsWith("/") ? withBasePath(item.imageUrl) : item.imageUrl} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.imageUrl.startsWith("/") ? withBasePath(item.imageUrl) : item.imageUrl} alt={`Screenshot: ${item.title}`} loading="lazy" />
          </a>
        ) : null}
        {item.link ? (
          <p className="fb-links">
            {internal ? (
              <Link href={item.link}>{item.linkLabel ?? "Open"} →</Link>
            ) : (
              <a href={item.link} target="_blank" rel="noreferrer">
                {item.linkLabel ?? linkLabel(item.link)} ↗
              </a>
            )}
          </p>
        ) : item.source && !item.imageUrl ? (
          <p className="fb-source">{item.source}</p>
        ) : null}
        </>
      )}
      <div className="fb-react" role="group" aria-label={`Feedback on ${item.title}`}>
        {FEEDBACK_TAGS.map((t) => (
          <button
            key={t}
            type="button"
            className={`fb-tag fb-tag-${t.toLowerCase()} ${tag === t ? "fb-tag-on" : ""}`}
            aria-pressed={tag === t}
            title={TAG_HINT[t]}
            disabled={busy}
            onClick={() => pick(t)}
          >
            {t}
          </button>
        ))}
        {!noteOpen ? (
          <button type="button" className="text-btn fb-note-open" onClick={() => setNoteOpen(true)}>
            {note ? "Edit note" : "Add note"}
          </button>
        ) : null}
      </div>
      {noteOpen ? (
        <div className="fb-note">
          <label className="note-label" htmlFor={`fb-note-${item.id}`}>
            What should {item.bot} know?
          </label>
          <textarea
            id={`fb-note-${item.id}`}
            className="note fb-textarea"
            rows={3}
            maxLength={FEEDBACK_NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Keep the band, but make it shorter on phones."
          />
          <div className="fb-note-actions">
            <button
              type="button"
              className="btn btn-approve"
              disabled={busy || (!note.trim() && !tag)}
              onClick={() => void send(tag, note.trim())}
            >
              {busy ? "Saving…" : "Save"}
            </button>
            <button type="button" className="text-btn" onClick={() => setNoteOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      {error ? (
        <p className="fb-error" role="alert">
          {error}
        </p>
      ) : saved ? (
        <p className="fb-saved" role="status">
          Sent to {saved.bot}: {saved.tag ?? "Note"}
          {saved.note ? ` — “${saved.note}”` : ""}
        </p>
      ) : null}
    </li>
  );
}

function linkLabel(url: string): string {
  const pr = url.match(/github\.com\/[^/]+\/([^/]+)\/pull\/(\d+)/);
  if (pr) return `${pr[1]} #${pr[2]}`;
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return "Link";
  }
}
