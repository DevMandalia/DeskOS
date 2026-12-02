import type { DoneItem, RequirementsItem, ResearchEntry } from "../../../contract";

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
      detail: {
        summary: "Shorter plan names and one comparison table, per Brian's notes last week. Live on the main domain; the old three-column layout is gone.",
        links: [
          { kind: "live", label: "example.com/pricing", url: "https://example.com/pricing" },
          { kind: "pr", label: "PR #131", url: "https://github.com/acme/site/pull/131" },
          { kind: "deploy", label: "dpl_demo4f2a91c7", url: null },
          { kind: "commit", label: "9c1e7a2", url: null },
        ],
        revert: "Promote the previous production deploy (dpl_demo31b0e8d5), or revert commit 9c1e7a2.",
        shots: [],
        handoff: "/handoffs/acme-ops-pricing.md",
      },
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
      detail: {
        summary: "Refunded orders were double-counted in the monthly CSV. The export now nets refunds against the original order.",
        links: [{ kind: "pr", label: "PR #128", url: "https://github.com/acme/billing/pull/128" }],
        revert: null,
        shots: [],
        handoff: null,
      },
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

/** Demo "needs requirements" item (sample data only). */
export function demoRequirementsItems(now: Date): RequirementsItem[] {
  return [
    {
      id: "demo-req-1",
      title: "Launch the referral program",
      owner: "Acme Chief of Staff",
      builder: "Acme Ops",
      source: "Task: Referral program (no spec)",
      sourceUrl: "https://example.com/tasks/referral-program",
      known: [
        "You approved the idea last month.",
        "No reward, audience, or start date is written down.",
        "Nothing has been built yet.",
      ],
      questions: [
        "Who should be able to refer, existing customers only or anyone?",
        "What is the reward, and is there a monthly cap?",
        "When should it start, and what counts as success after 30 days?",
      ],
      at: new Date(now.getTime() - 3 * 3_600_000).toISOString(),
      askAnalyses: false,
    },
    {
      id: "42af8d02d51b81ec9518e43b5f535b05",
      title: "Devaang's trading methodology (futures program)",
      owner: "Trader",
      builder: "Coder",
      source: "Analyst interview handoff, 2026-12-02",
      sourceUrl: "https://app.notion.com/p/42af8d02d51b81ec9518e43b5f535b05",
      known: [
        "A component of the DSKY futures strategy: a one-pager of Devaang's methodology.",
        "The 14 questions keep the wording and order from the Analyst interview handoff.",
        "Past analyses: 3–5 wins and losses as links (file uploads are on the private desk only).",
        "Trader owns the spec; Coder builds. The Trader risk doc stays on the Research index.",
      ],
      questions: [
        "Which markets do you actually analyse (gold, oil, BTC, index, single stocks like NVDA)? Any you avoid?",
        "What's your typical holding period: hours, days, weeks, months?",
        "What fundamental inputs move your view (e.g. Fed/rates, earnings, supply data like EIA/OPEC, ETF flows, positioning/COT, news)? Which 2–3 matter most?",
        "How do you turn that into a direction call: bullish/bearish/neutral, or a conviction score? How often does the view change?",
        "When fundamentals and the chart disagree, which wins?",
        "Which indicators and settings do you use (e.g. moving averages and lengths, RSI, volume profile, trendlines, support/resistance, patterns)? Which timeframes?",
        "What exactly is an entry trigger for you? Describe one recent trade step by step.",
        "Where does the stop go, and how do you exit a winner (target, trailing, time, fundamental change)?",
        "Do you size differently by conviction? How much would you risk per idea?",
        "Can you share 3–5 past analyses (wins AND losses) with dates, ideally TradingView links or screenshots made at the time?",
        "Do you keep any log of calls? Roughly what hit rate and win/loss size do you think you have?",
        "Which parts feel like rules you'd always follow, and which are pure judgement?",
        "Would you log calls forward in a simple form (date/time, market, direction, horizon, conviction 1–5, invalidation level) before acting, so we can test them without hindsight?",
        "Should your view act as a veto/filter on systematic signals, a sizing tilt, or a standalone signal?",
      ],
      askAnalyses: true,
      at: now.toISOString(),
    },
  ];
}

/** Demo research docs (sample data only). */
export function demoResearch(now: Date): ResearchEntry[] {
  const day = (ago: number) => new Date(now.getTime() - ago * 86_400_000).toISOString().slice(0, 10);
  return [
    { id: "demo-rs-1", date: day(2), title: "Master plan: retention research", owner: "Acme Chief of Staff", url: "https://example.com/notion/retention-plan", takeaway: "Three phases: churn audit, interviews, one experiment per month.", topic: null, master: true },
    { id: "demo-rs-2", date: day(1), title: "Why trials convert on day 3", owner: "Acme Ops", url: "https://example.com/notion/trial-conversion", takeaway: "Users who invite a teammate by day 3 convert twice as often.", topic: "growth", master: false },
    { id: "demo-rs-3", date: day(6), title: "Invoice tools compared", owner: "Acme Chief of Staff", url: "https://example.com/notion/invoice-tools", takeaway: "Two of five handle refunds correctly; neither is cheaper than building.", topic: "pricing", master: false },
  ];
}
