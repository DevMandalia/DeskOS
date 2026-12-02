import Link from "next/link";
import type { ReactNode } from "react";

import { AppFrame } from "@/components/app-frame";
import { ChatPanel } from "@/components/chat-panel";
import { SideNav } from "@/components/side-nav";
import { SiteHeader } from "@/components/site-header";
import { isChatConfigured } from "@/lib/chat";
import { DEMO_CHAT_README_HREF, isStaticDemo } from "@/lib/demo-mode";
import { CHAT_COMPLETIONS_ENV } from "@/lib/env";
import { BOARD_HREF, buildNav, deskHref, FEEDBACK_HREF, HOME_HREF, REQUIREMENTS_HREF, RESEARCH_HREF, type DeskScope } from "@/lib/nav";
import { displayTitle } from "@/lib/queue";
import type { BriefRow } from "@/lib/types";

/** Header + left nav + main + right chat panel, shared by the desk and decision pages. */
export function DeskFrame({
  email,
  rows,
  scope,
  currentId,
  home = false,
  board = false,
  feedback = false,
  requirements = false,
  research = false,
  children,
}: {
  email?: string | null;
  rows: BriefRow[];
  scope: DeskScope;
  currentId?: string | null;
  home?: boolean;
  board?: boolean;
  feedback?: boolean;
  requirements?: boolean;
  research?: boolean;
  children: ReactNode;
}) {
  const current = currentId ? rows.find((r) => r.id === currentId) : undefined;
  const navModel = buildNav(rows, scope);
  const waiting = navModel.views.find((v) => v.key === "waiting")?.count ?? 0;
  return (
    <AppFrame
      header={<SiteHeader email={email} waiting={waiting} />}
      nav={<SideNav nav={navModel} scope={scope} currentId={currentId} home={home} board={board} feedback={feedback} requirements={requirements} research={research} />}
      navRail={
        <>
          <Link href={HOME_HREF} className="rail-link" aria-label="Home" title="Home">
            <span aria-hidden="true">⌂</span>
          </Link>
          <Link href={BOARD_HREF} className="rail-link" aria-label="Board" title="Board">
            <span aria-hidden="true">▦</span>
          </Link>
          <Link href={FEEDBACK_HREF} className="rail-link" aria-label="Feedback" title="Feedback">
            <span aria-hidden="true">✎</span>
          </Link>
          <Link href={REQUIREMENTS_HREF} className="rail-link" aria-label="Needs requirements" title="Needs requirements">
            <span aria-hidden="true">?</span>
          </Link>
          <Link href={RESEARCH_HREF} className="rail-link" aria-label="Research" title="Research">
            <span aria-hidden="true">◎</span>
          </Link>
          <Link
            href={deskHref({ view: "waiting" })}
            className="rail-link rail-link-wait"
            aria-label={`Waiting on you: ${waiting}`}
            title="Waiting on you"
          >
            {waiting}
          </Link>
        </>
      }
      panel={
        isStaticDemo() ? (
          <DemoChatOff />
        ) : (
          <ChatPanel
            configured={isChatConfigured()}
            rowId={current?.id ?? null}
            title={current ? displayTitle(current.item) : null}
          />
        )
      }
    >
      {children}
    </AppFrame>
  );
}

/** Static-demo empty chat: same card + padding as the live desk's `.chat-empty`. */
function DemoChatOff() {
  return (
    <section className="chat" aria-labelledby="demo-chat-off-title">
      <div className="chat-empty" role="note">
        <p className="chat-empty-title" id="demo-chat-off-title">
          Chat is off
        </p>
        <p>
          Set <code>{CHAT_COMPLETIONS_ENV}</code> to enable.{" "}
          <a href={DEMO_CHAT_README_HREF}>README</a>.
        </p>
      </div>
    </section>
  );
}
