import { BackToList } from "@/components/back-link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DeskFrame } from "@/components/desk-frame";
import { FeedbackItem } from "@/components/feedback-list";
import { listDoneItems } from "@/lib/feedback/items";
import { demoDoneItems } from "@/lib/feedback/seed";
import { loadFeedback } from "@/lib/feedback/store";
import { isStaticDemo } from "@/lib/demo-mode";
import { listOwnerRows } from "@/lib/owner-rows";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Feedback" };

/** The static demo has no server: pre-render the sample items. Live deployments render on request. */
export function generateStaticParams() {
  return isStaticDemo() ? demoDoneItems(new Date()).map((i) => ({ id: i.id })) : [];
}

/** One done item in full: the whole why, the screenshot, source, and the tag/note controls. */
export default async function FeedbackDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const rows = await listOwnerRows();
  const [items, data] = await Promise.all([listDoneItems(rows, new Date()), loadFeedback()]);
  const item = items.find((i) => i.id === id);
  if (!item) notFound();
  const shotUrl = (image: string) => (/^(https:\/\/|\/)/.test(image) ? image : null);
  const shots = (item.detail?.shots ?? []).flatMap((s) => {
    const url = shotUrl(s.image);
    return url ? [{ label: s.label, url }] : [];
  });
  const imageUrl = item.image && /^(https:\/\/|\/)/.test(item.image) ? item.image : null;
  if (shots.length === 0 && imageUrl) shots.push({ label: "Screenshot", url: imageUrl });
  return (
    <DeskFrame email={user.email} rows={rows} scope={{ area: null, view: "waiting", includeDone: false }} feedback>
      <div className="desk fb-page">
        <p className="fb-back">
          <BackToList itemId={item.id} />
        </p>
        <ol className="fb-list">
          <FeedbackItem item={{ ...item, imageUrl }} entry={data.state.entries[item.id] ?? null} shots={shots} detail />
        </ol>
      </div>
    </DeskFrame>
  );
}
