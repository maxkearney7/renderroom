# BUILD_PLAN.md — Bespoke AI Wallpaper Studio

Milestones are ordered by risk and dependency. Each has an **acceptance check** written so you can
verify it in a browser without reading code. Don't move to the next milestone until the check passes.

Rough timeline: 8–12 weeks part-time. Milestones 0–2 are the foundation; 3–5 are the product;
6–8 make it a business.

---

## How to work with Claude Code (read this first)

**Start every session the same way.** Open the repo in Claude Code and say what milestone you're on
and what you want to accomplish this session. It reads `CLAUDE.md` automatically, so you don't need
to re-explain the project.

**Work in small increments.** "Build the design studio" is too big. "Add the prompt box and a
Generate button that calls the FLUX adapter and shows the result" is right. One feature per
conversation turn, verify in the browser, commit, next.

**Verify everything yourself.** After each change, run `pnpm dev`, open `http://localhost:3000`,
and click through what was built. If it doesn't work, describe exactly what you saw ("I clicked
Generate and nothing happened, the button went grey") and paste any red error text. Claude Code
can read browser errors if you copy them from the console (right-click → Inspect → Console tab).

**Ask "why" freely.** "Explain what a migration is before you run it" is a good prompt. You'll
learn faster and catch mistakes.

**Commit often.** After anything works, say "commit this". A commit is a save point you can go
back to. If something breaks badly, "revert to the last commit" undoes it.

**When it gets stuck.** If Claude Code loops on the same error three times, stop it. Say: "Step
back. Explain what you think is wrong in plain English and list two different approaches." Then pick one.

**Cost awareness.** Generation API calls cost real money. During development use the cheapest
model (FLUX.2 Klein) and small image sizes. Switch to Pro for quality checks only.

### Glossary you'll meet

| Term | Plain meaning |
|---|---|
| Repo | The project folder, tracked by git so every change is saved |
| Env var / `.env.local` | Secret keys stored in a file the app reads on startup; never shared |
| Migration | A script that changes the database's shape (adds a table or column) |
| API key | A password that lets our app talk to a service like fal or Stripe |
| Webhook | A service (e.g. Stripe) calling *our* app to say "payment succeeded" |
| Job / background job | Slow work that runs separately so the page doesn't freeze |
| Adapter | A wrapper that makes different services (FLUX, Ideogram) look the same to our code |
| Inpainting | Regenerating only a masked region of an image |
| Homography | The maths that warps a flat rectangle so it looks like it's on an angled wall |
| Bleed | Extra print margin trimmed off during installation |
| ICC profile | A file describing exactly how a printer reproduces colours |

---

## Milestone 0 — Accounts and local setup (½ day)

You do these yourself, before opening Claude Code. Keep a private doc of every login.

**Install on your Mac**
1. Node.js (LTS) from nodejs.org, then in Terminal: `npm install -g pnpm`
2. Git (comes with Xcode command line tools: run `xcode-select --install`)
3. Claude Code desktop, and a GitHub account (github.com) for storing the repo

**Create accounts (all have free tiers)**
- Vercel — hosting. Connect to your GitHub.
- Supabase — create one project. Note the URL, anon key, service-role key, and database URL.
- Cloudflare — create an R2 bucket (e.g. `wallpaper-assets`) and an R2 API token; enable Cloudflare Images.
- fal.ai — get an API key. Add $20 of credit.
- Inngest — sign up, connect later.
- Stripe — test mode only for now. Note publishable key, secret key.
- Resend — API key; you'll verify a domain later.
- PostHog, Sentry — sign up, grab project keys.
- Railway — for the print worker (Milestone 6).
- Buy the domain.

**Acceptance check:** you have a doc listing every key above, and `node -v` and `pnpm -v` print
version numbers in Terminal.

---

## Milestone 1 — Skeleton app, auth, database (Week 1)

Claude Code tasks:
- Scaffold Next.js + TypeScript + Tailwind + shadcn/ui with `pnpm`.
- Add Supabase Auth: email/password + Google login. Protected `/app` area; public `/` marketing page.
- Add Drizzle + the starting data model from `CLAUDE.md`. First migration.
- Add `.env.example`, `pnpm` scripts from `CLAUDE.md`, Sentry + PostHog.
- Push to GitHub; connect Vercel; deploy.

**Acceptance check:**
- The live Vercel URL shows a landing page with a waitlist form that stores emails.
- You can sign up, log out, log back in, and see an empty "My Projects" page.
- In the Supabase dashboard you can see your user and the empty tables.

**Coaching:** this milestone is mostly plumbing and will feel slow. That's normal. The payoff is
that every later milestone is "add a feature", not "set up infrastructure".

---

## Milestone 2 — Room capture (Week 2)

Claude Code tasks:
- "New project" flow: name, wall width (cm), wall height (cm).
- Photo upload via signed R2 URL; store the key; show a preview via Cloudflare Images.
- react-konva canvas over the photo: user clicks the 4 corners of the wall (this is the quad the
  visualizer needs later), then draws rectangles tagged window / door / furniture.
- `lib/material.ts`: compute net wall area, subtract obstructions, add waste margin. Vitest tests.

**Acceptance check:**
- Upload a photo of a wall in your flat, enter its dimensions, mark the corners and one window.
- The project page shows "Net area X m², estimated Y panels" and the numbers match a hand calculation.
- Refresh the page — everything is still there.

**Coaching:** try this with a badly lit, slightly angled photo too. Your real users won't take
perfect photos. Note what's confusing and fix the UI, not the user.

---

## Milestone 3 — Design studio: generation + model adapters (Weeks 3–4)

