import { hashSecret } from "@/lib/keys";
import { STATUS } from "@/lib/decide";
import { withBasePath } from "@/lib/base-path";
import { spansFromPlain } from "@/lib/rich";
import type { Agent, Decision, DeskBlock, DiscussionMessage } from "@/lib/types";
import type { Task } from "@/lib/tasks/types";

/** Demo API keys. Obvious fakes; never used outside DESK_DEMO / memory seed. */
export const DEMO_KEYS = {
  chief: "ddk_demo_chief_acme_not_a_secret",
  ops: "ddk_demo_ops_acme_not_a_secret",
} as const;

export const DEMO_AGENT_IDS = {
  chief: "agent-acme-chief",
  ops: "agent-acme-ops",
} as const;

export const DEMO_DECISION_IDS = {
  renew: "a1111111-1111-4111-8111-111111111111",
  hire: "a2222222-2222-4222-8222-222222222222",
  email: "a3333333-3333-4333-8333-333333333333",
  prices: "a4444444-4444-4444-8444-444444444444",
  sunset: "a5555555-5555-4555-8555-555555555555",
  billboard: "a6666666-6666-4666-8666-666666666666",
  calendar: "a7777777-7777-4777-8777-777777777777",
  payroll: "a8888888-8888-4888-8888-888888888888",
} as const;

const now = "2026-11-10T17:00:00.000Z";

export function demoAgents(): Agent[] {
  return [
    {
      id: DEMO_AGENT_IDS.chief,
      name: "Acme Chief of Staff",
      role: "lead",
      parentId: null,
      keyPrefix: DEMO_KEYS.chief.slice(0, 12),
      keyHash: hashSecret(DEMO_KEYS.chief),
      webhookUrl: null,
      webhookSecret: null,
      createdAt: now,
      revokedAt: null,
    },
    {
      id: DEMO_AGENT_IDS.ops,
      name: "Acme Ops",
      role: "sub",
      parentId: DEMO_AGENT_IDS.chief,
      keyPrefix: DEMO_KEYS.ops.slice(0, 12),
      keyHash: hashSecret(DEMO_KEYS.ops),
      webhookUrl: null,
      webhookSecret: null,
      createdAt: now,
      revokedAt: null,
    },
  ];
}

function ref(
  id: string,
  name: string,
  parentId: string | null,
  parentName: string | null,
) {
  return { id, name, parentId, parentName };
}

const chief = ref(DEMO_AGENT_IDS.chief, "Acme Chief of Staff", null, null);
const ops = ref(DEMO_AGENT_IDS.ops, "Acme Ops", DEMO_AGENT_IDS.chief, "Acme Chief of Staff");

