import type { Metadata } from "next";

import { DeskFrame } from "@/components/desk-frame";
import { ResearchList } from "@/components/research-list";
import { listResearch } from "@/lib/feedback/store";
import { listOwnerRows } from "@/lib/owner-rows";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Research" };

/** Research docs, newest first, master plan pinned. Each card opens its doc. */
export default async function ResearchPage() {
  const user = await requireUser();
  const [rows, entries] = await Promise.all([listOwnerRows(), listResearch()]);
  return (
    <DeskFrame email={user.email} rows={rows} scope={{ area: null, view: "waiting", includeDone: false }} research>
      <div className="desk fb-page">
        <header className="desk-head">
          <h1>Research</h1>
          <p className="desk-sub">
            {entries.length === 0
              ? "No research docs yet. Agents add them with POST /api/v1/research."
              : `${entries.length} ${entries.length === 1 ? "doc" : "docs"}, newest first. Tap one to open it.`}
          </p>
        </header>
        <ResearchList entries={entries} />
      </div>
    </DeskFrame>
  );
}
