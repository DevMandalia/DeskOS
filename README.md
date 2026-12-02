# DeskOS

A self-hosted decision inbox for one operator. Agents raise decisions; you open one page per item, read the **brief**, and press **Approve**, **Decline**, **Park**, or **Discuss**. Tasks live on a source-agnostic Board. Inspired by Brian Armstrong's chief-of-staff agent model.

This is a kit you run yourself. It is not a hosted product.

Walkthrough and stills use fake Acme data only.

![DeskOS walkthrough](docs/demo.gif)

![Home, light](docs/demo-home.png)

![Home, dark](docs/demo-home-dark.png)

## Try the static demo

The demo is **browser-only**. It uses a `localStorage` TaskStore seeded with obviously fake Acme sample data. Sign-in, chat, webhooks, and the agent API are off.

```bash
git clone https://github.com/DevMandalia/DeskOS.git
cd DeskOS
npm install
npm run demo
```

That builds a static export (`DESK_DEMO=1` / `NEXT_PUBLIC_DESK_DEMO=1`) and serves `out/` at [http://127.0.0.1:4173](http://127.0.0.1:4173).

To point a GitHub Pages project site at a sub-path:

```bash
NEXT_PUBLIC_BASE_PATH=/DeskOS npm run build:demo
npx serve out
```

A GitHub Actions workflow (`.github/workflows/pages.yml`) can publish that export. It is **`workflow_dispatch` only** — nothing deploys until you run it.

## 60-second local start (live desk)

Needs Node 22+.

```bash
cp .env.example .env
# set OWNER_EMAIL and AUTH_SECRET; AUTH_DEV_BYPASS=1 skips Google for local use
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). SQLite is the default store (`data/desk.sqlite`) and is seeded with the same fake Acme rows so you can click around immediately.

## Deploy on Vercel (no terminal)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/DevMandalia/DeskOS&env=OWNER_EMAIL,AUTH_SECRET,AUTH_URL,AUTH_GOOGLE_ID,AUTH_GOOGLE_SECRET&envDescription=Owner%20allowlist%20and%20Auth.js%20secrets.%20Do%20not%20set%20AUTH_DEV_BYPASS.&project-name=deskos&repository-name=DeskOS)

On Vercel the kit falls back to the in-memory store unless you set `DATABASE_URL` (Postgres) or point `DECISION_SOURCE` / `TASK_STORE` at Notion. `AUTH_DEV_BYPASS` is ignored in production and on Vercel.

## What you get

- One page per decision, brief first, Approve / Decline / Park / Discuss
- Decline is terminal; Park defers with a revisit date (nothing is auto-deleted)
- Discuss opens a reply thread (owner and agent take turns) until Approve, Decline, or Park
- Board of tasks with configurable column names
- Home, Waiting, In flight, Parked, Done (Done includes Declined)
- Sun/moon theme icon, Prev / Next, keyboard shortcuts (`J`/`K` queue, `N` new to-do, `\` focus)
- Owner-only Auth.js sign-in (`OWNER_EMAIL` allowlist)
- Agent HTTP API with hashed per-agent keys (`ddk_…`)
- Optional per-agent HMAC webhooks (`X-Desk-Signature`) plus polling `get_verdict`
- MCP `.mcpb` stdio client over that REST API

## Connect your decision / task source

The board and the desk talk only to TypeScript interfaces:

- `DecisionSource` — `src/lib/types.ts`
- `TaskStore` — `src/lib/tasks/types.ts`

Pick adapters with env vars. **Nothing in `src/lib`, `src/app`, or `src/components` imports `@notionhq/client`.**

| Variable | Values | Default |
| --- | --- | --- |
| `DECISION_SOURCE` | `sqlite` \| `memory` \| `postgres` \| `notion` | `sqlite` locally, `memory` on Vercel / `DESK_DEMO` |
| `TASK_STORE` | same | same |
| `DESK_LEDGER` | `sqlite` \| `memory` \| `postgres` | same as above (agents + API keys) |
| `BOARD_COLUMNS` | comma-separated labels | one column per status the store reports |
| `DATABASE_URL` | Postgres URL | unset |
| `OWNER_EMAIL` | allowlisted owner | required for live sign-in |
| `AUTH_PROVIDER` | `google` \| `github` | `google` |
| `DESK_TIMEZONE` | IANA zone | `America/Los_Angeles` |
| `DESK_DEMO` / `NEXT_PUBLIC_DESK_DEMO` | `1` | unset |
| `NEXT_PUBLIC_BASE_PATH` | e.g. `/DeskOS` | empty (site root) |
| `QUEUE_SORT` | `stakes` \| `age` | `stakes` (`age` is oldest first) |
| `PARK_REVISIT_DAYS` | days until a new Park asks again (existing Parked rows are not rewritten) | `14` |
| `TIMEOUT_DEFAULTS` | `off` \| `two_way+low` | `off` |
| `BOARD_WIP_LIMIT` | doing-column cap | `3` |
| `BOARD_WIP_ENFORCE` | `confirm` \| `block` \| `off` | `confirm` |
| `SESSION_CAP` | daily counted verdicts | `5` |
| `REVIEW_WAITING_DAYS` | stale waiting decisions | `14` |
| `REVIEW_TASK_DAYS` | stale undated tasks | `30` |
| `CHAT_COMPLETIONS_URL` | OpenAI-compatible completions URL for the right-hand agent chat | unset (chat off) |
| `CHAT_REVISIT_DAYS` | come-back for open chats | `3` |
| `SESSION_CHAT_CAP` | overdue chats in the daily session | `2` |
| `CHAT_STALE_DAYS` | suggest close after this many open days | `14` |

Notion is an **optional example** adapter (`adapters/notion`). See `adapters/notion/README.md`.

## Feedback

`/feedback` lists work finished since you last checked (Night Lab, merged PRs, deploys, design and content, closed decisions). Each item has a one-line what/why, the owning agent, the date, and a link or screenshot. You can leave a note and tag **Good / Change / Revert / Overkill**. **Mark all checked** hides those items until new work lands; **Show earlier** brings them back. No priority chips.

Each item's title opens a detail view at `/feedback/<id>` with the depth of a decision page: what was done and why, before/after screenshots, every link (PRs, commits, deploy ids, live and preview URLs, Notion rows), the owner, the revert path, the source file, and the same tag and note controls. Back returns to the list position. Agents fill it in with the optional `detail` object on `POST /api/v1/feedback` (`summary`, `links[{kind,label,url?}]`, `revert`, `shots[{label,image (https)}]`, `handoff`). Anything not sent shows as "Not recorded"; the desk never fills gaps.

## Research

`/research` lists research docs newest first, one card each (owner, date, topic, one-line takeaway). A card opens its doc in a new tab. Filter by owner and by topic. A card marked `master` is pinned first and highlighted. Agents add docs with `POST /api/v1/research` (`title`, `url`, optional `date`, `takeaway`, `topic`, `master`); the owner is the calling agent. On a disk it lives in `data/feedback.json`; in demo or on Vercel it stays in memory.

## Needs requirements

`/needs-requirements` lists items whose spec or context is missing. Each shows the item, its source (linked), what is known so far, and a numbered list of clarifying questions with a text box per question and **Save answers**. Some items also ask for 3–5 past analyses (link, optional win/loss label and note). File uploads are on the private desk only; this demo and GitHub Pages take links only. Saved answers go to the owning agent (and the builder, if named) as a follow-up of kind `requirements`: it appears in `GET /api/v1/feedback` and `GET /api/v1/needs-requirements`, and fires the agent's optional HMAC webhook as `{ type: "desk_feedback", kind: "requirements", … }`. A blank answer never erases a saved one.

Agents raise an item with `POST /api/v1/needs-requirements` (`id`, `title`, `questions[]`, optional `builder`, `source`, `source_url`, `known[]`). The owner is always the calling agent. On a disk the desk stores this in `data/feedback.json`; in demo or on Vercel it stays in memory, like Feedback.

Agents report finished work with `POST /api/v1/feedback` (`title`, optional `why`, `kind`, `link`, `at`). They poll `GET /api/v1/feedback?since=…` for the owner's tags and notes. On a disk the desk stores this in `data/feedback.json`; in demo or on Vercel it stays in memory (swap in a database the same way as the other adapters if you need it to last). A tagged item also fires the agent's optional HMAC webhook as `{ type: "desk_feedback", … }`.

## Optional chat

The right-hand agent chat is off unless you set `CHAT_COMPLETIONS_URL` to an OpenAI-compatible completions endpoint. The static demo never turns it on.

## Agent API

Create a key in **Settings**. The plaintext `ddk_…` value is shown once and stored hashed. The key is the agent's identity. A lead can register a sub-agent (`POST /api/v1/agents`); every decision and task records `raised_by` (and optional parent). Board cards and Waiting show that tag.

Optional fields on `raise_decision` (all backward compatible — a title-only body still works): `options` (2–7 strings), `recommendation`, `door_type` (`one_way` \| `two_way`), `cost_of_delay` (`high` \| `medium` \| `low`), `deadline` (`YYYY-MM-DD`), `default_if_no_answer` (`{ "choice": "Approve"|"Decline"|"Park", "note"? }`), `needs_split` (boolean), `parent_id`, `batch_key` (1–64 chars, `[a-zA-Z0-9_.:-]+`). Invalid *present* values return **400** with `field`. Bundles and review tasks are **accepted** and flagged `needsSplit` (never 4xx). `GET /api/v1/decisions` keeps store order unless `?sort=stakes` or `?sort=age`. Owner session (or an agent token, scoped) can `GET /api/v1/stats`. Learned auto-approve is not built.

```bash
# raise_decision (old agents: title is enough)
curl -sS -X POST "$DESK/api/v1/decisions" \
  -H "Authorization: Bearer $DESK_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Renew the staging cert?","decision_needed":"Buy another year?"}'

