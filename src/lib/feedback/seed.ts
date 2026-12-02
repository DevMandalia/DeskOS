import type { DoneItem } from "../../../contract";

/** Demo "done since you last checked" items (sample data only). */
export function demoDoneItems(now: Date): DoneItem[] {
  const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();
  return [
    {
      id: "demo-fb-1",
      kind: "deploy",
      title: "Pricing page refresh is live",
      why: "Shorter plan names and one comparison table, per Brian's notes last week.",
      bot: "Acme Ops",
      at: ago(2),
      link: "https://example.com/pricing",
      linkLabel: "Open pricing page",
      image: null,
      source: null,
    },
    {
      id: "demo-fb-2",
      kind: "pr",
      title: "Merged: invoice export handles refunds",
      why: "Refunded orders were double-counted in the monthly CSV.",
      bot: "Acme Ops",
      at: ago(5),
      link: null,
      linkLabel: null,
      image: null,
      source: "PR #128",
    },
    {
      id: "demo-fb-3",
      kind: "decision",
      title: "Closed: renew the domain for two years",
      why: "Approved; same price as one year with the current promo.",
      bot: "Acme Chief of Staff",
      at: ago(20),
      link: null,
      linkLabel: null,
      image: null,
      source: null,
    },
    {
      id: "demo-fb-4",
      kind: "content",
      title: "Weekly newsletter drafted",
      why: "Three customer stories; held as a draft, nothing sent.",
      bot: "Acme Chief of Staff",
      at: ago(30),
      link: null,
      linkLabel: null,
      image: null,
      source: null,
    },
    {
      id: "demo-fb-5",
      kind: "design",
      title: "New onboarding illustrations",
      why: "Two directions mocked; the lighter one is in the app behind a flag.",
      bot: "Acme Ops",
      at: ago(24 * 9),
      link: null,
      linkLabel: null,
      image: null,
      source: null,
    },
  ];
}
