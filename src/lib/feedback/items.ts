import { isClosedStatus } from "@/lib/decide";
import { mergeDoneItems, type DoneItem } from "../../../contract";
import { displayTitle } from "@/lib/queue";
import type { BriefRow } from "@/lib/types";
import { loadFeedback } from "@/lib/feedback/store";

const DECISION_LOOKBACK_DAYS = 45;

function clip(text: string | null | undefined, n: number): string | null {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  if (!t) return null;
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

/** Done / Declined decisions as feed items; owner = the raising agent. */
export function closedDecisionItems(rows: BriefRow[], now: Date): DoneItem[] {
  const since = new Date(now.getTime() - DECISION_LOOKBACK_DAYS * 86_400_000).toISOString().slice(0, 10);
  return rows
    .filter((row) => isClosedStatus(row.status) && row.lastUpdated && row.lastUpdated >= since)
    .map((row) => {
      const raw = row.lastUpdated!.length <= 10 ? `${row.lastUpdated}T00:00:00Z` : row.lastUpdated!;
      return {
        id: `decision-${row.id}`,
        kind: "decision" as const,
        title: `${row.status === "Declined" ? "Declined" : "Closed"}: ${displayTitle(row.item)}`,
        why: clip(row.reply, 200),
        bot: row.raisedBy?.name ?? row.owner ?? "Agent",
        at: new Date(Date.parse(raw)).toISOString(),
        link: `/d/${row.id}`,
        linkLabel: "Open decision",
        image: null,
        source: null,
      };
    })
    .filter((item) => !Number.isNaN(Date.parse(item.at)) && item.at <= now.toISOString());
}

export async function listDoneItems(rows: BriefRow[], now = new Date()): Promise<DoneItem[]> {
  const data = await loadFeedback();
  return mergeDoneItems(data.items, closedDecisionItems(rows, now));
}
