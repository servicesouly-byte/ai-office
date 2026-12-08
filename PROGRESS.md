# PROGRESS

## Where we are
Phase 1 (the office and demo mode) is built and tested. Waiting for the owner's word before phase 2.
The spec is cut off after phase 2 item 8; phases 3 to 6 are not to be invented — the owner will add them.

Published office (phase 1): https://servicesouly-byte.github.io/ai-office/ (gh-pages branch, built from `dist/`).

## Owner's details (answers to the bracketed lines in SPEC.md)
- Company name: سولي للخدمات (Souly Service)
- What it does: getting civil-status paperwork done easily and quickly, saving clients time, effort and travel.
  Services: proof of single status, criminal record (fiche et signalement), birth certificate statement and extraction, family book, marriage contract statement and attestation, registering a marriage from Yemen, statement of multiple marriages, proof of kinship, passport-match statement, proof of nationality for the land registry (tapu), family statement for residence or citizenship, attesting documents and powers of attorney at the embassy in Ankara, proof-of-marriage statement for citizenship or residence, family register entry from civil status, bank account statement.
  Service sections: Yemeni passport transactions, educational transactions, attestations and translation, aviation transactions, insurance.
- Office look: a modern virtual office with a clear hierarchy: the CEO's office, then the executive assistant, then the departments.
- Interface language: Arabic, right to left
- Language to talk to the owner in: Arabic
- Programming experience: none. Explain everything simply.
- The owner works from a phone only and cannot run commands. At the end of every phase, publish the office to gh-pages and give the link.
- CEO display name: عبدالرحمن، المدير العام

## Departments and employees (approved by the owner)
| id | Department | Manager | Specialists |
|---|---|---|---|
| civil | الأحوال المدنية | ahmed أحمد العريقي | fatima فاطمة، khaled خالد، maryam مريم |
| docs | الجوازات والتصديقات والترجمة | abdullah عبدالله الحمادي | noura نورة، yousef يوسف، huda هدى |
| general | الخدمات العامة | amal أمل الصبري | omar عمر، reem ريم، sami سامي |
| clients | العملاء والتسويق | mohammed محمد الشرعبي | laila ليلى، majed ماجد، salma سلمى |

Plus ceo عبدالرحمن (the owner, not driven by a model) and sara سارة (executive assistant). 18 characters.

## How to run (for a developer)
- `npm install`, then `npm run dev` opens the office in the browser.
- `npm run build` builds to `dist/`; `npm run typecheck`; `npm test` builds and runs all Playwright tests.
- Tests use the preinstalled Chrome at `$CHROME_PATH` (playwright.config.ts) with SwiftShader WebGL flags.
- Publish: build, then push the contents of `dist/` (plus an empty `.nojekyll`) to the `gh-pages` branch.

## Decisions (and why)
- SPEC.md is kept exactly as the owner sent it; the owner's answers live here.
- Departments replace the spec's Engineering/Design/Marketing/Sales because those do not fit Souly Service (owner's request, approved).
- Rooms are laid out east to west (civil, docs, general, clients) so they read right to left on screen.
  Hierarchy from north to south: CEO office (centre), meeting room (west), reception (east); the assistant's desk in the hall below the CEO; the departments along the south.
- Build: Vite (`base: './'` so the same build runs from GitHub Pages). Tailwind v4 through its Vite plugin. Font: Cairo, bundled locally (`@fontsource-variable/cairo`) so demo mode needs no internet.
- Packages kept few: react, react-dom, three, the Cairo font; dev: vite, its react plugin, tailwind, typescript, @playwright/test, type packages. Unit tests also run under Playwright's runner (no extra test package).
- One state: `src/sim/store.ts`. Positions/paths live in `src/engine/world.ts` (the world is part of the simulation; the drawing in `render.ts` only reads it). Simulation time = real frame time (capped at 0.1 s) × speed, so pause and speed are exact.
- nav: 0.2 m grid, walls and blocking furniture inflated by the person's radius, A* with 8 directions and no corner cutting, then line-of-sight smoothing.
- Director: steps exactly as in the spec's Beat type. `assign` flies a task card from the assistant to the department manager; `brief` flies it from the manager to the specialist (the visible chain assistant → manager → employee). A `work` step with `live` never shows progress above 95% before the real output arrives.
- Approval: the assistant walks to the spot in front of the CEO's desk, then the card appears. A rejection is reported as a rejection; the report never claims something was sent, published or paid.
- Every demo output, chat reply, task, approval and report carries "مثال توضيحي". Live mode will carry "نتيجة حقيقية".
- Free commands in demo mode pick the nearest prepared scenario by keywords, and Sara says plainly it is a prepared scenario.
- Recording mode: exact 16:9 / 9:16 frame, panels hidden, camera follows whoever starts working, captions at the bottom, controls fade after 3 s, shortcuts (Space, R, F, A, H, Esc, 1–4), automatic approval option.
- Adaptive quality: average frame time; above 30 ms for 2 s steps down (high → medium: no shadows → low: no particles and lower resolution); below 18 ms for 8 s steps back up. The user can also fix a level in settings.
- Phone support: panels become a bottom drawer under 1024 px; one finger pans, two fingers zoom and rotate (touch-action none on the scene, so the page itself never zooms).
- Upright phone (owner's feedback after phase 1): the home view looks from the south at 50° instead of the isometric 45°/35°, and fits the rooms (not the empty floor edge) to the screen width, so the office fills the width with the CEO on top and the departments below. Turning the phone re-fits the view.
- Room labels (owner's feedback): short names on small screens, the assistant's label sits beside her desk, and the overlay nudges any label that would overlap another (hides it only if there is no room).
- Demo outputs avoid real prices, fees or official claims; they use placeholders such as "التكلفة تُحدد بعد مراجعة الوثائق".

## Phase 1 status
Done: items 1–10. Two scenarios: `residence` (ملف إقامة عائلية في تركيا) and `students` (باقة الطالب الجامعي وحملتها).
Tests (22, all passing): data and seats, paths never cross walls/desks, clock/pause/speed exactness, both scenarios to the report, rejection, nearest scenario, adaptive quality, start-up/RTL/font/WebGL, click to select, employee window tabs, full run pressing the real approve button, pause/resume/speed in the browser, recording mode, automatic approval, free command note, phone layout, console free of errors; on an upright phone: the office fills the width, labels never overlap, one-finger drag pans, two-finger pinch zooms, a tap selects.

Not in phase 1 (belongs to later phases in the spec): live mode, server, settings for an AI key, direct messages that answer, task archive, site/video outputs.

## Left
- Phase 2 (server and live mode), once the owner says to start. It needs an AI provider key (OpenAI-compatible, e.g. OpenAI or DeepSeek): explain where to get it only when phase 2 starts.
- Phases 3–6: waiting for the rest of the spec from the owner.
