import { BlockList } from "@/components/block-renderer";
import type { DecisionEvidence, EvidenceLink } from "@/lib/decision-evidence";

function isWorkspacePath(p: string): boolean {
  return p.startsWith("/") || p.startsWith("~");
}

/** "What this is and why it matters now", at the top of the page. */
export function DecisionSummary({ evidence, fallbackUpdated }: { evidence: DecisionEvidence; fallbackUpdated: string | null }) {
  if (evidence.summary.length === 0 && !evidence.needsConfirm) return null;
  const updated = evidence.lastUpdated ?? fallbackUpdated;
  return (
    <section className="decision-summary" aria-labelledby="summary-title">
      {evidence.needsConfirm ? (
        <p className="needs-confirm">
          <span className="needs-confirm-label">Needs confirm</span> {evidence.needsConfirm}
        </p>
      ) : null}
      {evidence.summary.length > 0 ? (
        <>
          <h2 id="summary-title" className="kicker">
            What this is and why it matters now
          </h2>
          <BlockList blocks={evidence.summary} />
        </>
      ) : null}
      {updated ? <p className="decision-summary-updated">Last updated {updated}</p> : null}
    </section>
  );
}

function LinkRow({ links }: { links: EvidenceLink[] }) {
  if (links.length === 0) return null;
  return (
    <p className="option-links">
      {links.map((link) => (
        <a key={link.url + link.label} href={link.url} target="_blank" rel="noreferrer">
          {link.label} ↗
        </a>
      ))}
    </p>
  );
}

/** Each option side by side, with its picture and links. */
export function DecisionOptions({ evidence }: { evidence: DecisionEvidence }) {
  if (evidence.options.length === 0) return null;
  return (
    <section className="decision-options" aria-label="Options">
      <ol className={`option-grid option-grid-${Math.min(evidence.options.length, 3)}`}>
        {evidence.options.map((option) => (
          <li key={option.id} className="option-card">
            <h3 className="option-label">{option.label}</h3>
            {option.images.map((image) => (
              <a key={image.url} className="option-image" href={image.url} target="_blank" rel="noreferrer">
                {/* Notion file URLs expire; fetched fresh on each load. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={image.caption ?? option.label} loading="lazy" />
              </a>
            ))}
            {option.text.length > 0 ? (
              <div className="option-text">
                <BlockList blocks={option.text} />
              </div>
            ) : null}
            <LinkRow links={option.links} />
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Links & sources, on every decision. */
export function DecisionSources({ links, paths }: { links: EvidenceLink[]; paths: string[] }) {
  if (links.length === 0 && paths.length === 0) return null;
  return (
    <section className="decision-sources" aria-labelledby="sources-title">
      <h2 id="sources-title" className="kicker">
        Links &amp; sources
      </h2>
      <ul>
        {links.map((link) => (
          <li key={link.url + link.label}>
            <a href={link.url} target="_blank" rel="noreferrer">
              {link.label} ↗
            </a>
          </li>
        ))}
        {paths.map((p) => (
          <li key={p}>
            {isWorkspacePath(p) ? <code>{p}</code> : <span>{p}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
