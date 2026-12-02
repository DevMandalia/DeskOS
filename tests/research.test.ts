import { describe, expect, it } from "vitest";

import { filterResearch, researchFromUnknown, sortResearch, type ResearchEntry } from "../contract";
import { addResearch, listResearch } from "@/lib/feedback/store";

const e = (id: string, date: string, extra: Partial<ResearchEntry> = {}): ResearchEntry => ({
  id, date, title: `Doc ${id}`, owner: "Researcher", url: `https://app.notion.com/p/${id}`, takeaway: null, topic: null, master: false, ...extra,
});
const entries = [e("a", "2026-11-28", { topic: "signals" }), e("b", "2026-12-02", { master: true, title: "Master plan" }), e("c", "2026-12-01", { owner: "Trader", topic: "data" }), e("d", "2026-12-01", { owner: "Trader" })];

describe("research contract", () => {
    it("sorts master first, then newest date, later line first on a tie", () => {
    const snap = researchFromUnknown({ builtAt: "2026-12-02T20:00:00Z", skipped: 0, entries });
    expect(snap.entries.map((e) => e.title)).toEqual(["Master plan", "Doc d", "Doc c", "Doc a"]);
    expect(sortResearch(snap.entries)[0].master).toBe(true);
  });
  it("filters by owner and topic and drops invalid entries", () => {
    const snap = researchFromUnknown({ entries: [...entries, { id: "bad", title: "x" }, "junk"] });
    expect(snap.entries).toHaveLength(4);
    expect(filterResearch(snap.entries, { owner: "Trader" })).toHaveLength(2);
    expect(filterResearch(snap.entries, { owner: "Trader", topic: "data" })).toHaveLength(1);
    expect(filterResearch(snap.entries, {})).toHaveLength(4);
    expect(researchFromUnknown(null).entries).toEqual([]);
  });
});

describe("research store (memory)", () => {
  it("adds, replaces by id and lists sorted", async () => {
    const prev = process.env.DESK_SERVERLESS;
    process.env.DESK_SERVERLESS = "1";
    try {
      await addResearch(e("x1", "2026-12-01"));
      await addResearch({ ...e("x1", "2026-12-01"), title: "Renamed" });
      await addResearch(e("x2", "2026-12-02", { master: true }));
      expect((await listResearch()).map((r) => r.title)).toEqual(["Doc x2", "Renamed"]);
    } finally {
      process.env.DESK_SERVERLESS = prev;
      delete (globalThis as { __deskFeedback?: unknown }).__deskFeedback;
    }
  });
});
