# House ads that learn per visitor — design

## Why
humar.dev exists to win DevOps/cloud work. On top of that it should earn by promoting
Humar's own projects, showing each visitor more of what they engage with.

## Goals
- Promote own projects across the site; learn per visitor which ones they engage with.
- Earn indirectly: tusritmos.com sales now, game installs once they ship on Google Play.

## Non-goals
- Third-party ad networks (AdSense etc.). Revisit once Cloudflare shows real traffic and
  the game pages have enough content to pass review.
- Server-side profiles, cookies, analytics.
- Sponsors buying slots.

## Anti-goals (a failure even if it works)
- Anything that makes the portfolio look cheap to a DevOps client: no banners, popups,
  or ad-looking boxes on the home page.
- Sending visitor behaviour off the device (would need a consent banner).
- Slowing the page or adding third-party scripts.

## Approaches considered
1. **House ads only, learning in the browser (localStorage).** Picked: no consent
   needed, no third-party code, fits the brand.
2. House ads + AdSense on game pages. Deferred: game pages too thin for approval,
   needs a CMP banner for EU/UK, pays cents at unknown traffic.
3. Server-side learning (Cloudflare Worker + KV). Dropped: needs consent and personal
   data storage, no better results at this traffic.

## Design (Claude's calls, approved by Humar unless marked)
- **One shared script `/house.js`** (plain JS, same origin, no dependencies), loaded
  with `defer` on the pages below.
- **Catalogue** inside the script: id, title (en/es), one-line pitch (en/es), image, link.
  Starting set: tusritmos (https://tusritmos.com), Pixel Tower Defense (its page/demo),
  Pixel Wayfarer (its page). WiFi CSI stays a portfolio card only (nothing to sell).
- **What it learns:** `localStorage["hd.interest.v1"] = {id: {v: views, c: clicks}}`.
  A view is a card shown; a click is a click on it; visiting a project's own page also
  counts as a click for that project. Every storage access in try/catch; with storage
  blocked it still works, just without learning.
- **How it picks:** score = (c + 1) / (v + 2). 80% of the time show the best-scoring
  project, 20% a random other one so it keeps exploring. Never promote the page the
  visitor is on.
- **Where it shows:**
  - Home (`/`, `/es/`): no new box. The side-project cards in `#games` are reordered by
    the visitor's score, so the pitch looks unchanged to a first-time visitor.
  - Game pages (`/pixel-tower-defense/`, `/pixel-wayfarer/`): one "Also by Humar" card
    after the actions row, in the page's existing style.
- **Language:** from `<html lang>`.

## Constraints
- Static site deployed by `wrangler` from `./`. Add `.assetsignore` with `docs` so this
  spec is not published.
- `es/` and the game folders are gitignored (deployed but untracked): edits there are
  not versioned. Left as is unless Humar wants them tracked.

## Left to the builder
- Exact card markup/CSS matching each page.
- A small `node --test` check of the scoring/picking function.
