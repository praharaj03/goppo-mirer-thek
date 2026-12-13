# Goppo Mir-er Thek — Task checklist

Updated: **14 December 2026** (Asia/Kolkata).

This is the main tracker for the original brief and future requests. A checked implementation has passed appropriate code checks; external services have separate live-verification tasks below.

## Current verification

- [x] Strict TypeScript check passes: `npm run typecheck`.
- [x] **38 unit/integration tests pass**: `npm test`.
- [x] **12 browser tests pass**: `npm run test:e2e`.
- [x] Final production build passes after the latest implementation changes.
- [x] Rerun production build after the latest changes.
- [x] Inspect desktop/mobile screenshots; reference thumbnails now load locally.
- [x] Fix private notes not appearing after a page reload.
- [ ] Verify real YouTube playback with unrestricted third-party network access.
- [ ] Verify live YouTube API, Clerk sign-in, MongoDB persistence, and cross-device behavior after credentials are added.

Integration tests mock YouTube/database boundaries. Browser tests cover public routes, guest behavior, theme, playlists, saved notes, consent, export/deletion, API access boundaries, and player controls/visibility against a mocked IFrame API. They do not authenticate a real Clerk user, connect to a real MongoDB database, or verify real media playback.

## Project identity and user additions

- [x] Use the supplied Mir portrait in a circular loading indicator: stationary portrait, rotating antique-gold ring, accessible loading status, and reduced-motion support.
- [x] Read the full brief and inspect the initially empty workspace.
- [x] Use channel ID `UCkvRE7QapbwT97rFj40u1Dw` and handle `@realmir`.
- [x] Use the supplied tagline: **কিছু ভয়, কিছু রহস্য, কিছু হাসি, কিছু প্রেম — গপ্পো মীরের ঠেক।**
- [x] Include supplied official YouTube, Facebook, and Instagram links.
- [x] Download and use the supplied GMT cover intact on Home and About.
- [x] Apply Midnight Black `#080808`, Charcoal `#141414`, Antique Gold `#D4AF37`, Blood Red `#9B1C1C`, Vintage Cream `#F5E6C8`, and Muted Grey `#A3A3A3`.
- [x] Self-host Tiro Bangla, Hind Siliguri, Cinzel, Inter, and Noto Serif Bengali as optimized WOFF2 subsets; include all five font licenses.
- [x] Implement the additional uploads-playlist/pagination/batching instructions.
- [x] Add `/api/videos` as an alias for the paginated cached catalog.
- [x] Create/update this checklist; canonical filename is `task.md`.

## Phase 1 — Architecture and data

- [x] Next.js 16 App Router, React, strict TypeScript, Tailwind, reusable shadcn-style Button and accessible Radix Dialog.
- [x] Framer Motion and GSAP with reduced-motion support.
- [x] MongoDB connection pooling, Mongoose models, unique video IDs, indexes.
- [x] Separate YouTube records, editorial metadata, and first-party personal data.
- [x] Models for users, stories, editorial metadata, authors, artists, characters, genres, series, playlists, personal records, sync logs, settings, and contact reports.
- [x] Include **90 real reference entries**, source links, and no invented per-video metrics.
- [x] Store reference thumbnails locally; no audio/video downloads.
- [x] Server-only YouTube API client with daily request budget.
- [x] Discover uploads playlist, complete pagination, video batches of 50.
- [x] Map titles, descriptions, dates, durations, thumbnails, available metrics, embedding status.
- [x] Public playlists with original ordering.
- [x] Full/incremental sync, database caching, stale-record cleanup, removed-video handling.
- [x] Manual admin sync, synchronization lock, success/error logs.
- [x] Secured cron endpoint and configurable sync interval.
- [x] Honest unavailable metrics, sync timestamps, dated channel snapshot.
- [ ] Configure `YOUTUBE_API_KEY` and complete the first full archive sync.
- [ ] Configure `MONGODB_URI` and verify real persistence/indexes/cleanup.

## Phase 2 — Public experience

