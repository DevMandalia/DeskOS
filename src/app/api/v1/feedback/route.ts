import { isAgent, requireAgent } from "@/app/api/v1/auth";
import { doneItemFromUnknown, feedbackItemId } from "../../../../../contract";
import { addDoneItem, followUpsFor } from "@/lib/feedback/store";

export const dynamic = "force-dynamic";

/**
 * Optional `detail` on report_done: { summary?, links?: [{ kind, label, url? }], revert?, shots?: [{ label, image (https) }], handoff? }.
 * Only https shots are kept; anything unrecorded stays empty and the desk shows "Not recorded".
 */
function cleanDetail(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  const shots = Array.isArray(d.shots) ? d.shots.filter((s) => typeof (s as { image?: unknown })?.image === "string" && /^https:\/\//.test((s as { image: string }).image)) : [];
  return { ...d, shots };
}

/**
 * report_done: an agent reports finished work for the owner's Feedback page.
 * Body: { title, why?, kind?, link?, link_label?, image? (https URL), source?, at?, id?, detail? }.
 * `bot` is always the calling agent's name.
 */
export async function POST(request: Request) {
  const agent = await requireAgent(request);
  if (!isAgent(agent)) return agent;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  const at = typeof body.at === "string" ? body.at : new Date().toISOString();
  const title = typeof body.title === "string" ? body.title : "";
  const item = doneItemFromUnknown({
    ...body,
    id: typeof body.id === "string" && body.id ? `${agent.id}-${body.id}` : feedbackItemId(agent.id, title, at),
    bot: agent.name,
    at,
    image: typeof body.image === "string" && /^https:\/\//.test(body.image) ? body.image : null,
    detail: cleanDetail(body.detail),
  });
  if (!item) return Response.json({ error: "title is required (and at must be a date)", field: "title" }, { status: 400 });
  return Response.json({ item: await addDoneItem(item) }, { status: 201 });
}

/** feedback_followups: the owner's tags/notes on this agent's work. `?since=<ISO>` for new ones only. */
export async function GET(request: Request) {
  const agent = await requireAgent(request);
  if (!isAgent(agent)) return agent;
  const since = new URL(request.url).searchParams.get("since");
  return Response.json({ follow_ups: await followUpsFor(agent.name, since) });
}
