import { after, NextResponse } from "next/server";

import { loadAgentStore } from "@/adapters/load";
import { notifyAgent } from "@/lib/agent-notify";
import { mergeAnswers, parseRequirementsBody, requirementsNote, requirementsRecipients, type FeedbackFollowUp } from "../../../../contract";
import { listRequirements, saveRequirementsAnswers } from "@/lib/feedback/store";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Owner saves answers to a Needs requirements item; the owning agent (and the builder) get a follow-up. */
export async function POST(request: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const id = typeof (body as { row_id?: unknown })?.row_id === "string" ? (body as { row_id: string }).row_id : "";
  const hit = (await listRequirements()).find((r) => r.item.id === id);
  if (!hit) return NextResponse.json({ error: "unknown item", field: "row_id" }, { status: 404 });
  const { item } = hit;
  const parsed = parseRequirementsBody(body, item.questions.length);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error, field: parsed.field }, { status: 400 });

  const now = new Date();
  const merged = mergeAnswers(hit.saved, item.id, parsed.value.answers, now, parsed.value.analyses);
  const note = requirementsNote(item, parsed.value.answers, parsed.value.analyses);
  const followUps: FeedbackFollowUp[] = requirementsRecipients(item).map((bot) => ({
    id: `${now.toISOString().replace(/[:.]/g, "-")}-requirements-${item.id.slice(0, 8)}-${bot.toLowerCase().replace(/\W+/g, "")}`,
    itemId: `requirements-${item.id}`,
    tag: null,
    note,
    at: now.toISOString(),
    bot,
    title: `Needs requirements: ${item.title}`,
    kind: "requirements",
    link: item.sourceUrl,
    source: `Owner ${item.owner}${item.builder ? `, builder ${item.builder}` : ""}`,
  }));
  await saveRequirementsAnswers(merged, followUps);
  after(async () => {
    const agents = await loadAgentStore();
    const all = await agents.list();
    for (const f of followUps) {
      const agent = all.find((a) => !a.revokedAt && a.name.toLowerCase() === f.bot.toLowerCase()) ?? null;
      await notifyAgent(agent, {
        type: "desk_feedback",
        item_id: f.itemId,
        title: f.title,
        kind: "requirements",
        tag: null,
        note: f.note,
        ask: "Use these answers to write the spec. Owner designs, builder builds. Report in your handoff.",
        link: f.link,
        at: f.at,
      });
    }
  });
  return NextResponse.json({ answers: merged });
}
