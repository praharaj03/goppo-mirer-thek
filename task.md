# Goppo Mir-er Thek — Task checklist

Updated: **15 December 2026** (Asia/Kolkata).

This is the main tracker for the original brief and future requests. A checked implementation has passed appropriate code checks; external services have separate live-verification tasks below.

## Production expansion · 14 December 2026

Keep fan identity, navigation, artwork, typography, player, rain and nonce CSP. Use isolated local builds and mocks. No deployment or production data changes.

- [x] Baseline — typecheck, 63 tests, build and 6 Playwright checks passed. Home at 1440 and 390 px saved under `tmp/base*.png`. Uncompressed HTML bytes for home, stories, settings and story/cMy63zEbB_s were 188446, 187722, 126449 and 139469.
- [x] Phase 1 local checks for route payloads, pagination, caching, lease ownership, quota and revision guards.
- [ ] Validate full-archive reconciliation, retention and multi-device transactions on staging.
- [x] Phase 2 local checks for player controls, route transitions, mobile sizing, drawer focus and offline behavior.
- [ ] Verify playback on physical devices and reconcile original visual differences with the latest shared design.
- [x] Phase 3 local Finder, recommendations, literary graph and mobile timeline tests.
- [ ] Verify a configured embedding service with approved summaries.
- [x] Phase 4 local checks for Midnight, sleep timer, series, consent and Wrapped calculation.
- [ ] Verify real audio, background suspension, lock-screen controls, sharing and synchronized deletion.
- [x] Phase 5 mocked checks for moderation conflicts, permissions, privacy, delivery claims and stale shelf projections.
- [ ] Exercise live community, role, dashboard, audit, webhook, extra channel and Web Push workflows in staging.
- [x] Phase 6 local type, lint, tests, production build, SEO, performance measurements and documentation.
- [ ] Verify GitHub Actions, database recovery, credential rotation, deployed behavior and sustained mobile performance.

Local checks are separate from production acceptance. Older entries describe previous work only.

Phase 1 checks passed locally with 65 tests, typecheck, build and 6 Playwright checks. Archive and replica-set behavior still need staging. The homepage grew by 7,313 bytes on the small sample. Reduce shelf payloads next. Concurrent dock CSS and controls changed the screenshot baseline.

Phase 2 checks passed in an isolated build with 65 tests and 7 Playwright checks, including ten player widths. The earlier shared build lost a JS chunk during concurrent builds. External edits removed route tabs and changed the dock, so visual parity is unresolved.

Phase 3 · 15 December — typecheck, 72 tests, production build and 4 browser checks passed. External embeddings were not configured. Latest-story hero, network indicator and collapsed player from other workspace work changed the previous visual baseline.

Phase 4 · 15 December — typecheck, 76 tests, build and 5 browser checks passed. Real device audio, background timers and signed-in session sync remain unverified.

Phase 5 · 15 December — typecheck, 87 tests, isolated build and 6 targeted browser checks passed. The timer now waits for hydration. The concurrent branding update changed the logo.

Phase 6 · 15 December — typecheck, lint, production build and 89 tests passed following the UTC schedule correction. The production browser suite passed 44 checks and skipped one that needs Clerk. Both current hero baselines passed a repeat comparison. A local dependency audit found zero known vulnerabilities. Two optimized homepage checks scored 88 and 93 on mobile and 100 on desktop. Mobile still varies below target.

See [evidence and remaining gates](docs/verification.md), [operations](docs/operations.md) and [changed files](docs/changes.md). Rotate the historical Clerk secret before enabling live services. No production rollout or database migration was performed for this expansion.

## Current verification

- [x] Strict TypeScript check passes: `npm run typecheck`.
- [x] **51 unit/integration tests pass**: `npm test`.
- [x] **23 browser tests pass**: `npm run test:e2e`.
- [x] Final production build passes after the latest implementation changes.
- [x] Rerun production build after the latest changes.
- [x] Inspect desktop/mobile screenshots; reference thumbnails now load locally.
- [x] Fix private notes not appearing after a page reload.
- [x] Verify live YouTube playback, elapsed time, expand, minimize and pause in desktop Chrome.
- [ ] Verify Clerk sign-in and cross-device library persistence.

Integration tests mock YouTube/database boundaries. Browser tests cover public routes, guest sign-in prompts, sharing, mobile controls, consent, API access boundaries and playback using a mocked YouTube IFrame API. Store tests cover signed-in likes, playlists, notes and progress. A separate Chrome check verified live on-site playback. The live archive sync verified MongoDB persistence. Clerk account creation and cross-device library behavior remain unverified.

## Channel updates and listening controls — 14 December 2026

