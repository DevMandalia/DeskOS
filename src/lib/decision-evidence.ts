import { textOf } from "@/lib/rich";
import type { BriefRow, DeskBlock, RichSpan } from "@/lib/types";

/**
 * Decision page body convention (Notion page of a Brief Item). Headings (any level) start sections:
 *   "Summary" / "What this is…"   → 2–3 sentence summary. A line "Last updated …" and a line
 *                                    "Needs confirm: <question>" inside it are lifted out.
 *   "Option A — label" (any "Option …") → one option card: images, text, links (bookmarks or linked text).
 *   "Links & sources" / "Links" / "Sources" → links for the Links & sources block.
 * Everything else stays in Details. See README "Decision page convention".
 */
export type EvidenceLink = { label: string; url: string };
export type EvidenceOption = {
  id: string;
  label: string;
  images: { url: string; caption?: string }[];
  text: DeskBlock[];
  links: EvidenceLink[];
};
export type DecisionEvidence = {
  summary: DeskBlock[];
  lastUpdated: string | null;
  needsConfirm: string | null;
  options: EvidenceOption[];
  links: EvidenceLink[];
  rest: DeskBlock[];
};

const HEADINGS = new Set(["heading_1", "heading_2", "heading_3"]);

function blockText(block: DeskBlock): string {
  return "rich" in block ? textOf(block.rich as RichSpan[]) : "";
}

function linksIn(block: DeskBlock): EvidenceLink[] {
  if (block.type === "bookmark" || block.type === "link_preview" || block.type === "embed") {
    return block.url ? [{ label: block.title || block.url, url: block.url }] : [];
  }
  if (!("rich" in block)) return [];
  const out: EvidenceLink[] = [];
  for (const span of block.rich as RichSpan[]) {
    if (span.href) out.push({ label: span.text.trim() || span.href, url: span.href });
  }
  const kids = "children" in block && block.children ? block.children : [];
  for (const kid of kids) out.push(...linksIn(kid));
  return out;
}

type Section = { kind: "summary" | "option" | "links" | "rest"; label: string; blocks: DeskBlock[] };

function kindOf(title: string): Section["kind"] {
  const t = title.trim().toLowerCase();
  if (/^(desk summary|summary|what this is)/.test(t)) return "summary";
  if (/^option\b/.test(t)) return "option";
  if (/^(links?\s*(&|and)\s*sources?|links|sources)\b/.test(t)) return "links";
  return "rest";
}

export function parseDecisionBody(blocks: DeskBlock[]): DecisionEvidence {
  const sections: Section[] = [];
  let current: Section = { kind: "rest", label: "", blocks: [] };
  sections.push(current);
  for (const block of blocks) {
    if (HEADINGS.has(block.type)) {
      const title = blockText(block);
      const kind = kindOf(title);
      current = { kind, label: title, blocks: kind === "rest" ? [block] : [] };
      sections.push(current);
      continue;
    }
    current.blocks.push(block);
  }

  const out: DecisionEvidence = { summary: [], lastUpdated: null, needsConfirm: null, options: [], links: [], rest: [] };
  for (const section of sections) {
    if (section.kind === "rest") {
      out.rest.push(...section.blocks);
    } else if (section.kind === "summary") {
      for (const block of section.blocks) {
        const text = blockText(block).trim();
        const lu = text.match(/^last updated[:\s]+(.+)$/i);
        const nc = text.match(/^needs confirm[:\s]+(.+)$/i);
        if (lu) out.lastUpdated = lu[1].trim();
        else if (nc) out.needsConfirm = nc[1].trim();
        else out.summary.push(block);
      }
    } else if (section.kind === "option") {
      const option: EvidenceOption = {
        id: `option-${out.options.length}`,
        label: section.label.replace(/^option\s*/i, "").trim() || `Option ${out.options.length + 1}`,
        images: [],
        text: [],
        links: [],
      };
      for (const block of section.blocks) {
        if (block.type === "image") option.images.push({ url: block.url, caption: block.caption });
        else if (block.type === "bookmark" || block.type === "link_preview" || block.type === "embed") {
          option.links.push(...linksIn(block));
        } else {
          const links = linksIn(block);
          const plain = blockText(block).trim();
          const onlyLinks = links.length > 0 && links.map((l) => l.label).join(" ").length >= plain.replace(/[·|,\s]/g, "").length - 2;
          if (links.length && onlyLinks) option.links.push(...links);
          else {
            option.text.push(block);
            option.links.push(...links);
          }
        }
      }
      out.options.push(option);
    } else {
      for (const block of section.blocks) out.links.push(...linksIn(block));
    }
  }
  return out;
}

const URL_RE = /https?:\/\/[^\s)<>"]+/g;

/** Links & sources for any decision: body links, Source URLs, Source paths, parent, Notion. */
export function sourceLinks(row: BriefRow, evidence: DecisionEvidence): {
  links: EvidenceLink[];
  paths: string[];
} {
  const links: EvidenceLink[] = [...evidence.links];
  const paths: string[] = [];
  const source = row.source ?? "";
  for (const url of source.match(URL_RE) ?? []) {
    if (!links.some((l) => l.url === url)) links.push({ label: url.replace(/^https?:\/\//, ""), url });
  }
  const rest = source
    .replace(URL_RE, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .split(/\s\+\s|;|\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  paths.push(...rest);
  if (row.parentId) {
    const notion = row.parentId.match(/[0-9a-f]{32}/i);
    if (notion && /notion\.(so|com)/i.test(row.url ?? "")) {
      links.push({ label: "Parent decision in Notion", url: `https://app.notion.com/p/${notion[0]}` });
    } else if (row.parentId.startsWith("http")) {
      links.push({ label: "Parent decision", url: row.parentId });
    } else if (row.parentId.includes("-") || row.parentId.length >= 8) {
      links.push({ label: "Parent decision", url: `/d/${row.parentId}` });
    }
  }
  if (row.url && /^https?:\/\//i.test(row.url) && !links.some((l) => l.url === row.url)) {
    const label = /notion\.(so|com)/i.test(row.url) ? "Open in Notion" : "Open source";
    links.push({ label, url: row.url });
  }
  return { links, paths };
}
