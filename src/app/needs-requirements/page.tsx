import type { Metadata } from "next";

import { DeskFrame } from "@/components/desk-frame";
import { RequirementsList } from "@/components/requirements-list";
import { listOwnerRows } from "@/lib/owner-rows";
import { listRequirements } from "@/lib/feedback/store";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Needs requirements" };

/** Items whose spec or context is missing: answer the questions inline. */
export default async function RequirementsPage() {
  const user = await requireUser();
  const rows = await listOwnerRows();
  const cards = (await listRequirements()).map(({ item, saved }) => ({ item, deskHref: null, saved }));
  return (
    <DeskFrame email={user.email} rows={rows} scope={{ area: null, view: "waiting", includeDone: false }} requirements>
      <div className="desk fb-page">
        <header className="desk-head">
          <h1>Needs requirements</h1>
          <p className="desk-sub">
            {cards.length === 0
              ? "Nothing is waiting on requirements."
              : `${cards.length} ${cards.length === 1 ? "item has" : "items have"} no spec yet. Answer what you can; the owner gets it.`}
          </p>
        </header>
        <RequirementsList cards={cards} allowUploads={false} />
      </div>
    </DeskFrame>
  );
}