- [x] Check the latest 50 public uploads at most once every five minutes while GMT is active. Open pages check for changes every two minutes and on return or reconnect. Keep the scheduled archive sync for playlists and older videos. A browser test confirmed that the same video continues playing through a catalog refresh.
- [x] Verify a refresh against the live GMT database. The check updated 50 recent records among 1,803 available uploads.
- [x] Add Share and Listen on YouTube for desktop and phone. Player links to regular videos include the elapsed time.
- [x] Require GMT login for likes, library changes, notes, data export and deletion. Likes save to private GMT Favorites. Listening history also requires consent.
- [x] Enable the embedded player's [Settings → Quality](https://support.google.com/youtube/answer/91449) control where available. YouTube chooses available resolutions.
- [x] Keep podcast audio buffered while expanding video. Check rapid switches, pause and resume, and fractional paused positions against a live episode in Chrome.
- [x] Use device buttons for phone volume and keep the desktop WakeSlider. Mobile browsers cannot reliably report hardware volume to the page.
- [ ] Verify phone controls on physical iOS and Android devices. Browser tests use touch emulation.

## Archive, credits and playback — 14 December 2026

- [x] Trust only the project path in the current user’s Git safe directory list and verify ordinary Git status works.
- [x] Connect to the dedicated GMT database and complete a full sync of 1,803 available uploads and 70 playlists. The channel counter reported 1,805 uploads. The original sync identified 383 regular videos.
- [x] Parse author, cast, narration and chorus credits in YouTube descriptions. Count each credited upload once per person, including each writer in a collection. Exclude trailers, standalone music and behind-the-scenes uploads. Parts and complete editions have separate video IDs and count separately.
- [x] Compare directory totals against story filters for every author and artist. The archive has 273 uploads with cast credits, including 263 credited to Mir Afsar Ali. Automated extraction may miss inconsistent or absent credits.
- [x] Remove the floating mini-player. Use [GMT podcast audio](https://feeds.acast.com/public/shows/6aeff31d36841fe014cea4af) for 30 matching episodes. Maximize to play video at the current elapsed time. Minimize to return to audio. Edits and ad timing can differ between editions. YouTube-only videos play inline.
- [x] Add a distinct illustrated symbol for each of the 16 genres and animate it on hover and keyboard focus. Honor reduced motion.

## Rain sound and local profile portraits — 14 December 2026

- [x] Add an optional rain track in the player. The cloud button opens a switch and an independent WakeSlider. Rain starts off, follows story playback, and fades when paused. The browser generates the audio locally.
- [x] Check the rain controls in desktop and mobile Chrome, including volume, pause, resume and disabling the effect. Verify live playback of a story.
- [x] Resolve short credits to full names using GMT episode credits, including [Inak](https://www.youtube.com/watch?v=m9s3-4fbOpQ), [Debi](https://www.youtube.com/watch?v=89s6_9mOLEI) and [Prabalpanjar](https://www.youtube.com/watch?v=aVqssvdo0JY). Merge Mir and Mir Afsar Ali in the directory, story filters and followed profiles. Redirect the old profile link.
- [x] Store 40 individual portrait files under `public/images/people/` for 25 authors and 15 voice artists. Record source pages and display positions in `src/data/portraits.json`. Mir uses the existing GMT portrait. Taradas uses an archival childhood photo with his father.
- [x] Display portraits on the homepage, directory cards, profile headers and story credits. Check local file coverage and display in Chrome.
- [ ] Find confirmed portraits for Tathagata Banerjee, Charu Bandopadhyay, Suparna Chatterjee, Kabikankan Mukundaram and Tamoghna Naskar.
- [ ] Find confirmed portraits for Rituparna Mondal, Shovan Kamila, Rounak Chakraborty, Aikayan Chatterjee, Dibyendu Dutta, Maitrayee Dey, Dipankar Chakraborty, Argha Malya Maity, Kausik Ganguly and Sagnik Basu.
- [ ] Review image permissions and attribution before public release. Source links are recorded for the downloaded images.

## Video catalog

- [x] Keep only regular videos across discovery, playlists, playback and release alerts. Remove the other channel sections and their admin controls.
- [x] Preserve active playback while navigating and keep autoplay in the selected order.

## GMT interface update — 14 December 2026

- [x] Rebuild the responsive sidebar, top search, cinematic hero, story rows, genre cards and fixed player. Use Tiro Bangla, Hind Siliguri and Inter.
- [x] Replace the letter badge with the circular loader portrait in the sidebar and account form.
- [x] Replace Clerk’s stock sign-in, registration and account controls with GMT forms, an account menu, name editing and sign-out. Use Clerk for authentication and session handling.
- [x] Inspect sign-in and registration on desktop and phone sizes. Check email code and recovery screens without sending credentials.
- [x] Add the supplied React Bits WakeSlider with gold bars, pointer and keyboard controls, reduced motion and a device-volume hint on touchscreens.
- [x] Keep listening and video enlargement inside GMT. YouTube uploads use a visible embedded player with GMT transport controls. [YouTube’s player requirements](https://developers.google.com/youtube/terms/required-minimum-functionality) apply.
- [x] Support static artwork in the dock for directly hosted media. Use authorized files named `public/media/<video-id>.mp3` or `public/media/<video-id>.mp4`. Video files can expand in place. No direct story media is bundled. A silent audio fixture in the production build verified playback, pause and volume with a static thumbnail and no iframe.
- [x] Rank “Most popular” by YouTube view count and “Most recent” by YouTube publication time. Exclude missing statistics and keep curated suggestions separate.
- [x] Verify live view counts and publication times using the [official channel feed](https://www.youtube.com/feeds/videos.xml?channel_id=UCkvRE7QapbwT97rFj40u1Dw). The feed covers recent uploads only and refreshes every 30 minutes. Its rating count is never presented as likes.
- [x] Run a full archive sync for channel rankings and available like counts.
- [ ] Verify Google OAuth, email delivery, password recovery and signed-in profile changes with a real test account.

## Project identity and user additions

- [x] Use the supplied Mir portrait in a circular loading indicator: stationary portrait, rotating antique-gold ring, accessible loading status, and reduced-motion support.
- [x] Read the full brief and inspect the initially empty workspace.
- [x] Use channel ID `UCkvRE7QapbwT97rFj40u1Dw` and handle `@realmir`.
- [x] Use the supplied tagline: **কিছু ভয়, কিছু রহস্য, কিছু হাসি, কিছু প্রেম — গপ্পো মীরের ঠেক।**
- [x] Include supplied official YouTube, Facebook, and Instagram links.
- [x] Download and use the supplied GMT cover intact on Home and About.
- [x] Apply the latest palette with `#121212` background, `#080808` sidebar, `#181818` cards, `#282828` hover, `#D4AF37` accent, white text and `#B3B3B3` secondary text.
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
- [x] Verify the YouTube Data API key and complete the first archive sync.
- [x] Configure MongoDB and verify persisted uploads, playlists and the unique video ID index.
- [ ] Verify stale record cleanup during a subsequent sync.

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
- [x] Distinct GMT Originals and special-episode shelves based on explicit source-title labels.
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
- [x] Official YouTube IFrame API, inline video and a persistent control bar.
- [x] GMT play/pause, seek, speed, animated volume control and fullscreen.
- [x] Queue, previous/next, removal, drag reordering, accessible move controls.
- [x] Consent-based progress saving and resume.
- [x] Embedding/error fallback links to original YouTube videos.
- [x] Favorites, Watch Later, playlists, completion, sharing.
- [x] Related stories and ordered chapters when curated series metadata exists.
- [x] Public comments API with attribution and unavailable/error states.
- [ ] Verify real IFrame playback/captions/resume on desktop and mobile.
- [ ] Verify live public comments after API configuration.

## Phase 5 — Personal library and authentication

- [x] Sign-in required for library changes. Browser preferences remain available to guests.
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
- [x] Deploy to Vercel. Verified that [gmt-orginals.vercel.app](https://gmt-orginals.vercel.app/) serves the project homepage with HTTP 200.

## Future additions

Add new requests here before implementation, including an acceptance check. Move them into a phase when work starts.

- [ ] Obtain creator authorization and approved original logo/portrait assets.
- [ ] Expand the source-reviewed literary encyclopedia across the full archive.
- [ ] Broaden Bengali transliteration aliases with reviewed examples.
- [ ] Alert the operator about failed syncs and low API budgets.
- [ ] Optional creator-only analytics after explicit channel-owner authorization.
- [ ] Optional push after deployment-origin/VAPID configuration.

## Latest verification details

- `npm test`: 9 test files, **51 tests passed**.
- `npm run test:e2e`: **23 tests passed** in desktop/mobile Chrome.
- `npm run build`: passed, including strict TypeScript compilation.
- `npm run sync` completed with 1,803 public uploads and 70 playlists.
- [x] Prepare the Git-ignored `.env.local` fields for Clerk Development and remove the production publishable key from the local setup.
- [x] Confirm localhost:3000 uses Clerk Development keys and loads Clerk JS, the sign-in dialog and the dedicated sign-in page.
- [x] Include the first and last names required by Clerk during registration. Verify TypeScript, dialog navigation and the intercepted sign-in and registration requests on mobile.
- [ ] Complete a local sign-in with a test account and confirm the session survives a refresh.
- [ ] Rotate the exposed production secret in Clerk and verify sign-in on the deployment.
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
- [x] Keep the approved Bengali tagline on the homepage and check its exact text in Chrome.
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