export function demoDecisions(): Decision[] {
  const rows: Decision[] = [
    {
      id: DEMO_DECISION_IDS.renew,
      url: `/d/${DEMO_DECISION_IDS.renew}`,
      item: "Example: renew domain?",
      project: "Ops",
      status: STATUS.waiting,
      owner: ops.name,
      ownerColor: "blue",
      decisionNeeded: "Renew acme.example for another year at $14, or let it lapse?",
      nextStep: "Ops will pay the registrar if you approve.",
      source: "Acme Ops",
      reply: null,
      lastUpdated: "2026-11-08T16:00:00.000Z",
      raisedBy: ops,
      lastChoice: null,
      options: ["Renew for a year at $14", "Let it lapse"],
      recommendation: "Renew — the domain is cheap and still used for staging.",
      doorType: "two_way",
      costOfDelay: "low",
      defaultIfNoAnswer: { choice: "Approve", note: "Renew for a year at $14" },
      deadline: "2026-12-01",
      needsSplit: false,
      agentTimeoutTagged: true,
    },
    {
      id: DEMO_DECISION_IDS.hire,
      url: `/d/${DEMO_DECISION_IDS.hire}`,
      item: "Example: hire contractor for landing page?",
      project: "Marketing",
      status: STATUS.waiting,
      owner: chief.name,
      ownerColor: "purple",
      decisionNeeded: "Engage a contractor for two weeks to ship the Acme marketing page?",
      nextStep: "Chief of Staff will send the brief if you approve.",
      source: "Acme Chief of Staff",
      reply: null,
      lastUpdated: "2026-11-09T18:00:00.000Z",
      raisedBy: chief,
      lastChoice: null,
      options: ["Engage Jane Example for two weeks", "Keep the page in-house"],
      recommendation: "Engage the contractor — budget is already in Marketing.",
      doorType: "two_way",
      costOfDelay: "high",
      defaultIfNoAnswer: { choice: "Approve", note: "Engage Jane Example for two weeks" },
      deadline: "2026-11-16",
      needsSplit: false,
    },
    {
      id: DEMO_DECISION_IDS.email,
      url: `/d/${DEMO_DECISION_IDS.email}`,
      item: "Example: switch email provider?",
      project: "Ops",
      status: STATUS.inFlight,
      owner: ops.name,
      ownerColor: "blue",
      decisionNeeded: "Move transactional mail from the old vendor to the new one this month?",
      nextStep: "Ops is running the DNS cutover.",
      source: "Acme Ops",
      reply: "Approve — go ahead this month (via DeskOS, 2026-11-07T09:00:00-08:00)",
      lastUpdated: "2026-11-07T17:00:00.000Z",
      raisedBy: ops,
      lastChoice: "Approve",
      options: ["Cut over this month", "Stay on the old vendor until Q1"],
      recommendation: "Cut over this month while DNS is staged.",
      doorType: "two_way",
      costOfDelay: "medium",
      deadline: "2026-11-21",
      needsSplit: false,
    },
    {
      id: DEMO_DECISION_IDS.prices,
      url: `/d/${DEMO_DECISION_IDS.prices}`,
      item: "Example: raise prices 8%?",
      project: "Finance",
      status: STATUS.parked,
      owner: chief.name,
      ownerColor: "purple",
      decisionNeeded: "Raise list prices 8% on 1 January?",
      nextStep: null,
      source: "Acme Chief of Staff",
      reply: "Park — hold until Q2 (via DeskOS, 2026-11-05T11:00:00-08:00)",
      lastUpdated: "2026-11-05T19:00:00.000Z",
      raisedBy: chief,
      lastChoice: "Park",
      options: ["Raise 8% on 1 January", "Hold until Q2"],
      recommendation: "Hold until Q2 — the annual cohort is sensitive.",
      doorType: "one_way",
      costOfDelay: "medium",
      deadline: "2026-12-15",
      revisitAt: null,
      revisitState: null,
      needsSplit: false,
    },
    {
      id: DEMO_DECISION_IDS.sunset,
      url: `/d/${DEMO_DECISION_IDS.sunset}`,
      item: "Example: sunset the old dashboard?",
      project: "Product",
      status: STATUS.done,
      owner: chief.name,
      ownerColor: "green",
      decisionNeeded: "Turn off the legacy dashboard on 1 December?",
      nextStep: null,
      source: "Acme Chief of Staff",
      reply: "Approve — send the notice first (via DeskOS, 2026-10-20T10:00:00-07:00)",
      lastUpdated: "2026-10-28T17:00:00.000Z",
      raisedBy: chief,
      lastChoice: "Approve",
      options: ["Turn off on 1 December", "Keep it through Q1"],
      recommendation: "Turn it off — traffic is 4% and redirects are ready.",
      doorType: "one_way",
      costOfDelay: "low",
      deadline: "2026-12-01",
      needsSplit: false,
    },
    {
      id: DEMO_DECISION_IDS.billboard,
      url: `/d/${DEMO_DECISION_IDS.billboard}`,
      item: "Example: buy the highway billboard?",
      project: "Marketing",
      status: STATUS.declined,
      owner: chief.name,
      ownerColor: "purple",
      decisionNeeded: "Buy a six-month highway billboard for the winter campaign?",
      nextStep: null,
      source: "Acme Chief of Staff",
      reply: "Decline — not this quarter (via DeskOS, 2026-11-04T10:00:00-08:00)",
      lastUpdated: "2026-11-04T18:00:00.000Z",
      raisedBy: chief,
      lastChoice: "Decline",
      options: ["Buy the six-month flight", "Skip the billboard"],
      recommendation: "Skip — cost of delay is low and the spend is hard to reverse.",
      doorType: "one_way",
      costOfDelay: "low",
      deadline: "2026-11-10",
      needsSplit: false,
    },
    {
      id: DEMO_DECISION_IDS.calendar,
      url: `/d/${DEMO_DECISION_IDS.calendar}`,
      item: "Example: content calendar open decisions",
      project: "Marketing",
      status: STATUS.waiting,
      owner: chief.name,
      ownerColor: "purple",
      decisionNeeded: "Pick 5–7 topic pillars? How many posts per week? Start at Phase 0 or Phase 4?",
      nextStep: "Split into one raise per question.",
      source: "Acme Chief of Staff",
      reply: null,
      lastUpdated: "2026-11-11T16:00:00.000Z",
      raisedBy: chief,
      lastChoice: null,
      needsSplit: true,
      splitReason: "multiple_questions",
      costOfDelay: "medium",
    },
    {
      id: DEMO_DECISION_IDS.payroll,
      url: `/d/${DEMO_DECISION_IDS.payroll}`,
      item: "Example: pick a payroll vendor?",
      project: "Ops",
      status: STATUS.waiting,
      owner: ops.name,
      ownerColor: "blue",
      decisionNeeded: "Move payroll to the new vendor in January?",
      nextStep: "Ops will start the cutover if you reopen.",
      source: "Acme Ops",
      reply: "Park — hold (revisit 2026-10-01) (via DeskOS, 2026-09-01T11:00:00-07:00)",
      lastUpdated: "2026-09-01T18:00:00.000Z",
      raisedBy: ops,
      lastChoice: "Park",
      options: ["Move in January", "Stay on the current vendor"],
      recommendation: "Move in January — the current contract ends then.",
      doorType: "two_way",
      costOfDelay: "medium",
      deadline: "2026-10-15",
      revisitAt: "2026-10-01",
      revisitState: "expired",
      needsSplit: false,
    },
  ];
  return rows.map((row) => ({ ...row, createdAt: row.createdAt ?? row.lastUpdated }));
}