# raise_decision with the optional brief
curl -sS -X POST "$DESK/api/v1/decisions" \
  -H "Authorization: Bearer $DESK_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Renew the staging cert?","decision_needed":"Buy another year?","options":["Renew","Let it lapse"],"recommendation":"Renew","door_type":"two_way","cost_of_delay":"low","deadline":"2026-12-01"}'

# add_task
curl -sS -X POST "$DESK/api/v1/tasks" \
  -H "Authorization: Bearer $DESK_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Draft the renewal invoice"}'

# list_items
curl -sS "$DESK/api/v1/items" -H "Authorization: Bearer $DESK_TOKEN"

# report_done (shows on the owner's Feedback page)
curl -sS -X POST "$DESK/api/v1/feedback" \
  -H "Authorization: Bearer $DESK_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Pricing page refresh is live","why":"Shorter plan names.","kind":"deploy"}'

# feedback_followups
curl -sS "$DESK/api/v1/feedback?since=2026-12-01T00:00:00Z" -H "Authorization: Bearer $DESK_TOKEN"

# get_verdict (poll)
curl -sS "$DESK/api/v1/decisions/$ID/verdict" -H "Authorization: Bearer $DESK_TOKEN"

# reply_discussion
curl -sS -X POST "$DESK/api/v1/decisions/$ID/replies" \
  -H "Authorization: Bearer $DESK_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"Cost is $14. Recommend yes."}'
