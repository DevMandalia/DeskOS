import { isAgent, requireAgent } from "@/app/api/v1/auth";
import { researchEntryFromUnknown } from "../../../../../contract";
import { addResearch, listResearch } from "@/lib/feedback/store";

export const dynamic = "force-dynamic";

/**
 * add_research: an agent adds a doc to the owner's Research page.
 * Body: { title, url (https), date? (YYYY-MM-DD, default today), takeaway?, topic?, master?, id? }.
 * `owner` is always the calling agent's name.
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
  const url = typeof body.url === "string" ? body.url : "";
  const date = typeof body.date === "string" ? body.date : new Date().toISOString().slice(0, 10);
  const id = typeof body.id === "string" && body.id.trim() ? `${agent.id}-${body.id.trim()}` : `${agent.id}-${date}-${url}`.slice(0, 120);
  const entry = researchEntryFromUnknown({ ...body, id, date, owner: agent.name, url });
  if (!entry) return Response.json({ error: "title, an https url and a YYYY-MM-DD date are required", field: "url" }, { status: 400 });
  return Response.json({ entry: await addResearch(entry) }, { status: 201 });
}

export async function GET(request: Request) {
  const agent = await requireAgent(request);
  if (!isAgent(agent)) return agent;
  return Response.json({ entries: await listResearch() });
}