export function demoTasks(): Task[] {
  return [
    {
      id: "task-acme-001",
      url: "/board",
      title: "Pay the acme.example renewal invoice",
      status: "Blocked",
      area: "Ops",
      areaColor: "blue",
      due: "2026-11-18",
      priority: "P1",
      owner: ops.name,
      rank: 1,
      lastEdited: "2026-11-10T16:00:00.000Z",
      raisedBy: ops,
    },
    {
      id: "task-acme-002",
      url: "/board",
      title: "Draft contractor brief for the landing page",
      status: "In progress",
      area: "Marketing",
      areaColor: "purple",
      due: "2026-11-16",
      priority: "P0",
      owner: chief.name,
      rank: 2,
      lastEdited: "2026-11-11T15:00:00.000Z",
      raisedBy: chief,
    },
    {
      id: "task-acme-003",
      url: "/board",
      title: "Write the Q4 recap outline",
      status: "To do",
      area: "Product",
      areaColor: "green",
      due: "2026-11-20",
      priority: "P2",
      owner: chief.name,
      rank: 3,
      lastEdited: "2026-11-09T14:00:00.000Z",
      raisedBy: chief,
    },
    {
      id: "task-acme-004",
      url: "/board",
      title: "Rotate staging credentials",
      status: "Backlog",
      area: "Ops",
      areaColor: "blue",
      due: null,
      priority: "P2",
      owner: ops.name,
      rank: null,
      lastEdited: "2026-11-04T14:00:00.000Z",
      raisedBy: ops,
    },
    {
      id: "task-acme-005",
      url: "/board",
      title: "Ship the November changelog",
      status: "Done",
      area: "Product",
      areaColor: "green",
      due: null,
      priority: "P1",
      owner: chief.name,
      rank: null,
      lastEdited: "2026-11-01T18:00:00.000Z",
      raisedBy: chief,
    },
  ];
}