```

There is **no shared desk webhook**. Optional per-agent HMAC webhooks fire on Approve / Decline / Park and on Feedback tags (`type: "desk_feedback"`) (`X-Desk-Signature: sha256=…`). The payload may include `revisit_at`. Optional owner email / Slack alerts are separate.

MCP: `dist/deskos.mcpb` (stdio). User config is desk URL + agent token. Tools: `raise_decision`, `add_task`, `list_items`, `get_verdict`, `reply_discussion`, `add_chat`, `list_chats`, `update_chat`. Pack with `npm run mcp:pack`. Verify locally with `npm run mcp:test`. Pointers only — no scrape, no transcripts.

## Roadmap

Not in this release:

- **Background refresh** of the Board / desk from the store while a page is open
- **Edit-conflict warnings** when a card changed under you
- **Custom live activity bar** for DeskOS, built from scratch for desk flows (agent-raised decisions, verdicts, agent working, Approve/Decline preview), inspired by islandcn's motion concepts.

## License

MIT. See [LICENSE](LICENSE).

## Decision page convention

A decision page should be decidable without leaving it. The desk reads these sections from the item body (headings of any level; everything else renders under Details):

| Heading | What goes under it | Rendered as |
| --- | --- | --- |
| `What this is and why it matters now` (or `Summary`) | 2–3 sentences. Optional lines `Last updated YYYY-MM-DD` and `Needs confirm: <open question>` | Summary card at the top; Needs confirm as a flagged line |
| `Option <label>` (one per option, e.g. `Option Renew for a year at $14`) | An image block (upload or a stable image URL), an optional sentence, and links | Option cards side by side (stacked on phones) |
| `Links & sources` | Bulleted links or bookmarks | Links & sources block |

Every page also gets a Links & sources block built from the `Source` field (URLs become links; file paths show as text), a parent decision when one is set, and an "Open in Notion" / "Open source" link when the item URL is `http(s)`. The Acme demo bodies in `src/lib/seed.ts` follow this convention; the domain-renewal example includes option images under `public/demo-options/`.
