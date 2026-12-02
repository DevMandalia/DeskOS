import Link from "next/link";

import { FocusToggle } from "@/components/focus-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { BATCH_HREF, BOARD_HREF, CHATS_HREF, FEEDBACK_HREF, REQUIREMENTS_HREF, RESEARCH_HREF, HOME_HREF, REVIEW_HREF, STATS_HREF, type DeskScope, type NavModel } from "@/lib/nav";

const SETTINGS_HREF = "/settings";

/**
 * Slim left nav: the status views with counts, then areas (folded unless one
 * is selected). The waiting list itself lives on the desk, not here.
 */
export function SideNav({
  nav,
  scope,
  currentId,
  home = false,
  board = false,
  feedback = false,
  requirements = false,
  research = false,
}: {
  nav: NavModel;
  scope: DeskScope;
  currentId?: string | null;
  home?: boolean;
  board?: boolean;
  feedback?: boolean;
  requirements?: boolean;
  research?: boolean;
}) {
  const page = home || board || feedback || requirements || research;
  return (
    <nav className="side-nav-inner" aria-label="Desk">
      <p className="side-brand">
        <span className="live-dot" aria-hidden="true" />
        Desk
      </p>
      <div className="side-top">
        <Link
          href={HOME_HREF}
          className={`side-link side-home ${home ? "side-link-active" : ""}`}
          aria-current={home ? "page" : undefined}
        >
          <span className="side-link-name">Home</span>
        </Link>
        <Link
          href={BOARD_HREF}
          className={`side-link side-home side-board ${board ? "side-link-active" : ""}`}
          aria-current={board ? "page" : undefined}
        >
          <span className="side-link-name">Board</span>
        </Link>
        <Link
          href={FEEDBACK_HREF}
          className={`side-link side-home side-feedback ${feedback ? "side-link-active" : ""}`}
          aria-current={feedback ? "page" : undefined}
        >
          <span className="side-link-name">Feedback</span>
          <span className="side-link-note">Done since</span>
        </Link>
        <Link
          href={REQUIREMENTS_HREF}
          className={`side-link side-home side-requirements ${requirements ? "side-link-active" : ""}`}
          aria-current={requirements ? "page" : undefined}
        >
          <span className="side-link-name">Needs requirements</span>
        </Link>
        <Link
          href={RESEARCH_HREF}
          className={`side-link side-home side-research ${research ? "side-link-active" : ""}`}
          aria-current={research ? "page" : undefined}
        >
          <span className="side-link-name">Research</span>
        </Link>
      </div>
      <div className="side-section">
        <h2 className="side-label">Views</h2>
        <ul className="side-list">
          {nav.views.map((view) => (
            <li key={view.key}>
              <Link
                href={view.href}
                className={`side-link ${view.active && !page ? "side-link-active" : ""} ${
                  view.key === "waiting" && view.count > 0 ? "side-link-wait" : ""
                }`}
                aria-current={view.active && !currentId && !page ? "page" : undefined}
              >
                <span className="side-link-name">{view.label}</span>
                <span className="side-count" aria-label={`${view.count} items`}>
                  {view.count}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <details className="side-section side-areas" open={Boolean(scope.area)}>
        <summary className="side-label side-summary">
          Areas
        </summary>
        <ul className="side-list">
          <li>
            <Link
              href={nav.allAreasHref}
              className={`side-link ${scope.area || page ? "" : "side-link-active"}`}
            >
              <span className="side-link-name">All areas</span>
              <span className="side-count" aria-label={`${nav.totalWaiting} waiting`}>
                {nav.totalWaiting}
              </span>
            </Link>
          </li>
          {nav.areas.map((area) => (
            <li key={area.area}>
              <Link
                href={area.href}
                className={`side-link ${area.active ? "side-link-active" : ""}`}
              >
                <span className="side-link-name">{area.area}</span>
                <span className="side-count" aria-label={`${area.count} waiting`}>
                  {area.count}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </details>
      <div className="side-section">
        <Link href={REVIEW_HREF} className="side-link">
          <span className="side-link-name">Review</span>
        </Link>
        <Link href={BATCH_HREF} className="side-link">
          <span className="side-link-name">Batch</span>
        </Link>
        <Link href={STATS_HREF} className="side-link">
          <span className="side-link-name">Stats</span>
        </Link>
        <Link href={CHATS_HREF} className="side-link">
          <span className="side-link-name">Chats</span>
        </Link>
        <Link href={SETTINGS_HREF} className="side-link">
          <span className="side-link-name">Settings</span>
        </Link>
      </div>
      <div className="theme-toggle-slot">
        <FocusToggle />
        <ThemeToggle />
      </div>
    </nav>
  );
}