export function demoDiscussion(): DiscussionMessage[] {
  return [];
}

export const DEMO_TASK_STATUSES = ["Backlog", "To do", "In progress", "Blocked", "Done"];
export const DEMO_TASK_AREAS = [
  { name: "Ops", color: "blue" },
  { name: "Marketing", color: "purple" },
  { name: "Product", color: "green" },
  { name: "Finance", color: "orange" },
];

export function demoBodies(): Record<string, string> {
  return {
    [DEMO_DECISION_IDS.renew]:
      "The domain acme.example is due in three weeks. Auto-renew is off. Registrar quote is $14 for one year.",
    [DEMO_DECISION_IDS.hire]:
      "A contractor (Jane Example) quoted two weeks to ship a static landing page. Budget is already in Marketing.",
    [DEMO_DECISION_IDS.email]:
      "The new vendor's sandbox is green. DNS records are staged. Cutover is a Friday afternoon.",
    [DEMO_DECISION_IDS.prices]:
      "Finance modelled +8% on list. Support worries about the annual cohort.",
    [DEMO_DECISION_IDS.sunset]:
      "Legacy dashboard traffic is 4%. Notice went out. Redirects are ready.",
    [DEMO_DECISION_IDS.billboard]:
      "Quoted $48k for six months. No guaranteed impressions. The winter campaign already has search and email.",
    [DEMO_DECISION_IDS.calendar]:
      "The draft calendar mixes six open questions on one card. Split before a verdict.",
    [DEMO_DECISION_IDS.payroll]:
      "Parked in September with a 1 October revisit. The date passed; the desk is asking again.",
  };
}

function P(id: string, text: string): DeskBlock {
  return { id, type: "paragraph", rich: spansFromPlain(text) };
}
function H(id: string, text: string): DeskBlock {
  return { id, type: "heading_2", rich: spansFromPlain(text) };
}
function Img(id: string, url: string, caption: string): DeskBlock {
  return { id, type: "image", url, caption };
}

/** Page bodies in the decision-page convention (Summary, Option…, Links & sources). */
export function demoBodyBlocks(): Record<string, DeskBlock[]> {
  const texts = demoBodies();
  const rows = Object.fromEntries(demoDecisions().map((r) => [r.id, r]));
  const out: Record<string, DeskBlock[]> = {};
  for (const [id, text] of Object.entries(texts)) {
    const row = rows[id];
    const k = id.slice(0, 8);
    const blocks: DeskBlock[] = [
      H(`${k}-hs`, "What this is and why it matters now"),
      P(`${k}-s`, text),
      P(`${k}-lu`, "Last updated 2026-11-08"),
    ];
    const options = row?.options ?? [];
    const images: Record<string, { url: string; caption: string } | undefined> = {};
    if (id === DEMO_DECISION_IDS.renew) {
      images[options[0] ?? ""] = {
        url: withBasePath("/demo-options/renew.svg"),
        caption: "Renew acme.example for one year",
      };
      images[options[1] ?? ""] = {
        url: withBasePath("/demo-options/lapse.svg"),
        caption: "Let the registration lapse",
      };
    }
    for (const [n, label] of options.entries()) {
      blocks.push(H(`${k}-o${n}`, `Option ${label}`));
      const img = images[label];
      if (img) blocks.push(Img(`${k}-o${n}i`, img.url, img.caption));
    }
    out[id] = blocks;
  }
  return out;
}

