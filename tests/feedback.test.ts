import { afterEach, describe, expect, it } from "vitest";

import {
  buildFeedbackEntry,
  buildFollowUp,
  doneItemFromUnknown,
  feedbackItemId,
  followUpLine,
  mergeAnswers,
  parseRequirementsBody,
  requirementsItemFromUnknown,
  requirementsNote,
  requirementsRecipients,
  parseFeedbackBody,
  splitByChecked,
  type DoneItem,
} from "../contract";
import { addDoneItem, addRequirementsItem, followUpsFor, listRequirements, loadFeedback, markChecked, saveFeedback, saveRequirementsAnswers } from "@/lib/feedback/store";

const item = (id: string, at: string, extra: Partial<DoneItem> = {}): DoneItem => ({
  id,
  kind: "other",
  title: `Item ${id}`,
  why: null,
  bot: "Coder",
  at,
  link: null,
  linkLabel: null,
  image: null,
  source: null,
  ...extra,
});

describe("feedback contract", () => {
  it("parses a tag, a note, or both; rejects neither and bad tags", () => {
    expect(parseFeedbackBody({ item_id: "a", tag: "Change" })).toEqual({ ok: true, value: { itemId: "a", tag: "Change", note: "" } });
    expect(parseFeedbackBody({ item_id: "a", note: " shorter " })).toEqual({ ok: true, value: { itemId: "a", tag: null, note: "shorter" } });
    expect(parseFeedbackBody({ item_id: "a" }).ok).toBe(false);
    expect(parseFeedbackBody({ item_id: "a", tag: "Meh" }).ok).toBe(false);
    expect(parseFeedbackBody({ tag: "Good" }).ok).toBe(false);
    expect(parseFeedbackBody({ item_id: "a", note: "x".repeat(2001) }).ok).toBe(false);
  });

  it("splits new vs earlier by last checked, newest first", () => {
    const items = [item("1", "2026-12-01T10:00:00.000Z"), item("2", "2026-12-02T18:00:00.000Z"), item("3", "2026-11-20T10:00:00.000Z")];
    const now = new Date("2026-12-02T19:00:00.000Z");
    const split = splitByChecked(items, "2026-12-02T00:00:00.000Z", now);
    expect(split.fresh.map((i) => i.id)).toEqual(["2"]);
    expect(split.earlier.map((i) => i.id)).toEqual(["1", "3"]);
    const first = splitByChecked(items, null, now);
    expect(first.fresh.map((i) => i.id)).toEqual(["2", "1"]);
  });

  it("validates feed items and drops unsafe links", () => {
    expect(doneItemFromUnknown({ id: "x", title: "T", at: "nope" })).toBeNull();
    const ok = doneItemFromUnknown({ id: "x", title: "T", at: "2026-12-02T10:00-08:00", kind: "weird", link: "javascript:alert(1)" });
    expect(ok?.kind).toBe("other");
    expect(ok?.link).toBeNull();
    expect(ok?.at).toBe("2026-12-02T18:00:00.000Z");
  });

  it("builds a follow-up for the owning bot", () => {
    const it0 = item("abc", "2026-12-02T18:00:00.000Z", { bot: "Designer", title: "Logo 2d", link: "https://x.test/pr/1" });
    const entry = buildFeedbackEntry({ itemId: "abc", tag: "Revert", note: "too loud" }, it0, new Date("2026-12-02T18:40:00.000Z"));
    const f = buildFollowUp(entry, it0);
    expect(f.bot).toBe("Designer");
    expect(f.id).toContain("abc");
    expect(followUpLine(f)).toContain("Revert · Logo 2d — \"too loud\"");
    expect(followUpLine(f)).toContain("Dec 2, 10:40 AM PT");
  });

});