- [x] Cinematic midnight-library design, original mansion art, bilingual typography.
- [x] Sidebar, header search, notifications, theme control, account entry, mobile navigation.
- [x] Dark/light themes, keyboard focus, loading skeletons, error/not-found pages.
- [x] Hero story with user-supplied tagline.
- [x] Recent reference releases, curated picks, genres, authors, time-based discovery.
- [x] Continue-listening shelf for consented progress.
- [x] Recommendations from explicitly selected interests.
- [x] Official creator links and independent fan-project attribution.
- [x] Separate most-viewed/most-liked home shelves, displayed only when real metrics are available.
- [x] Distinct GMT Originals, special-episode, and GMT Shorts shelves based on explicit source-title labels.
- [ ] Complete accessibility audit beyond current keyboard/responsive checks.

## Phase 3 — Discovery and reference pages

- [x] Explorer grid/list views and pagination.
- [x] Bengali, English, common transliteration aliases, debounced search.
- [x] Global search suggestions and recent searches.
- [x] Genre, author, artist, character, series, year, episode, duration, format filters.
- [x] View/like thresholds and personal completion/favorite filters.
- [x] Latest/oldest, views/likes/comments, alphabetical, duration sorting.
- [x] All 16 genre routes and descriptions without fabricated classifications.
- [x] Author/artist/character directory/detail routes and series routes.
- [x] Source-backed biography/portrait publishing support; no invented profiles.
- [x] Mood/time discovery and preference-aware Surprise Me.
- [x] Basic clickable author/character/genre story-universe view.
- [x] Release calendar using known past dates only.
- [ ] Expand universe graph with verified series connections.
- [ ] Show upcoming releases when official announcements exist.
- [ ] Review literary metadata across the complete synchronized archive.

## Phase 4 — Story pages and playback

- [x] Detail pages with source titles, credits, genres, dates, duration, original links.
- [x] Original descriptions and source-backed editorial synopsis support.
- [x] Official YouTube IFrame API and visible persistent video dock.
- [x] Play/pause, seek, speed, volume, fullscreen, native controls/captions.
- [x] Queue, previous/next, removal, drag reordering, accessible move controls.
- [x] Consent-based progress saving and resume.
- [x] Embedding/error fallback links to original YouTube videos.
- [x] Favorites, Watch Later, playlists, completion, sharing.
- [x] Related stories and ordered chapters when curated series metadata exists.
- [x] Public comments API with attribution and unavailable/error states.
- [ ] Verify real IFrame playback/captions/resume on desktop and mobile.
- [ ] Verify live public comments after API configuration.

## Phase 5 — Personal library and authentication

- [x] Guest library persisted with Zustand/local storage.
- [x] Conditional Clerk provider, Google/email sign-in entry, account controls.
- [x] Authenticated library APIs and revision conflict detection.
- [x] Favorites, Watch Later, history, completed/unfinished filters.
- [x] Playlist create/edit/delete, add/remove, duplicate, reorder.
- [x] Public/private playlist settings and server ownership/access boundaries.
- [x] Private notes, star ratings, timed bookmarks.
- [x] Listening goals, explicit interests, save-author/artist actions.
- [x] Recent listening timeline and known-release calendar.
- [x] JSON library export and device/cloud library deletion operations.
- [x] Activity consent and in-app notification preferences.
- [x] In-app new-catalog-item notifications.
- [ ] Optional browser push subscriptions and delivery.
- [x] Favorite-playlist support with browser-tested persistence.
- [x] Harden/test account switching and guest-to-cloud merge behavior, including private-data isolation and newer remote deletions.
- [ ] Verify public share links across devices against a real database.
- [ ] Verify live Google/email sign-in and cross-device sync after configuration.

## Phase 6 — Statistics and administration

- [x] Recharts rankings using available official metrics only.
- [x] Dated channel snapshot, website catalog totals, unavailable states.
- [x] Top viewed/liked/commented controls.
- [x] Protected `/admin` and server-side administrator checks.
- [x] Editorial review/correction, draft/publish, verified-source URL validation.
- [x] Author/artist/character/genre/series/announcement CRUD APIs and forms.
- [x] Featured story, homepage announcement, site settings, sync interval controls.
- [x] API budget, sync history, full/incremental refresh.
- [x] Clerk user/role management API and UI.
- [x] Contact/correction/removal/privacy intake and admin report-status updates.
- [ ] Exercise successful admin CRUD against configured services.
- [ ] Verify every public resource type reflects editable admin fields consistently.
- [ ] Optional creator-only YouTube Analytics with channel-owner OAuth.

## Phase 7 — Security, SEO, PWA, legal

