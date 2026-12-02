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
  type RequirementsAnswers,
  type RequirementsItem,
  requirementsItemFromUnknown,
  researchEntryFromUnknown,
  sortResearch,
  type ResearchEntry,
} from "../../../contract";
import { demoDoneItems, demoRequirementsItems, demoResearch } from "@/lib/feedback/seed";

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
  /** Needs requirements: items with no spec yet, and the owner's saved answers by item id. */
  requirements: RequirementsItem[];
  requirementsAnswers: Record<string, RequirementsAnswers>;
  /** Research docs (the index page), added by agents. */
  research: ResearchEntry[];
};

const g = globalThis as unknown as { __deskFeedback?: FeedbackData };

function fresh(): FeedbackData {
  return { items: isDemoMode() ? demoDoneItems(new Date()) : [], state: emptyFeedbackState(),
    followUps: [],
    requirements: isDemoMode() ? demoRequirementsItems(new Date()) : [],
    requirementsAnswers: {},
    research: isDemoMode() ? demoResearch(new Date()) : [],
  };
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
      requirements: (raw.requirements ?? []).map(requirementsItemFromUnknown).filter((i): i is RequirementsItem => Boolean(i)),
      requirementsAnswers: raw.requirementsAnswers ?? {},
      research: (raw.research ?? []).map(researchEntryFromUnknown).filter((e): e is ResearchEntry => Boolean(e)),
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

/** Agents raise an item that needs requirements (POST /api/v1/needs-requirements). Same id replaces the item, never its answers. */
export async function addRequirementsItem(item: RequirementsItem): Promise<RequirementsItem> {
  const data = await loadFeedback();
  data.requirements = [item, ...data.requirements.filter((i) => i.id !== item.id)].slice(0, 200);
  await saveData(data);
  return item;
}

export async function listRequirements(): Promise<{ item: RequirementsItem; saved: RequirementsAnswers | null }[]> {
  const data = await loadFeedback();
  return [...data.requirements]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((item) => ({ item, saved: data.requirementsAnswers[item.id] ?? null }));
}

export async function saveRequirementsAnswers(answers: RequirementsAnswers, followUps: FeedbackFollowUp[]): Promise<void> {
  const data = await loadFeedback();
  data.requirementsAnswers[answers.id] = answers;
  data.followUps.push(...followUps);
  await saveData(data);
}

export async function listResearch(): Promise<ResearchEntry[]> {
  return sortResearch((await loadFeedback()).research);
}

/** Agents add a research doc (POST /api/v1/research). Same id replaces. */
export async function addResearch(entry: ResearchEntry): Promise<ResearchEntry> {
  const data = await loadFeedback();
  data.research = [entry, ...data.research.filter((e) => e.id !== entry.id)].slice(0, 500);
  await saveData(data);
  return entry;
}
