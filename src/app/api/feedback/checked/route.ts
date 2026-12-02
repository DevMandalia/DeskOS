import { NextResponse } from "next/server";

import { markChecked } from "@/lib/feedback/store";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/** "Mark all checked": everything up to now moves under Earlier. */
export async function POST() {
  if (!(await currentUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const state = await markChecked(new Date());
  return NextResponse.json({ lastChecked: state.lastChecked });
}
