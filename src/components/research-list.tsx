"use client";

import { useState } from "react";

import { filterResearch, researchOwners, researchTopics, type ResearchEntry } from "../../contract";

function dayLabel(date: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

export function ResearchList({ entries }: { entries: ResearchEntry[] }) {
  const [owner, setOwner] = useState("");
  const [topic, setTopic] = useState("");
  const owners = researchOwners(entries);
  const topics = researchTopics(entries);
  const shown = filterResearch(entries, { owner, topic });
  if (entries.length === 0) return null;
  return (
    <>
      <div className="rs-filters" role="group" aria-label="Filter research">
        <label className="rs-filter">
          <span className="rs-filter-label">Owner</span>
          <select value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">All owners</option>
            {owners.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>
        {topics.length > 0 ? (
          <label className="rs-filter">
            <span className="rs-filter-label">Topic</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">All topics</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      {shown.length === 0 ? (
        <p className="empty fb-empty">Nothing matches those filters.</p>
      ) : (
        <ol className="fb-list rs-list" aria-label="Research docs">
          {shown.map((e) => (
            <li key={e.id} className={`rs-card ${e.master ? "rs-master" : ""}`}>
              <a className="rs-link" href={e.url} target="_blank" rel="noreferrer">
                <p className="fb-meta">
                  {e.master ? <span className="rs-pin">Master plan</span> : null}
                  {e.master ? <span aria-hidden="true">·</span> : null}
                  <span>{e.owner}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={e.date}>{dayLabel(e.date)}</time>
                  {e.topic ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{e.topic}</span>
                    </>
                  ) : null}
                </p>
                <h3 className="fb-title">{e.title} ↗</h3>
                {e.takeaway ? <p className="fb-why">{e.takeaway}</p> : null}
              </a>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
