# Goppo Mir-er Thek

A full-stack Bengali story-discovery library for public uploads from [Mir Afsar Ali’s channel](https://www.youtube.com/@realmir), built with Next.js 16, React, TypeScript, MongoDB, Clerk, and the official YouTube APIs.

**কিছু ভয়, কিছু রহস্য, কিছু হাসি, কিছু প্রেম — গপ্পো মীরের ঠেক।**

Independent fan project. It is not an official GMT platform or a creator endorsement.

## December 2026 expansion

Read [Operations, database and API guide](docs/operations.md) and [Verification and security review](docs/verification.md) before enabling cloud features. See the [file inventory](docs/changes.md) for the combined workspace changes. Rotate the previously exposed Clerk secret before connecting production services.

| Route | Purpose |
| --- | --- |
| `/explore`, `/search` | GMT Story Finder with Bengali, Banglish, English and optional embedding similarity |
| `/universe` | Literary connections and accessible timelines based on catalog credits |
| `/midnight` | Night listening, existing rain ambience, sleep timer and authorized audio controls |
| `/wrapped` | Monthly or annual summary from opt-in playback samples |
| `/requests` | Moderated fan suggestions and votes |
| `/admin` | Role-specific review, moderation, audit, availability and aggregate engagement |
| `/settings` | Personalization, release subscriptions, export and deletion |

## Run locally

Requires Node.js 22 or later and npm.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open **http://localhost:3000**. The application runs without credentials using 90 real, sourced reference entries. Guests can browse, play and share stories. Likes save to GMT Favorites. Personal library actions require sign-in. The channel counts supplied by the project owner are labeled as a dated snapshot. Per-video metrics are unavailable until a real API synchronization completes.

The reference selection is not the entire channel archive. No API key is embedded in the source, and no statistics, adaptations, cast biographies, or future release dates are fabricated.

## Configure services

Add credentials only to `.env.local` locally and your hosting environment in production. Never paste secrets into the UI, commit them, or prefix server secrets with `NEXT_PUBLIC_`.

### YouTube Data API v3

1. Create a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Enable **YouTube Data API v3**.
3. Create an API key and restrict it to the YouTube Data API. Use restrictions compatible with server-side requests.
4. Set `YOUTUBE_API_KEY` in `.env.local`.
5. Keep `YOUTUBE_CHANNEL_HANDLE=@realmir`, or omit it to resolve by the verified channel ID.

The approved channel ID is **`UCkvRE7QapbwT97rFj40u1Dw`**. The integration rejects a handle resolving to a different channel. Fetching public videos does not require Mir’s Google account or channel-owner OAuth.

The sync uses `channels.list`, the channel's Videos playlist, complete `playlistItems.list` pagination, `videos.list` batches of at most 50, and paginated `playlists.list`. Public comments load on demand with `commentThreads.list`. It never uses expensive per-video searches to enumerate the archive.

Missing likes, views, or comments remain `null`; hidden subscriber counts remain unavailable. A full sync removes cached data for inaccessible/deleted uploads. API records older than 30 days are excluded from the public catalog and deleted during synchronization.

References: [YouTube API documentation](https://developers.google.com/youtube/v3), [playlist pagination](https://developers.google.com/youtube/v3/docs/playlistItems/list), [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference), [developer policies](https://developers.google.com/youtube/terms/developer-policies).

### MongoDB

1. Create a MongoDB Atlas cluster or use a local MongoDB server.
2. Create a database user limited to the application’s database.
3. Configure network access for your deployment.
4. Set `MONGODB_URI`, for example `mongodb://127.0.0.1:27017/gmt` for a local development database.

Mongoose pools connections and creates declared indexes, including unique YouTube IDs, Clerk user IDs, playlist IDs, and editorial video IDs. Use a dedicated database per development/production environment. Review index creation and network rules before public launch.

YouTube data, editorial records, and personal libraries are stored separately. The user-library document is the authoritative aggregate for personal state; public personal playlists are projected into their own collection with user ownership. Separate first-party record models are provided for future finer-grained analytics and storage. This website does not retrieve private YouTube watch history.

### Channel updates

Active pages check `/api/releases` every two minutes and when the page becomes visible again. With MongoDB and the YouTube API configured, a shared five-minute interval limits checks of the latest 50 uploads. Daily archive sync reconciles older videos and playlists. Only regular videos appear in the catalog, playlists, rankings, and playback queues. Synchronization and the public feed use the channel's Videos playlist. Completed premieres remain available as videos.

### Clerk authentication

1. Create a [Clerk application](https://dashboard.clerk.com/).
2. Enable Google and email sign-in methods in its dashboard. Configure production Google OAuth credentials and allowed application domains as required by Clerk.
3. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.
4. Restart the dev server after changing credentials.

Clerk is enabled only when both keys exist. GMT’s sign-in form uses Clerk for authentication. Next.js `proxy.ts` installs Clerk middleware; every private API independently checks the verified session.

Set **`ADMIN_USER_IDS`** to comma-separated Clerk user IDs for bootstrap super administrators. Only super administrators can grant roles. Server checks read Clerk public metadata on each protected request.

Legacy guest data migrates into the first signed-in account. Different accounts’ private data is isolated, and signing out clears the signed-in local library. On returning to the same account, a newer cloud revision takes precedence. Conflicting writes return `409` instead of overwriting another device; reload after reviewing the conflict message. Continuous realtime collaboration is not implemented.

## First synchronization

Once YouTube and MongoDB are configured:

```powershell
npm run sync
```

For a recent-upload refresh:

```powershell
npm run sync -- --incremental
```

Full sync follows all uploads and public playlists. Incremental sync refreshes up to 150 recent videos. The full job reconciles the archive and official playlists. The CLI loads `.env.local` and disconnects from MongoDB when finished. You can also use the protected full/incremental controls at `/admin`.

Daily full synchronization is important: incremental refresh alone will not refresh old records throughout the archive before the retention limit.

### Scheduled synchronization

`vercel.json` schedules `/api/cron/sync` at 00:00 UTC and `/api/cron/incremental` at 12:00 UTC daily. Generate a secret:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set `CRON_SECRET` to that value in Vercel. The endpoint requires `Authorization: Bearer <CRON_SECRET>` and compares credentials in constant time. Vercel supplies this header for configured cron requests. `SYNC_INTERVAL_HOURS` defaults to 24; the admin setting can override it. To run more frequently, change both the cron schedule and interval, subject to your hosting plan.

`YOUTUBE_DAILY_REQUEST_LIMIT` defaults to 8,000. The daily counter is stored in MongoDB. All YouTube operations used here are list operations; check the Google Cloud quota dashboard for the authoritative allocation and additional usage by other applications. Failed requests also count toward the application’s conservative request budget.

## Main routes and behavior

| Area | Routes |
| --- | --- |
| Discovery | `/`, `/explore`, `/stories`, `/search`, `/latest`, `/trending`, `/surprise` |
| Stories | `/story/[slug]` (video IDs are also accepted), `/series/[slug]` |
| Literary directories | `/genres`, `/genre/[slug]`, `/authors`, `/author/[slug]`, `/artists`, `/artist/[slug]`, `/characters`, `/character/[slug]` |
| Playlists | `/playlists`, `/playlist/[id]` |
| Personal library | `/library`, `/library/history`, `/library/favorites`, `/library/watch-later`, `/library/playlists`, `/library/bookmarks` |
| Account | `/profile`, `/settings` |
| Information | `/statistics`, `/calendar`, `/about`, `/contact`, `/privacy`, `/terms` |
| Administration | `/admin` |

The public explorer combines bilingual/transliterated search with genre, author, artist, character, series, year, episode, duration, format, metric, and listening-state filters. It supports grid/list layouts, sorting, and pagination. Mood discovery and Surprise Me use explicit user preferences rather than inferred demographics.

The video player remains visible during internal navigation, preserves official YouTube controls/advertising/branding, and links to YouTube when embedding fails. No audio extraction, unauthorized background playback, or media download is implemented. The YouTube embed provides its own captions where available. Authorized direct audio supports Media Session controls on compatible devices. Activity tracking requires the user’s “Remember my place” consent; explicit notes, ratings, favorites, and playlists are saved when the user chooses those actions.

## APIs

| Endpoint | Access and purpose |
| --- | --- |
| `GET /api/catalog`, `GET /api/videos` | Public, filtered/paginated cached catalog; `page` and `limit` (max 100) |
| `GET /api/comments/[videoId]` | Public, rate-limited official comments; needs API/database configuration |
| `GET/PUT/DELETE /api/library` | Authenticated owner library; writes require `data` and `revision` |
| `GET /api/playlists/[id]` | Public playlists only; never returns owner IDs or personal notes |
| `POST /api/contact` | Rate-limited correction/removal/privacy/feedback intake; stores messages for the site operator |
| `GET /api/admin` | Admin overview, quota and sync logs |
| `POST /api/admin/sync` | Admin full/incremental sync |
| `PUT /api/admin/editorial` | Admin source-backed editorial draft/publish |
| `/api/admin/resources/[kind]` | Admin GET/PUT/DELETE for profiles, genres, series, announcements |
| `PUT /api/admin/settings` | Admin homepage/site settings |
| `GET/PATCH /api/admin/users` | Super administrator only for Clerk roles |
| `GET/PATCH /api/admin/reports` | Admin contact-report review/status |
| `GET /api/cron/sync` | Secret-authenticated scheduled synchronization |

Mutations validate payloads with Zod, scope personal records to the verified user, and reject foreign origins. Source links accept HTTP(S). Uploaded artwork must belong to the configured GMT Blob store. Service failures return actionable errors without exposing connection strings or keys. There is no demo administrator bypass.

## Storage and privacy

The public GMT artwork store is in Mumbai. Its origin lives in src/lib/images.ts. Use the administrator resource form to upload JPEG, PNG or WebP artwork (up to 4 MiB and 20 megapixels) through POST /api/admin/images. The server checks the administrator, limits requests and re-encodes still images as WebP without metadata. Even drafts upload publicly. Detaching an image removes the reference only. Keep personal or confidential material out of this store.

The server uses the connected project’s BLOB_READ_WRITE_TOKEN. Keep local credentials in ignored .env.local only. Never expose a write token through a public variable. To change providers, copy the public paths to the new origin, migrate stored upload URLs, and replace the upload adapter and allowed origin. Video and playlist artwork uses i.ytimg.com directly. Sync stores video IDs, and the first playlist video supplies its cover.

HTML uses per-request script nonces. Production disallows inline event handlers and dynamic evaluation. Browser developer shortcuts remain available. The browser remains under visitor control. Keep private data and authorization checks on the server. JSON writes require a matching Origin and limited bodies. The library limit is 2 MiB, and other JSON requests allow 64 KiB.

## GMT release alerts

Enable GMT release notifications in the bell or Settings. A second opt-in enables browser notifications on supported secure devices while the site is open. Unread releases appear on return. The site polls every two minutes with a five-minute shared YouTube refresh interval. Background tabs may be throttled. The bell lists new videos and published site announcements. Closing the bell marks the list as read. Followed-only filtering uses saved authors, artists and series. Background push is a separate optional device registration. See [delivery limits](docs/operations.md#optional-services).

## Editorial review

The reference catalog includes a small set of independently sourced literary associations. Unreviewed uploads are not automatically assigned invented genres or character adaptations. Editors verify classifications against a source. Saving a draft or requesting review keeps published metadata intact. Publish explicitly to change the public catalog. Synchronization refreshes YouTube data without replacing editorial fields.

Biographies/portraits are absent unless a verified, authorized source is provided. The supplied cover is displayed with attribution and is not a claim of creator endorsement. Obtain creator approval and review rights before a public launch.

## Verification

See [local measurements and release checks](docs/verification.md). The two final local Lighthouse runs measured 88–93 on mobile and 100 on desktop. Clean staging verification is still required.

```powershell
npm run typecheck
npm test
npm run lint
npm run test:e2e
npm run build
```

The browser configuration uses the installed Chrome executable on Windows. On another system, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to a Chromium-compatible executable. Browser tests reuse an existing local dev server or start one.

Unit/integration tests cover search, filters, normalization, duration parsing, quotas, full archive pagination/batching, missing metrics, ownership, revision conflicts, scoped deletion, and account-isolated guest migration. These tests mock the external service boundaries. Browser tests exercise guest flows, sign-in prompts, sharing, mobile navigation, and rejected admin/API requests.

Live YouTube synchronization, real IFrame playback, Clerk authentication, cross-device database behavior, and successful admin writes require credentials and network access and must be checked separately. See **[task.md](task.md)** for exact progress, passing checks, and future requests.

## Deploy to Vercel

1. Put this repository in your Git provider and import it into Vercel.
2. Select the Next.js framework and Node.js 22+ runtime. Build: `npm run build`; dependencies: `npm install`.
3. Add production YouTube, MongoDB, Clerk, admin IDs, and cron secret values from `.env.example`.
4. Set `NEXT_PUBLIC_SITE_URL` to the exact production HTTPS origin for canonical URLs and sharing.
5. Configure Clerk production domains/Google sign-in and MongoDB network access.
6. Deploy, then run a full sync from `/admin` or from the CLI using the production database.
7. Verify sign-in, private/public playlist boundaries, admin role denial, contact intake, player visibility, cron logs, and sync freshness.

Sync route handlers allow up to 300 seconds. Your hosting plan must support the required duration; larger archives may need a dedicated worker/queue. The initial CLI sync avoids request-duration limits. Configure monitoring and inspect sync logs before enabling unattended public operation.

## Project structure

```text
src/app/                 App Router pages, metadata, API handlers
src/components/          Public UI, player, library, admin, shared UI
src/lib/                 Database, models, YouTube sync, security, validation, discovery
src/data/catalog.json    Sourced reference entries, without invented metrics
public/fonts/            Self-hosted literary/interface fonts
src/lib/images.ts        Blob artwork and dynamic YouTube thumbnail addresses
public/sw.js             Offline page, fonts, styles and browser notification clicks
scripts/sync.ts          Initial/full/incremental synchronization CLI
tests/                   Unit, mocked integration, and browser tests
task.md                  Ongoing implementation and future-work checklist
```

## Current boundaries

- No credentials are shipped. Cloud sync, Google/email sign-in, live comments, production admin writes, and complete archive enumeration activate after service setup.
- Background push is optional. Creator-only YouTube Analytics is disconnected and requires a separate channel-owner OAuth implementation before use.
- Reference metadata is a sourced selection, not a complete editorial encyclopedia. Expand/review it after synchronization; absent biographies, official playlists, and unavailable metrics have explicit empty states.
- Contact messages are saved to MongoDB for this website’s operator; this application does not email Mir or the GMT team.
- Personal deletion covers library, contributions, votes, reports and push registrations. Clerk accounts and separately submitted contact messages require separate handling.
- The offline page does not display private notes. The service worker caches the offline shell, fonts and styles only.

## Artwork and attribution

- Official story thumbnails: their linked source videos on Mir Afsar Ali’s channel.
- Circular-loader portrait: `public/images/mir-loader-portrait.jpg`, the higher-resolution matching portrait from [the official channel](https://www.youtube.com/@realmir). A CSS gold ring rotates around the stationary, circular portrait; reduced-motion preferences disable rotation.
- GMT cover supplied by the project owner: [original asset](https://assets.pippa.io/shows/cover/1690707086557-994f8f05cc614503ed84386145e4a06d.jpeg).
- Original AI-generated mansion illustration: `public/images/midnight-mansion.png`, generated with the built-in image tool. Prompt: “Cinematic vintage Bengali mystery-book matte painting of an old zamindar mansion in a foggy midnight banyan forest, warm lantern doorway, sepia gold and charcoal palette, dark space on the left for text, no people or lettering.”
- Fonts: Tiro Bangla, Hind Siliguri, Cinzel, Inter, and Noto Serif Bengali from Google Fonts. Preserve the relevant open-font licenses when redistributing font assets.

All underlying stories, recordings, creator branding, and official artwork belong to their respective rights holders.
