import type { Metadata } from "next";

import { DeskFrame } from "@/components/desk-frame";
import { FeedbackList, type FeedbackCard } from "@/components/feedback-list";
import { feedbackTimeLabel, splitByChecked, type DoneItem } from "../../../contract";
import { listDoneItems } from "@/lib/feedback/items";
import { loadFeedback } from "@/lib/feedback/store";
import { listOwnerRows } from "@/lib/owner-rows";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Feedback" };

function card(item: DoneItem): FeedbackCard {
  return { ...item, imageUrl: item.image && /^(https:\/\/|\/)/.test(item.image) ? item.image : null };
}

/** Done since you last checked: agents report work, the owner reacts after the fact. */
export default async function FeedbackPage() {
  const user = await requireUser();
  const rows = await listOwnerRows();
  const now = new Date();
  const [items, data] = await Promise.all([listDoneItems(rows, now), loadFeedback()]);
  const { fresh, earlier } = splitByChecked(items, data.state.lastChecked, now);
  const since = data.state.lastChecked ? `since ${feedbackTimeLabel(data.state.lastChecked)}` : "in the last 7 days";

  return (
    <DeskFrame email={user.email} rows={rows} scope={{ area: null, view: "waiting", includeDone: false }} feedback>
      <div className="desk fb-page">
        <header className="desk-head">
          <h1>Feedback</h1>
          <p className="desk-sub">
            {fresh.length === 0 ? `Nothing new ${since}.` : `${fresh.length} done ${since}.`} Tag anything; the agent that did it gets your note.
          </p>
        </header>
        <FeedbackList fresh={fresh.map(card)} earlier={earlier.map(card)} entries={data.state.entries} />
      </div>
    </DeskFrame>
  );
}