describe("feedback store (memory)", () => {
  const prev = process.env.DESK_SERVERLESS;
  afterEach(() => {
    process.env.DESK_SERVERLESS = prev;
    delete (globalThis as { __deskFeedback?: unknown }).__deskFeedback;
  });

  it("stores agent items, owner feedback, last checked, and per-agent follow-ups", async () => {
    process.env.DESK_SERVERLESS = "1";
    const it0 = item("x1", "2026-12-02T18:00:00.000Z", { bot: "Acme Ops" });
    await addDoneItem(it0);
    expect((await loadFeedback()).items.map((i) => i.id)).toEqual(["x1"]);
    const entry = buildFeedbackEntry({ itemId: "x1", tag: "Overkill", note: "" }, it0, new Date("2026-12-02T19:00:00.000Z"));
    await saveFeedback(entry, buildFollowUp(entry, it0));
    await markChecked(new Date("2026-12-02T19:05:00.000Z"));
    const data = await loadFeedback();
    expect(data.state.entries.x1.tag).toBe("Overkill");
    expect(data.state.lastChecked).toBe("2026-12-02T19:05:00.000Z");
    expect(await followUpsFor("acme ops")).toHaveLength(1);
    expect(await followUpsFor("Someone else")).toHaveLength(0);
    expect(await followUpsFor("Acme Ops", "2026-12-02T19:30:00.000Z")).toHaveLength(0);
    expect(feedbackItemId("a", "b")).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe("needs requirements", () => {
  const requirements = {
    id: "row-1",
    title: "Research lab GO",
    owner: "Owner",
    builder: "Builder",
    source: "chat: research lab",
    sourceUrl: "https://example.com/row",
    known: ["Approved Nov 24"],
    questions: ["Which lab?", "What question?"],
    at: "2026-12-02T19:00:00Z",
  };

  it("validates items and drops javascript: links", () => {
    expect(requirementsItemFromUnknown(requirements)?.questions).toHaveLength(2);
    expect(requirementsItemFromUnknown({ ...requirements, questions: [] })).toBeNull();
    expect(requirementsItemFromUnknown({ ...requirements, owner: "" })).toBeNull();
    expect(requirementsItemFromUnknown({ ...requirements, sourceUrl: "javascript:alert(1)" })?.sourceUrl).toBeNull();
  });

  it("parses answers: drops blanks, rejects unknown questions and empty saves", () => {
    expect(parseRequirementsBody({ row_id: "row-1", answers: { "1": " ncv0 ", "2": "" } }, 2)).toEqual({ ok: true, value: { id: "row-1", answers: { "1": "ncv0" }, analyses: [] } });
    expect(parseRequirementsBody({ row_id: "row-1", answers: { "3": "x" } }, 2).ok).toBe(false);
    expect(parseRequirementsBody({ row_id: "row-1", answers: { "1": " " } }, 2).ok).toBe(false);
    expect(parseRequirementsBody({ answers: { "1": "x" } }, 2).ok).toBe(false);
    expect(parseRequirementsBody({ row_id: "r", answers: { "1": "x".repeat(8001) } }, 2).ok).toBe(false);
  });

  it("merges answers without erasing, writes a numbered note, and routes to owner then builder", () => {
    const item = requirementsItemFromUnknown(requirements)!;
    const merged = mergeAnswers({ id: "row-1", answers: { "1": "old" }, analyses: [], savedAt: null }, "row-1", { "2": "new" }, new Date("2026-12-02T20:00:00Z"));
    expect(merged.answers).toEqual({ "1": "old", "2": "new" });
    expect(requirementsNote(item, merged.answers)).toBe("Q1 Which lab? A: old | Q2 What question? A: new");
    expect(requirementsRecipients(item)).toEqual(["Owner", "Builder"]);
    expect(requirementsRecipients({ ...item, builder: null })).toEqual(["Owner"]);
  });

  it("stores items and answers in memory and routes the follow-ups per agent", async () => {
    process.env.DESK_SERVERLESS = "1";
    const prev = process.env.DESK_SERVERLESS;
    try {
      const it0 = requirementsItemFromUnknown(requirements)!;
      await addRequirementsItem(it0);
      await addRequirementsItem({ ...it0, title: "Research lab GO (renamed)" });
      expect((await listRequirements()).map((r) => r.item.title)).toEqual(["Research lab GO (renamed)"]);
      const saved = mergeAnswers(null, it0.id, { "1": "ncv0" }, new Date("2026-12-02T20:00:00Z"));
      const note = requirementsNote(it0, saved.answers);
      const follow = requirementsRecipients(it0).map((bot) => ({
        id: `f-${bot}`, itemId: `requirements-${it0.id}`, tag: null, note, at: "2026-12-02T20:00:00.000Z", bot,
        title: "Needs requirements: Research lab GO", kind: "requirements" as const, link: null, source: null,
      }));
      await saveRequirementsAnswers(saved, follow);
      expect((await listRequirements())[0].saved?.answers).toEqual({ "1": "ncv0" });
      expect((await followUpsFor("builder")).map((f) => f.kind)).toEqual(["requirements"]);
      expect((await followUpsFor("owner")).map((f) => f.bot)).toEqual(["Owner"]);
    } finally {
      process.env.DESK_SERVERLESS = prev;
      delete (globalThis as { __deskFeedback?: unknown }).__deskFeedback;
    }
  });
});

describe("feedback detail", () => {
  it("keeps recorded detail, drops non-links, and leaves gaps empty", () => {
    const it0 = doneItemFromUnknown({
      id: "a", title: "T", at: "2026-12-02T18:00:00Z",
      detail: { summary: " why ", links: [{ kind: "deploy", label: "dpl_1", url: "javascript:x" }, { label: "" }], revert: "", shots: [{ label: "Before", image: "https://x/y.png" }], handoff: "/p.md" },
    })!;
    expect(it0.detail).toEqual({ summary: "why", links: [{ kind: "deploy", label: "dpl_1", url: null }], revert: null, shots: [{ label: "Before", image: "https://x/y.png" }], handoff: "/p.md" });
    expect(doneItemFromUnknown({ id: "a", title: "T", at: "2026-12-02T18:00:00Z" })!.detail).toBeNull();
  });
});
