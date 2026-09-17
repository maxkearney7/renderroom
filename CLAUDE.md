# CLAUDE.md — Bespoke AI Wallpaper Studio

## Who you're working with

The founder is a solo, largely non-technical builder. Their prior build experience is one internal
tool. Adjust accordingly:

- Explain *what* you're about to do and *why* in one or two plain-English sentences before large changes.
- Never assume they know a term. On first use of anything like "middleware", "migration", "env var",
  "webhook", "homography", give a one-line definition.
- When you finish a task, tell them exactly how to check it works in the browser, in plain steps.
- Prefer boring, well-documented choices over clever ones. Fewer moving parts beats elegance.
- If something is a judgment call, make the straightforward choice and say what you chose. Only ask
  when the decision materially affects product behaviour or money.
- Never silently skip a step because it's hard. Say what's blocked and what's needed.

## What we're building

A web app where a consumer designs custom wallpaper with AI and sees it rendered on a photo of their
own room before ordering. The physical printing is handled by a print partner for now (the founder
will bring printing in-house later). The software must output a print-ready file spec.

### The four core features

1. **Marketing site + accounts** — landing page, waitlist, sign-up/login, saved projects.
2. **Room capture** — user uploads a straight-on photo of a wall, enters wall width/height in cm,
   and draws rectangles over windows, doors, and fixed furniture. This drives material quantity and
   tells the generator where *not* to place focal detail.
3. **Design studio** — prompt → wallpaper image, with a choice of model. User can paint a mask over
   any region and re-prompt just that region (inpainting) while keeping the overall style consistent.
   Two product types: **mural** (one large image scaled to the wall) and **repeating pattern**
   (seamless tile).
4. **Visualizer** — the design is warped onto the wall in the user's photo (2D perspective warp,
   room lighting blended back over it), with windows/doors/furniture cut out.

Then: **print pipeline** (upscale to print resolution, split into panels with bleed and marks,
embed ICC profile, export TIFF/PDF), **commerce** (Stripe), **moderation**, **email**.

## Tech stack (decided — do not substitute without asking)

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript, React |
| Styling | Tailwind CSS + shadcn/ui |
| Hosting | Vercel |
| Auth | Supabase Auth |
| Database | Supabase Postgres, Drizzle ORM |
| File storage | Cloudflare R2 (S3-compatible). Signed upload URLs; files never pass through our server. |
| Image delivery | Cloudflare Images for thumbnails/previews |
| Background jobs | Inngest (durable, retryable workflows: generate → upscale → panelize → notify) |
| Image generation host | fal.ai — single API key, many models |
| Generation models | FLUX.2 Pro, Ideogram, Recraft — user-selectable. **Midjourney adapter is a stub** until an official API exists. |
| Inpainting | FLUX Fill on fal |
| Seamless patterns | FLUX with tiling on fal; post-process tile-fix fallback |
| Upscaling | Tiled diffusion upscaler (Clarity-style) on fal; Real-ESRGAN as cheap default |
| Editor canvas | react-konva; Zustand for editor state |
| Visualizer | Client-side homography (4-corner quad) rendered with CSS `matrix3d`; canvas multiply-blend for lighting |
| Print worker | Small Node service on Railway running Sharp (resize, panelize, bleed, ICC, TIFF) |
| Payments | Stripe Checkout; generation credits |
| Email | Resend |
| Analytics / errors | PostHog, Sentry |
| Moderation | fal output filters + OpenAI moderation on prompts; manual review queue before print |
| Testing | Vitest for pure logic (panelizer, homography, material calc); Playwright for the editor flow |

## Architecture principles

- **Model adapter pattern.** All generation goes through `lib/generation/adapters/<model>.ts`
  implementing one interface: `generate`, `inpaint`, `supportsTiling`, `supportsInpainting`,
  `costEstimate`. The UI never talks to fal directly. Adding a model = adding one file.
- **Nothing slow in a request handler.** Anything over ~5 seconds (generation, upscaling,
  panelizing) is an Inngest job. The browser polls job status.
- **Every asset is versioned and immutable.** Never overwrite a generated image; write a new
  row + new R2 object. Users need undo and "go back to version 3".
- **Masks are PNGs stored alongside the image they apply to.**
- **Print spec is data, not code.** Printer parameters (roll width, bleed, dpi, ICC profile,
  file format) live in a `printer_profiles` table so we can switch print partners without code changes.
- **Money is in the database, not the client.** Credit balances and order state are only mutated
  server-side, ideally inside Inngest jobs or Stripe webhook handlers.

## Data model (starting point — extend, don't replace)

- `users` (Supabase auth), `profiles`
- `projects` — one per wall. wall_width_cm, wall_height_cm, room_photo_key, wall_quad (4 corners),
  obstructions (array of rectangles with type: window/door/furniture)
- `designs` — belongs to project. type: mural|pattern, model, prompt, parent_design_id (for
  regional edits), image_key, width_px, height_px, status
- `edits` — belongs to design. mask_key, prompt, region_bounds, result_design_id
- `jobs` — Inngest job mirror for UI polling. type, status, progress, error, cost_cents
- `orders` — project, design, printer_profile, panels_json, print_file_key, stripe_session_id, status
  (draft → proof_sent → approved → sent_to_printer → shipped)
- `printer_profiles` — roll_width_mm, bleed_mm, overlap_mm, dpi, icc_profile_key, file_format
- `credit_ledger` — append-only, never update rows

## Repo conventions

- `pnpm` as package manager. Single Next.js app; `worker/` folder for the Railway print service.
- Folder layout: `app/` routes, `components/`, `lib/` (business logic, no React), `db/` (schema,
  migrations), `inngest/` (job functions), `worker/`.
- Every environment variable is listed in `.env.example` with a one-line comment explaining where
  to get it. Never commit `.env.local`.
- Pure logic (material calculation, panelizer, homography) lives in `lib/` with Vitest tests.
  These are the parts that cause real-world print disasters — test them.
- Commit after each working increment with a plain-English commit message.
- Keep a `docs/DECISIONS.md` log: one line per meaningful decision, dated.

## Commands

```
pnpm dev            # run the app locally at http://localhost:3000
pnpm test           # run unit tests
pnpm db:generate    # create a migration from schema changes
pnpm db:migrate     # apply migrations
pnpm lint
```

(Set these up in Milestone 0 and update this section if the names change.)

## Do not

- Do not call fal, Stripe, or Supabase service-role keys from browser code.
- Do not build a 3D room scanner. 2D photo + manual dimensions only, for now.
- Do not use localStorage for anything that matters; use the database.
- Do not add a second database, ORM, auth system, or CSS framework.
- Do not skip the Milestone acceptance check; report which steps you verified yourself.

## Reference

See `BUILD_PLAN.md` for milestones, acceptance criteria, and the founder coaching notes.

## Next.js version note

This project was scaffolded on Next.js 16, which is newer than a lot of the training data models
may have seen. `AGENTS.md` in this repo is auto-regenerated by `next dev` and points at
`node_modules/next/dist/docs/` for the current APIs — check there before assuming an older App
Router pattern is still correct, especially for routing, caching, and data-fetching conventions.
