import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { dataDir } from "@/lib/env";
import { isDemoMode, isServerless } from "@/lib/stores";
import {
  doneItemFromUnknown,
  emptyFeedbackState,
  mergeDoneItems,
  type DoneItem,
  type FeedbackEntry,
  type FeedbackFollowUp,
  type FeedbackState,
} from "../../../contract";
import { demoDoneItems } from "@/lib/feedback/seed";

/**
 * Feedback store: done items reported by agents, the owner's tags/notes,
 * "last checked", and follow-ups waiting for each agent.
 *
 * On a disk: `<DESK_DATA_DIR>/feedback.json`. Serverless or demo: memory
 * (seeded with demo items in demo mode). Swap in a database the same way the
 * decision/task adapters do if you need durable serverless storage.
 */
export type FeedbackData = {
  items: DoneItem[];
  state: FeedbackState;
  followUps: FeedbackFollowUp[];
};

const g = globalThis as unknown as { __deskFeedback?: FeedbackData };

function fresh(): FeedbackData {
  return { items: isDemoMode() ? demoDoneItems(new Date()) : [], state: emptyFeedbackState(), followUps: [] };
}

function memoryBacked(): boolean {
  return isDemoMode() || isServerless();
}

function file(): string {
  return path.join(/*turbopackIgnore: true*/ dataDir(), "feedback.json");
}

export async function loadFeedback(): Promise<FeedbackData> {
  if (memoryBacked()) {
    if (!g.__deskFeedback) g.__deskFeedback = fresh();
    return g.__deskFeedback;
  }
  try {
    const raw = JSON.parse(await readFile(file(), "utf8")) as Partial<FeedbackData>;
    return {
      items: (raw.items ?? []).map(doneItemFromUnknown).filter((i): i is DoneItem => Boolean(i)),
      state: { ...emptyFeedbackState(), ...(raw.state ?? {}) },
      followUps: Array.isArray(raw.followUps) ? raw.followUps : [],
    };
  } catch {
    return fresh();
  }
}

async function saveData(data: FeedbackData): Promise<void> {
  if (memoryBacked()) {
    g.__deskFeedback = data;
    return;
  }
  await mkdir(path.dirname(file()), { recursive: true });
  await writeFile(file(), `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

/** Agents report finished work (POST /api/v1/feedback). Same id replaces. */
export async function addDoneItem(item: DoneItem): Promise<DoneItem> {
  const data = await loadFeedback();
  data.items = mergeDoneItems([item], data.items).slice(0, 500);
  await saveData(data);
  return item;
}

export async function markChecked(at: Date): Promise<FeedbackState> {
  const data = await loadFeedback();
  data.state.lastChecked = at.toISOString();
  await saveData(data);
  return data.state;
}

export async function saveFeedback(entry: FeedbackEntry, followUp: FeedbackFollowUp): Promise<FeedbackState> {
  const data = await loadFeedback();
  data.state.entries[entry.itemId] = entry;
  data.followUps.push(followUp);
  await saveData(data);
  return data.state;
}

/** Follow-ups for one agent (by name, case-insensitive), oldest first. */
export async function followUpsFor(agentName: string, since?: string | null): Promise<FeedbackFollowUp[]> {
  const data = await loadFeedback();
  const name = agentName.trim().toLowerCase();
  return data.followUps
    .filter((f) => f.bot.trim().toLowerCase() === name && (!since || f.at > since))
    .sort((a, b) => a.at.localeCompare(b.at));
}
