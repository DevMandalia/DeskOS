import { after, NextResponse } from "next/server";

import { loadAgentStore } from "@/adapters/load";
import { notifyAgent } from "@/lib/agent-notify";
import { buildFeedbackEntry, buildFollowUp, followUpAsk, parseFeedbackBody } from "../../../../contract";
import { listDoneItems } from "@/lib/feedback/items";
import { saveFeedback } from "@/lib/feedback/store";
import { listOwnerRows } from "@/lib/owner-rows";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Owner saves a tag / note; the owning agent gets a follow-up (webhook + /api/v1/feedback). */
export async function POST(request: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const parsed = parseFeedbackBody(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error, field: parsed.field }, { status: 400 });
  const items = await listDoneItems(await listOwnerRows());
  const item = items.find((i) => i.id === parsed.value.itemId);
  if (!item) return NextResponse.json({ error: "unknown item", field: "item_id" }, { status: 404 });
  const entry = buildFeedbackEntry(parsed.value, item, new Date());
  const followUp = buildFollowUp(entry, item);
  await saveFeedback(entry, followUp);
  after(async () => {
    const agents = await loadAgentStore();
    const agent = (await agents.list()).find((a) => !a.revokedAt && a.name.toLowerCase() === item.bot.toLowerCase()) ?? null;
    await notifyAgent(agent, {
      type: "desk_feedback",
      item_id: item.id,
      title: item.title,
      kind: item.kind,
      tag: entry.tag,
      note: entry.note,
      ask: followUpAsk(entry.tag),
      link: item.link,
      at: entry.at,
    });
  });
  return NextResponse.json({ entry });
}
