# Welcome to the Common Ground Davis web repo (commongrounddavis.com static webpage repo)

![commongrounddavis.com](https://img.shields.io/badge/commongrounddavis.com-1565C0?style=for-the-badge)

**[commongrounddavis.com](https://commongrounddavis.com)**

![License: None](https://img.shields.io/badge/License-None-blue.svg)

This repository powers the frontend code behind the Common Ground Davis [commongrounddavis.com](https://commongrounddavis.com) static website.

> This README is written for both technical and non-technical people — club background, who to contact, and how the site is built. If you're just here for the codebase and don't want the boring yada yada, skip straight to [Code Architecture and Getting Started](#code-architecture-and-getting-started).

## Table of contents

- [What is Common Ground Davis (CGD)?](#what-is-common-ground-davis-cgd)
  - [Condensed Mission Statement / About](#condensed-mission-statement--about)
  - [Full Mission Statement / About](#full-mission-statement--about)
  - [How the club was founded](#how-the-club-was-founded)
- [Constitution](#constitution)
- [Repository Maintainers](#repository-maintainers)
  - [DNS / domain contact](#dns--domain-contact)
  - [Website content contact](#website-content-contact-until-june-2027)
- [Code Architecture and Getting Started](#code-architecture-and-getting-started)
  - [Infrastructure / Ownership](#infrastructure--ownership)
  - [Static Generation & GitHub Pages](#static-generation--github-pages)
  - [Cloudflare](#cloudflare)
  - [Email forwarding (officers@)](#email-forwarding)
- [Workflow](#workflow)
  - [Branches](#branches)
  - [Working on `develop`](#working-on-develop)
  - [Shipping to production](#shipping-to-production)
- [Interest Form + Discord notify](#interest-form--discord-notify)
- [Development Notes](#development-notes)
  - [Getting Started](#getting-started)
  - [Building for Production](#building-for-production)
  - [Deployment](#deployment)
  - [Styling](#styling)

# What is Common Ground Davis (CGD)?

The most up-to-date info is at [commongrounddavis.com](https://commongrounddavis.com), but here is a copy of the same info below (it may not be current):

## Condensed Mission Statement / About

Common Ground Davis brings together UC Davis students who disagree politically, into structured debates built around the Steelman argument - before presenting an argument members must accurately present the strongest interpretation of the opposing argument and explain why a reasonable person may hold that belief.

We are founded & led by two Co-Presidents who disagree politically and practice what they preach.

## Full Mission Statement / About

## The Problem

Common Ground Davis is a political debate club at UC Davis for students who disagree and want to understand each other.

Political polarization is a growing problem in the United States and at UC Davis. At the extremes of the right wing, empathy and opposing views are dismissed as “woke,” “Marxist,” “communist,” or “mentally ill.” On the far left, disagreement is immediately labeled “fascist,” “violent speech,” “Nazism,” or “anti-human rights.” Both sides dismiss honest questions from the other with labels that justify ignoring opposing views and keep people from hearing each other out.

Misinformation makes this worse. Most of what we know about the other side comes from our friends or our social media feeds. Even when we do hear it from them, it is usually one clip out of context or misinterpreted, one tweet, or the loudest person rather than the general average representation of that side, not the full argument. So we end up disliking the other side over beliefs most of them don’t even hold.

Neither side is evil. Both sides are arguing against strawmen: beliefs that are either false or taken out of context. The fix is hearing the other side’s full argument, and that is what the Club is for.

### Examples

Guns

Take guns. The left hears, "They care more about their guns than people's lives." The right hears, "They want to take away your right to defend yourself." But most gun owners worry that criminals will always get guns illegally, so stricter laws would only take guns from the people trying to protect themselves. Many of them still support stronger background checks. And most people pushing for gun laws just want fewer kids to die at school. Both sides want the same thing: guns out of the wrong hands.

Policing

The right hears, "They want to get rid of the police." The left hears, "They don't care when cops get it wrong." But both sides want cops to do better. Most people who back the police know cops mess up sometimes. Their point is: would you rather have cops who get it wrong 1% of the time, or no cops at all and a lawless society? A few bad apples don't mean you throw out every apple, so fix them with better training instead. And most people pushing for reform don't want zero police either. They just want fewer innocent people hurt or jailed.

Healthcare

The right hears, "They just want free stuff paid for with your taxes." The left hears, "They don't care if poor people die." But most people pushing for universal healthcare just don't want anyone going broke because they got sick. And most people against it worry about higher taxes and the government running it badly. Both sides want people to get care they can afford.

## **What we believe**

We, at Common Ground Davis, want to change that status quo. We start from one belief: everyone has reasons behind their beliefs, and no one is inherently evil. People don't knowingly do something they believe is wrong without a reason. Either they believe it's the right thing to do, or they accept that it's wrong in isolation but justified in the broader context (e.g., breaking a rule to prevent a bigger harm). Everyone's reasons come from their own lived experiences, so the people we disagree with usually have genuine reasons for their beliefs, even if those reasons look flawed to us.

## **The Steelman argument**

Whether a reason is good is a separate question from whether it exists, and you can't judge it fairly until you understand it. That's why, in our meetings, before a member argues their own side or presents a rebuttal, they must accurately present the strongest version of the opposing argument and explain why a reasonable person might hold it. This is the steelman argument, the direct inverse of the strawman argument. Strawmanning is a tempting shortcut: attacking a weaker / inaccurate version of the other side makes it easy to win a debate, but the victory is illusory and only deepens polarization. At Common Ground Davis, we practice the harder alternative, because understanding is where real conversation begins.

## Our Goal

Our goal isn't to get everyone to agree. It's to build a space where members can disagree and still understand each other. Members leave with sharper arguments, a clearer way to say what they actually think, and less fear of political conversations with their peers. And we hold ourselves to the same standard: this club is founded and co-led by two students who disagree politically, who have civil conversations aimed at understanding each other's views, and who want to promote that culture across our campus.

## How the club was founded

After Vijit Dua published [an independent journal piece](https://vijitdua.com/blog/WBTZE6mR) on political polarization at UC Davis and Joshua Harris reached out to him regarding the points in the article where he disagreed with Vijit. They talked it out civilly — agreed to disagree on some points, but also found overlap on several other points and were better able to understand the premise behind each other's beliefs. They kept coming back to the same wish: that more people on this campus would learn to handle disagreements in the same manner and Common Ground Davis grew out of that conversation. The two still disagree politically, yet they co-lead the club because that *is* the point.

---

# Constitution

The club's rules live in the constitution: **[commongrounddavis.com/constitution](https://commongrounddavis.com/constitution)**. It covers membership, officers, how decisions and votes work, conduct, money, and club accounts. Every past version stays public there as a PDF.

If this README and the constitution ever disagree, **the constitution wins**. Please fix the README when you notice it.

To publish a new version, follow the steps at the top of [`app/config/constitution.ts`](app/config/constitution.ts). The page says "being finalized" until the first version is added there.

---

# Repository Maintainers

| Role | Person | Contact |
| --- | --- | --- |
| Domain holder, on the club's behalf (Cloudflare DNS / billing) | Vijit Dua | `@vijitdua` (club Discord) · [commongrounddavis.com](https://commongrounddavis.com) |
| Website content / repo maintainer | [Vijit Dua](https://vijitdua.com) | `@vijitdua` (club Discord) |

### DNS / domain contact

The **domain** is the website address — [commongrounddavis.com](https://commongrounddavis.com). Behind that sit Cloudflare, DNS, apex records, billing, and so on. Vijit owns that stuff on paper. Not because the club doesn't own the domain — it does — but because transferring a domain is a pain compared to handing off something like an Instagram account, and he doesn't want the club to accidentally lose it during leadership transitions.

Right now the domain's apex points at this GitHub repo. So for normal webpage changes, you can simply edit the code in this repository and push the way this README describes below — you don't need Vijit for that.

If you ever move off this repository, or need DNS / domain changes for any other reason, contact him. As long as you're a current officer, he'll make those changes without hesitation even post graduation. If both Co-Presidents ask, he transfers the domain to the club or to another person they name within 14 days.

The official rules for this are in the [constitution](https://commongrounddavis.com/constitution), Article XI, section 3.

- **Contact:** Vijit Dua — `@vijitdua` (club Discord if still active / present), or [vijitdua.com/contact](https://vijitdua.com/contact)

### Website content contact (until June 2027)

For copy, pages, repo changes, and general site questions:

- **Club members:** `@vijitdua` on the club Discord
- **Non-members:** [vijitdua.com/support](https://vijitdua.com/support)
- **Live site:** [`/support`](https://commongrounddavis.com/support)

#### After June 2027

Ideally a new content contact is listed above (and in [`app/config/site.ts`](app/config/site.ts)), if not please try to find one asap and edit it with their information! If the club couldn't find someone to maintain the webpage (which is possible given that most members in the club are not CS majors), club members may contact Vijit - he may still help voluntarily, time permitting — contact him  `@vijitdua` (club Discord if still active / present), or [vijitdua.com/contact](https://vijitdua.com/contact)

---

# Interest Form + Discord notify

Public join intake is a **Google Form** (UC Davis accounts only). [`/join`](https://commongrounddavis.com/join) links out to it. Config: [`app/config/forms.ts`](app/config/forms.ts) (`INTEREST_FORM_URL`). Contact is **mailto** to `officers@` and current officers (no second Form for v1).

### Create / update the Interest Form

1. Google Forms → new form (or edit the existing one). Questions are listed in `forms.ts` under `INTEREST_FORM.questions` — keep the live Form in sync when you change that list.
2. Settings → **Restrict to users in `ucdavis.edu`** (organization only).
3. Responses → Link to Sheets.
4. Copy the “Send” / share link → `INTEREST_FORM_URL` in `forms.ts`.
5. Ongoing member **topic ideas** go in Discord `#topic-ideas` — not this Form.

### Apps Script → Discord ping

Source: [`scripts/interest-form-discord.gs`](scripts/interest-form-discord.gs). It posts each new response into Discord as one embed (club blue, one field per question, long answers split so they fit Discord's limits). The webhook URL stays in Apps Script **Script Properties** — never in this repo.

1. In the Common Ground Davis Discord, open the channel that should get form pings → Integrations → Webhooks → New Webhook. Copy the webhook URL. Do not commit it.
2. Open the Interest Form → Extensions → Apps Script. Delete the placeholder `Code.gs` contents and paste in `scripts/interest-form-discord.gs`.
3. Project Settings (gear) → Script Properties → Add property. Name: `DISCORD_WEBHOOK_URL`. Value: the webhook URL from step 1. Optional second property: `RESPONSE_SHEET_URL`, the Google Sheet link for the form responses. When it is set, every Discord post includes that link under "Full responses" so leads can open the whole sheet. If you skip it, the script uses the sheet already linked to the Form, when there is one.
4. In the editor, select `installTrigger` and Run. Approve the permissions (it needs to read form responses and call Discord).
5. Select `sendTest` and Run. A "New interest form" message should show up in that channel. Delete the test message.
6. Submit one real test response on the form to confirm a live submission posts too.

Each Discord field is the question title, then the answer in bold, then the question's description as a quote under it. That description is the gray text under the question in the form editor. Google only keeps it on the Form, not in the response Sheet, so paste the script into the Form (Extensions → Apps Script), not the Sheet. Checkbox answers and grid rows are included. The Sheet path still posts answers, but without descriptions.

---

# Code Architecture and Getting Started

This is a Vite + React Router (framework mode) + Tailwind CSS v4 static site. Site knobs live under [`app/config/`](app/config/). For install / `npm run dev`, see [Getting Started](#getting-started) under Development Notes.

## Infrastructure / Ownership

```mermaid
flowchart LR
  Dev[develop] -->|merge| Prod[production]
  Prod -->|GitHub Actions<br/>deploy.yml| Build["npm run build<br/>ssr: false + prerender"]
  Build --> Pages[GitHub Pages<br/>build/client]
  CF[Cloudflare DNS<br/>commongrounddavis.com] -->|DNS only, no proxy| Pages
```

### Static Generation & GitHub Pages

- We deploy by using **React Router with `ssr: false` + `prerender`** ([`react-router.config.ts`](react-router.config.ts)). That bakes real HTML for `/`, `/about`, `/debate-format`, `/leadership` (plus one page per person), `/team`, `/join`, `/contact`, `/support`, `/discord`, `/links`, `/directory`, `/constitution` (and `/aggie-life` once its URL is set in `app/config/links.ts`) into `build/client`. The build script then copies React Router’s SPA shell to `404.html` so unknown paths get a real **HTTP 404** from GitHub Pages (SPA boots → `$` route → NotFound UI — not a fake 200).
- Site knobs live under [`app/config/`](app/config/): `links.ts` (every club URL — Discord invite, AggieLife, socials, officers email; empty = hidden everywhere), `constitution.ts` (every constitution version + how to add one), `directory.ts` (/directory entries), `site.ts` (SEO, analytics, maintainers), `meetings.ts`, `leadership.ts` (people + terms), `forms.ts` (Google Form), `format.ts` (debate cycle — also feeds the home page summary), `faq.ts` (FAQ items per page), `about.ts` (README mission, verbatim).
- `public/CNAME` tells Pages the custom domain is `commongrounddavis.com`. `public/.nojekyll` tells Pages not to run Jekyll on the uploaded files (avoids Jekyll mangling asset paths).
- The generated static content is then hosted on GitHub Pages by **[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)**: on every push to `production`, Actions runs `npm ci` → `npm run build` → uploads `build/client` → `actions/deploy-pages` → creates an incrementing dated tag/release (`v2026.10.07.1`, `.2` same day, etc.) as `github-actions[bot]`.

**One-time repo setup:** Settings → Pages → Source: **GitHub Actions**; set custom domain `commongrounddavis.com`; enable HTTPS after DNS verifies.

### Cloudflare

- Domain ownership: The domain [commongrounddavis.com](https://commongrounddavis.com) belongs to the club and is registered in Vijit Dua's name (@vijitdua on discord) on the club's behalf, as of October 15, 2026. See [DNS / domain contact](#dns--domain-contact) for why
- Costs: $10/yr
- Connection to static data: This domain points directly to our github pages, with no proxy enabled (no IP address to hide, no need for unnecessary added latency)

**Current DNS setup (as of Oct 2026)** — Cloudflare DNS only, **proxy off** (grey cloud) on every record that points at GitHub Pages. Do not orange-cloud / proxy these; Pages needs to see the real client TLS handshake for custom-domain HTTPS.

| Name | Type | Content / target | Proxy | Notes |
| --- | --- | --- | --- | --- |
| `@` (apex) | `A` ×4 | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` | DNS only | Official GitHub Pages IPs for apex domains |
| `www` | `CNAME` | `commongrounddavis.github.io` | DNS only | [commongrounddavis](https://github.com/commongrounddavis) org Pages hostname; GitHub can redirect www ↔ apex once both are set |
| `@` (email) | `MX` ×3 | `route1.mx.cloudflare.net`, `route2.mx.cloudflare.net`, `route3.mx.cloudflare.net` | — | Cloudflare Email Routing. Receive-only `officers@commongrounddavis.com`, forwarding to every current officer. See [Email forwarding](#email-forwarding). |
| `@` (email) | `TXT` | `v=spf1 include:_spf.mx.cloudflare.net ~all` | — | SPF record for Cloudflare Email Routing |

If GitHub ever publishes new Pages IPs, update the apex `A` records to match [GitHub’s custom-domain docs](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Vijit Dua (`@vijitdua` on discord `inbox@vijitdua.com` or `vijitdua.com/contact`) is the person who can change these in Cloudflare. 

### Email forwarding

```mermaid
flowchart LR
  Sender[Someone emails<br/>officers@commongrounddavis.com] --> Fwd["Forwarding<br/>(Cloudflare Email Routing)"]
  Fwd --> O1[Officer A<br/>@ucdavis.edu]
  Fwd --> O2[Officer B<br/>@ucdavis.edu]
  Fwd --> O3[Officer C<br/>@ucdavis.edu]
  O1 -->|"reply from own listed address<br/>CC officers@"| Sender
```

- **What it is:** `officers@commongrounddavis.com` is a **receive-only** address. Every email sent to it is forwarded to all current officers. Nothing is ever sent *from* it.
- **Where it's set up:** Cloudflare Email Routing, on the club domain. The MX and SPF records are in the [Cloudflare](#cloudflare) table above. Vijit Dua (`@vijitdua` on discord) can edit the recipient list, since it sits with the domain.
- **Replying:** officers reply from **their own address as listed in [`app/config/leadership.ts`](app/config/leadership.ts)** and **always CC `officers@`** (Reply all usually does this, since forwarded mail keeps `officers@` in To) so every officer stays in the loop.
- **What the site promises:** [`/contact`](app/pages/contact.tsx) tells the public that replies only come from the current officers' emails (read automatically from `leadership.ts`) and that `officers@` itself, or any other address, is *not us*. So when officers change:
  1. Update `leadership.ts` (end the old tenure, add the new one, with the new officer's `email`).
  2. Update the forwarding recipients to match the same list.
- **Turning it off:** set `officersEmail` to `""` in [`app/config/links.ts`](app/config/links.ts). /contact falls back to the Co-President directory ("Questions? Email a Co-President.").

---

# Workflow

How we actually work in this repo (separate from “how the site is built/hosted” above). Same spirit as [Aggie Schedule Sniper’s contributing notes](https://github.com/vijitdua/aggie-schedule-sniper/blob/develop/CONTRIBUTING.md): keep the integration branch usable, use issue-linked branches when work gets messy.

## Branches

| Branch | Purpose |
| --- | --- |
| `develop` | Integration / day-to-day. Does **not** update the live site. Prefer this branch stay in a **finished, shippable** state. |
| `production` | Live site. Push here → GitHub Actions deploys to GitHub Pages + dated release tag (`vYYYY.MM.DD.N`). |

## Working on `develop`

**Single maintainer (the usual case):** free for all — commit straight to `develop`. Just make sure you only push **finished** work. Never leave half-done WIP sitting on `develop`, so anyone (including future-you) can still tweak the webpage from `develop` directly if needed.

**Multiple maintainers ever working at once:** please make a **new branch off `develop`**, finish the change there, and **open a PR into `develop`**. Don’t race unfinished commits onto the shared integration branch.

## If things ever get chaotic

For a static club webpage like this this is highly unlikely — this is not a big technical product — but if problems ever grow a shit ton:

1. Open a **GitHub issue** for the bug/feature.
2. Branch off `develop` named like `develop-#<issue-number>` (e.g. `develop-#12` or `develop-12-fix-footer`), same idea as issue-linked branches in Aggie Schedule Sniper (`42-short-name` / PR into `develop`).
3. Open a PR from that branch → `develop`.
4. When `develop` is good, merge/ship to `production` as usual.

Keep PRs small and one logical change at a time when you’re in that mode.

## Shipping to production

```bash
# day-to-day (single maintainer): finish work, then
git checkout develop
git push origin develop

# ship the live site
git checkout production
git merge develop
git push origin production   # triggers deploy.yml → Pages + dated release tag
```

Or open a PR from `develop` → `production` and merge.

---

# Development Notes

- Since content is hosted on github pages - which only support static components - please do not use any react server components or any dynamic SSR components (no server-only loaders/actions that need Node at request time).
- This is to ensure hosting this webpage remains economically viable for Common Ground Davis.

## Getting Started

Ensure you have NPM and Node installed before you begin (Node 22+ recommended).

### Installation

Install the dependencies:

```bash
npm install
```

### Development

Start the development server with HMR:

```bash
npm run dev
```

Your application will be available at `http://localhost:5173`.

## Building for Production

Create a production build (static files land in `build/client`, including `404.html`):

```bash
npm run build
npm run preview   # optional: serve build/client locally on :4173
```

## Deployment

**Primary:** GitHub Pages via push to `production` (see [Workflow → Shipping to production](#shipping-to-production)). Actions file: [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

**Backup hosts** (if we ever leave GitHub Pages): point any static host at the same `build/client` output and keep the `404.html` SPA fallback. Examples that work with a static folder:

- Cloudflare Pages
- Netlify
- AWS S3 + CloudFront
- Any “static site” / object-storage CDN

### Docker — not needed right now

Docker is **not** used for production today. GitHub Pages (and the static backup hosts above) just serve files from `build/client` — no container, no Node server at request time.

There is still a root [`Dockerfile`](Dockerfile) left over from the React Router template. **Ignore it** while we stay on static hosting.

**If we ever change architectures** (e.g. turn SSR back on, need a Node server, move to Cloud Run / Fly / a VPS, etc.), that Dockerfile is the starting point:

```bash
# after the app can actually `npm run start` a Node server again
docker build -t cgd-site .
docker run -p 3000:3000 cgd-site
```

You’d need to restore a real `start` script (the template used `react-router-serve ./build/server/index.js`), flip `ssr` appropriately in [`react-router.config.ts`](react-router.config.ts), and point DNS at whatever host runs the container — not at GitHub Pages. Until then: don’t bother with Docker.

## Styling

This project uses [Tailwind CSS](https://tailwindcss.com/) v4 plus shared styles in [`app/app.css`](app/app.css).

---
