import { isAgent, requireAgent } from "@/app/api/v1/auth";
import { requirementsItemFromUnknown } from "../../../../../contract";
import { addRequirementsItem, followUpsFor, listRequirements } from "@/lib/feedback/store";

export const dynamic = "force-dynamic";

/**
 * raise_needs_requirements: an agent asks the owner for the missing spec on an item.
 * Body: { id, title, builder?, source?, source_url?, known?: string[], questions: string[] (1-12), at? }.
 * `owner` is always the calling agent's name; the answers come back as follow-ups.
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
  const id = typeof body.id === "string" && body.id.trim() ? `${agent.id}-${body.id.trim()}` : "";
  const item = requirementsItemFromUnknown({ ...body, id, owner: agent.name, at: typeof body.at === "string" ? body.at : new Date().toISOString() });
  if (!item) return Response.json({ error: "id, title and at least one question are required", field: "questions" }, { status: 400 });
  return Response.json({ item: await addRequirementsItem(item) }, { status: 201 });
}

/** The owner's saved answers for this agent's items, plus requirements follow-ups (`?since=<ISO>` for new ones). */
export async function GET(request: Request) {
  const agent = await requireAgent(request);
  if (!isAgent(agent)) return agent;
  const since = new URL(request.url).searchParams.get("since");
  const mine = (await listRequirements()).filter((r) => r.item.owner.toLowerCase() === agent.name.toLowerCase() || r.item.builder?.toLowerCase() === agent.name.toLowerCase());
  const follow = (await followUpsFor(agent.name, since)).filter((f) => f.kind === "requirements");
  return Response.json({ items: mine.map((r) => ({ ...r.item, answers: r.saved?.answers ?? {} })), follow_ups: follow });
}
