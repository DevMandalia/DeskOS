import Link from "next/link";

import { withBasePath } from "@/lib/base-path";
import { feedbackTimeLabel, FEEDBACK_KIND_LABEL, type DoneItem, type ItemLink } from "../../contract";

export type DetailShot = { label: string; url: string };

const LINK_KIND: Record<ItemLink["kind"], string> = {
  pr: "PR",
  commit: "Commit",
  deploy: "Deploy",
  live: "Live",
  preview: "Preview",
  notion: "Notion",
  handoff: "Handoff",
  link: "Link",
};

const NOT_RECORDED = <span className="fb-none">Not recorded</span>;

/**
 * The depth behind a feed item (what and why, before/after, every link, owner,
 * revert path, source file). Only what the source recorded: gaps say "Not recorded".
 */
export function FeedbackDetailBody({ item, shots }: { item: DoneItem; shots: DetailShot[] }) {
  const d = item.detail ?? null;
  const summary = d?.summary ?? item.why;
  const links = (d?.links ?? []).filter((l) => l.kind !== "handoff");
  const source = d?.handoff ?? item.source;
  return (
    <div className="fb-body">
      <section className="fb-sec" aria-labelledby={`fb-what-${item.id}`}>
        <h4 id={`fb-what-${item.id}`} className="sc-h">What was done and why</h4>
        <p className="fb-why">{summary ?? NOT_RECORDED}</p>
      </section>

      <section className="fb-sec" aria-labelledby={`fb-shots-${item.id}`}>
        <h4 id={`fb-shots-${item.id}`} className="sc-h">Before / after</h4>
        {shots.length > 0 ? (
          <ul className="fb-shots">
            {shots.map((s) => (
              <li key={`${s.label}-${s.url}`}>
                <a className="fb-shot" href={withBasePath(s.url)} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={withBasePath(s.url)} alt={`${s.label}: ${item.title}`} loading="lazy" />
                </a>
                <span className="fb-shot-label">{s.label}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>{NOT_RECORDED}</p>
        )}
      </section>

      <section className="fb-sec" aria-labelledby={`fb-links-${item.id}`}>
        <h4 id={`fb-links-${item.id}`} className="sc-h">Links</h4>
        {links.length > 0 ? (
          <ul className="fb-linklist">
            {links.map((l) => (
              <li key={`${l.kind}-${l.url ?? l.label}`}>
                <span className="fb-linkkind">{LINK_KIND[l.kind]}</span>
                {l.url ? (
                  l.url.startsWith("/") ? (
                    <Link href={l.url}>{l.label}</Link>
                  ) : (
                    <a href={l.url} target="_blank" rel="noreferrer">
                      {l.label} ↗
                    </a>
                  )
                ) : (
                  <code className="fb-code">{l.label}</code>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>{NOT_RECORDED}</p>
        )}
      </section>

      <dl className="fb-facts">
        <dt>Owner</dt>
        <dd>{item.bot}</dd>
        <dt>Type</dt>
        <dd>{FEEDBACK_KIND_LABEL[item.kind]}</dd>
        <dt>When</dt>
        <dd>{feedbackTimeLabel(item.at)}</dd>
        <dt>Revert path</dt>
        <dd>{d?.revert ?? NOT_RECORDED}</dd>
        <dt>Source file</dt>
        <dd>{source ? <code className="fb-code">{source}</code> : NOT_RECORDED}</dd>
      </dl>
    </div>
  );
}