Claude Code tasks:
- Adapter interface in `lib/generation/` with implementations for FLUX.2 (fal), Ideogram (fal),
  Recraft (fal), and a Midjourney stub that returns "not yet available".
- Inngest job: `generate-design` — calls adapter, uploads result to R2, writes a `designs` row,
  records cost.
- Studio UI: prompt box, model selector, mural/pattern toggle, aspect ratio auto-set from wall
  dimensions, Generate button, job progress, gallery of versions.
- OpenAI moderation on the prompt before generating; friendly refusal message.
- Credit ledger: each generation debits credits; start every account with 50 free credits.

**Acceptance check:**
- Generate the same prompt with all three models; results appear in the gallery with model + cost.
- Selecting Midjourney shows a "coming soon" state, not an error.
- Type something clearly disallowed; it's refused before any money is spent.
- Your credit balance goes down by the right amount.

**Coaching:** this is the first exciting milestone. Spend an evening just generating wallpaper
ideas — you're also learning which model is good at what, which becomes marketing copy.

---

## Milestone 4 — Regional edits (inpainting) + seamless patterns (Week 5)

Claude Code tasks:
- Mask painting tool in the studio (brush + eraser, adjustable size) over the current design.
- "Edit this region" prompt → Inngest job using FLUX Fill with the base image as style reference.
  Result is a **new** design version with `parent_design_id` set.
- Version history sidebar; click any version to make it current.
- Pattern mode: generate with tiling enabled; show a 3×3 tiled preview so seams are visible.

**Acceptance check:**
- Generate a mural, paint over one corner, prompt "add a small bird", and the bird appears only
  there with the rest unchanged.
- Undo/redo via version history works.
- In pattern mode, the 3×3 preview shows no visible seams on at least 3 of 5 attempts.

**Coaching:** inpainting quality varies a lot with mask size and prompt. Keep notes on what works;
you'll turn them into in-app hints.

---

## Milestone 5 — Visualizer (Week 6)

Claude Code tasks:
- `lib/homography.ts`: compute the transform from the design rectangle to the 4-corner quad from
  Milestone 2. Vitest tests with known values.
- Render: the current design warped onto the room photo via CSS `matrix3d`; obstructions cut out;
  a desaturated copy of the room photo multiply-blended on top for lighting.
- Toggle between "before / after"; download a preview image.

**Acceptance check:**
- Your own wall photo shows the design convincingly in perspective, with the window still visible.
- Move a corner in the capture step; the visualizer updates correctly.
- Show it to two friends without explanation and ask what they think they're looking at.

**Coaching:** this is what sells. If it looks "pasted on", the fix is almost always the lighting
blend strength or corner accuracy, not the maths.

---

## Milestone 6 — Print pipeline (Weeks 7–8)

**Before coding:** pick a print-on-demand partner and get their spec sheet: roll width, bleed,
overlap, required dpi, ICC profile, file format, max file size. Enter it as the first
`printer_profiles` row.

Claude Code tasks:
- Inngest job `prepare-print`: upscale current design to target dpi via fal (tiled upscaler),
  hand off to the Railway worker.
- `worker/`: Sharp service that resizes to exact wall dimensions, splits into panels with bleed and
  overlap, adds panel numbers and alignment marks, embeds ICC, writes TIFF/PDF to R2.
- `lib/panelizer.ts` pure logic with tests: given wall size + printer profile → panel layout.
  Try to place seams away from mask-edited regions.
- Proof page: panel layout diagram, soft-proof preview, download links.

**Acceptance check:**
- Run `prepare-print` on a real design for your wall. Download the panels. Open one in Preview:
  dimensions and dpi match the spec.
- Send the panels to the printer as a real sample order. Compare the print to your screen.

**Coaching:** this milestone costs actual money (upscale + a sample print). It is the most
important money you'll spend — it tells you whether the product works. Do it once with the
cheapest upscaler and once with the best and compare.

---

## Milestone 7 — Commerce, orders, email (Week 9)

Claude Code tasks:
- Stripe Checkout for (a) credit packs and (b) wallpaper orders priced from net area + printer profile.
- Stripe webhook → order status updates and credit top-ups (server-side only).
- Order flow: draft → proof approval (checkbox "I confirm dimensions") → sent to printer → shipped.
- Resend emails: proof ready, order confirmed, shipped.
- Optional: physical A4 sample swatch as a cheap product.

**Acceptance check:**
- Buy credits with Stripe test card `4242 4242 4242 4242`; balance updates.
- Place a test order; receive each email; see status change in an admin list.

---

## Milestone 8 — Moderation queue, polish, launch prep (Week 10)

Claude Code tasks:
- Admin page: review queue for designs about to print; approve/reject.
- ToS + Privacy pages (from a template; include the no-IP-infringement clause and generated-design ownership).
- Rate limiting on generation (Upstash).
- Playwright test for the happy path: sign up → project → generate → visualize → order.
- Performance pass on the editor; mobile layout check.

**Acceptance check:**
- A friend completes the whole flow on their phone with zero help from you.

---

## Parking lot (not now)

- Native app with LiDAR room scanning
- Bringing printing in-house (hardware phase)
- Designer marketplace / community gallery
- Midjourney adapter once the official API is public
- Automated furniture segmentation (SAM) instead of manual rectangles

---

## Decision log

Keep `docs/DECISIONS.md` in the repo. First entries:

- 2026-09-15 — Stack decided (see CLAUDE.md).
- 2026-09-15 — Midjourney stubbed: no official public API yet; wrappers violate their ToS.
- 2026-09-15 — Database stays in Supabase Postgres alongside Supabase Auth; Cloudflare used for R2 storage + Images only.
- 2026-09-15 — Recraft chosen as third model.