- [x] Zod validation, same-origin checks, server-only secrets, rate limits/quotas.
- [x] Test library ownership, revision conflicts, and scoped deletion.
- [x] Test unauthenticated admin denial and foreign-origin mutation rejection.
- [x] Lazy images, local fonts/thumbnails, pagination, compact global catalog payload.
- [x] Metadata, canonical links, Open Graph, sitemap, robots, structured data.
- [x] PWA manifest and install icons.
- [x] Offline fallback for local notes/static assets; no YouTube media caching.
- [x] About/contact/privacy/terms, copyright and YouTube/Google policy links.
- [x] Fan-project attribution until creator authorization.
- [x] Production security headers.
- [ ] Review service-worker retention with the production deployment.
- [ ] Production legal review and approved branding permissions.

## Phase 8 — Documentation and handoff

- [x] `.env.example` without secrets.
- [x] Initial sync script and Vercel cron configuration.
- [x] Unit/integration tests for discovery, metadata, pagination/batching, quotas, validation, ownership, conflicts, deletion.
- [x] Browser tests for thumbnails, search/filters, saved notes/favorites, playlists, consent/export, admin restrictions, mobile layout.
- [x] README: architecture, YouTube/Clerk/MongoDB setup, sync, Vercel deployment.
- [x] Explicit documentation of current limitations and optional unfinished features.
- [x] Final TypeScript/build, 38 unit/integration tests, and 12 browser tests pass; update this tracker with the results.
- [ ] Deploy to Vercel after project/environment configuration.

## Future additions

Add new requests here before implementation, including an acceptance check. Move them into a phase when work starts.

- [ ] Obtain creator authorization and approved original logo/portrait assets.
- [ ] Expand the source-reviewed literary encyclopedia across the full archive.
- [ ] Broaden Bengali transliteration aliases with reviewed examples.
- [ ] Alert the operator about failed syncs and low API budgets.
- [ ] Optional creator-only analytics after explicit channel-owner authorization.
- [ ] Optional push after deployment-origin/VAPID configuration.

## Latest verification details

- `npm test`: 5 test files, **38 tests passed**.
- `npm run test:e2e`: **12 tests passed** in desktop/mobile Chrome.
- `npm run build`: passed, including strict TypeScript compilation.
- `npm run sync`: verified the explicit missing-key response; the actual full sync awaits `YOUTUBE_API_KEY` and `MONGODB_URI`.
- `.env.local` is prepared with empty credential fields; no secrets are included.
- Setup and deployment instructions: [README.md](README.md).
- Source artwork and licenses: documented in the README and `public/fonts/licenses/`.

Remaining unchecked items are intentional configuration, live-service verification, editorial expansion, optional features, or production review. They are not claimed as complete.

## Circular loader addition — 14 December 2026

- [x] Use the matching higher-resolution original portrait from the official channel.
- [x] Add reusable `BrandLoader` in extra-small, small, medium, and large sizes.
- [x] Connect page transitions, chart loading, comment fetching, and admin sync busy states.
- [x] Verify portrait loading, ring rotation, stationary image, screen-reader status, and reduced-motion behavior in Chrome.
- [x] Inspect desktop/mobile loader previews.
- [x] Strict TypeScript check passes.
- [x] Production build passes after circular-loader integration.

## Navigation, header and GitHub — 14 December 2026

- [x] Keep the current page visible during navigation and center a 72 px portrait with an animated gold ring.
- [x] Verify the loader’s size, center position and dismissal during slow desktop and mobile navigation.
- [x] Use the approved Bengali tagline in the header and check its exact text in Chrome.
- [x] Create the private GitHub repository under `praharaj03`.
- [x] Push the project to `main` and verify the remote commit.
- [x] Fix the stretched loader portrait on `/stories`. Verify the image itself is a 58 px circle centered inside the 72 px ring on desktop and mobile.
- [x] Verify the service worker replaces stale cached stylesheets when the site is online.

## Search engine optimization

- [x] Add public-page descriptions and sharing cards, and align story ID aliases and structured data with the canonical story URL.
- [x] Include public stories, series, genres, profiles and official playlists in the sitemap. Mark internal searches and personal pages as noindex.
- [x] Fix three Bengali story URLs that returned 404 and add a regression check.
- [x] Verify all 184 current sitemap URLs against the local production build for HTTP 200, self-referencing canonicals and indexability.
- [ ] Verify the public production domain in Google Search Console and submit its sitemap after deployment.
