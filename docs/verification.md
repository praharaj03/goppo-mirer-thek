# GMT verification and security review

15 December 2026 · Independent fan library · Local release candidate

## Measured changes

The same Windows test harness requested HTML from local Next.js production builds without Clerk, MongoDB or YouTube credentials. Both builds could access public feeds and artwork. Byte counts are decoded response bodies, before transfer compression. They exclude images, CSS, JavaScript and later API calls.

| Route | Original bytes | Final bytes | Reduction |
| --- | ---: | ---: | ---: |
| Home | 188,446 | 145,871 | 22.6% |
| /stories | 187,722 | 129,416 | 31.1% |
| /settings | 126,449 | 44,453 | 64.8% |
| /story/cMy63zEbB_s | 139,469 | 63,581 | 54.4% |

The layout sends zero story objects. Discovery uses 24 results per page, ordered queue IDs and bounded lookups. The server shares a 60-second public catalog promise per process, and Next caches public profile queries. Filtering still scans the in-memory catalog. Some directories and library routes still use the full compact set. Measure against a full staging database before setting capacity targets. No user library or staff response goes into this shared cache.

### Lighthouse

Local Chrome with Lighthouse 13, mobile simulation and desktop preset, against the production homepage. The last two runs used the same front-end build. The final scheduling correction only affects server-side sync decisions.

| Run | Performance | Accessibility | LCP | Blocking time | CLS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before responsive artwork, mobile | 54 | 96 | 18.7 s | 910 ms | 0 |
| Before responsive artwork, desktop | 81 | 96 | 3.4 s | 0 ms | 0.001 |
| Responsive artwork, mobile | 61 | 100 | 6.1 s | 670 ms | 0 |
| Responsive artwork, desktop | 100 | 100 | 0.7 s | 20 ms | 0 |
| Optimized logo and empty shell catalog, mobile | 93 | 100 | 3.0 s | 130 ms | 0.01 |
| Repeat, mobile | 88 | 100 | 3.8 s | 50 ms | 0.01 |
| Optimized logo and empty shell catalog, desktop | 100 | 100 | 0.7 s | 0 ms | 0.001 |
| Repeat, desktop | 100 | 100 | 0.7 s | 0 ms | 0 |

Desktop exceeded 90 in both final checks. Mobile did not consistently exceed 90. The original and optimized measurements include concurrent changes to the branding assets and different cache states.

The original checkout had no Lighthouse baseline. The earlier Lighthouse run was made during this expansion before responsive image delivery. The original hero PNG transferred 2,777,619 bytes. A subsequent mobile run used a 750-pixel derivative at 53,121 bytes. Next optimizes the allowlisted Blob images and logo. YouTube thumbnails stay at the provider. Two directly declared unused animation dependencies were removed. The existing motion package supplies its matching runtime. The local CSS font families and language subsets remain intact.

These single-page lab results vary with feed content, remote asset caching and machine load. No field INP data or sitewide WCAG conformance claim is available. Repeat Lighthouse on a representative deployment and profile long tasks and font delivery on low-end phones.

## Test evidence

- Baseline passed type checking, 63 tests, a production build and 6 browser checks. Phase-by-phase evidence is in [task.md](../task.md).
- Final local static checks passed with TypeScript and the configured Biome rules. The lockfile passed an offline clean-install dry run. The npm audit reported zero known vulnerabilities. CI itself has not been run on GitHub.
- 89 Vitest tests passed across 18 files, including mocked database and provider workflows. The isolated production build passed. Chrome passed 44 browser checks and skipped the Clerk account test when keys were absent. Browser tests use controlled media adapters where applicable.
- Desktop 1440 × 844 and mobile 390 × 844 captured no broken images. Original and final homepage comparisons at a per-channel difference above 10 changed 606,529 and 178,098 pixels respectively. Other workspace changes after commit `78a426d` replaced the hero selection, sidebar logo, network status, idle dock and channel navigation. The comparison includes that work and the live release feed. Original visual parity is unresolved. The current hero follows the latest story, so the legacy assertion for a fixed title now compares hero and latest shelf links.
- Two Windows hero snapshots passed on a separate comparison run. They establish a baseline for the current workspace design. Run the optional comparison on Windows with the same release data by setting `GMT_VISUAL=1` and running `npm run test:e2e -- tests/e2e/expansion.spec.ts`. Inspect diffs when a new release changes the hero. CI runs responsive layout assertions without the Windows pixel baselines.

## Security findings and controls

**Rotate the previously exposed Clerk production secret before live use.** An earlier tracker revision contained a credential. Revoke it in Clerk, issue a replacement, update the protected runtime and local development settings separately, restart affected services and review account activity and access logs. Check other copies, repository history, build artifacts and shared logs for exposure. Rotate any additional affected keys at the provider. Removing text from the current tree does not invalidate it. No production secret was used or printed for verification. A limited pattern scan of tracked and new source, Markdown, workflow and sample environment files found zero matches for the checked Clerk, Google, embedded database credentials and private-key patterns. It cannot rule out all secrets. Rotation and history remediation remain operator tasks.

| Area | Controls and remaining checks |
| --- | --- |
| Authorization and object ownership | Private routes derive the owner from Clerk. Staff endpoints verify permissions on each request. Role changes require super administrator permission. Library writes use a revision match. Contributions use authenticated owners. Validate with distinct staging accounts and revoked roles. |
| CSRF, injection and XSS | Origin and fetch-site validation, bounded streamed bodies, Zod schemas and reserved-key rejection cover browser submissions. React renders user text, JSON-LD escapes markup, scripts use a per-document nonce and inline event handlers are blocked. CSS still permits inline styling. |
| Outbound requests and uploads | Push service hosts are restricted. Embeddings and sync webhooks use operator-selected HTTPS URLs with redirects disabled. The image optimizer uses restricted source patterns. Re-encode still uploads into WebP after byte, MIME and pixel checks. Review storage policy and origin configuration on staging. |
| Privacy and caching | API responses use private no-store. The worker caches public offline assets, CSS and fonts. Personal libraries remain in browser storage. Sign out on shared devices. Public discovery requires explicit opt-in. Export omits other voters, reporter IDs, push keys and endpoints. Test removal on two devices and restore procedures. |
| Abuse, accuracy and availability | Database counters limit mutations and AI requests. Shared Finder budgets can be exhausted by competing users. Use host-level throttling for public traffic. Listening samples are client-reported, consented and approximate. Staff insights do not attest to actual viewer counts. |
| Administrative audit | Staff ID, operation, target, state or field summary, timestamps and result are recorded for audited writes. Do not log free text, credentials, upload bytes or device subscriptions. A crash can leave a started entry. Validate log access and operator retention. |
| YouTube and media | The visible embed and original links remain available. Direct playback relies on supplied media and matched podcast enclosures. Confirm rights, API cache expiration, authorized media origins and live iframe behavior before launch. |

This review covered the repository and local tests. A live penetration test, legal approval and an independent accessibility audit remain outside these results. Review [YouTube developer policies](https://developers.google.com/youtube/terms/developer-policies), [required functionality](https://developers.google.com/youtube/terms/required-minimum-functionality) and the [OWASP authorization guide](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) before release.

## Release gates

- Verify Clerk account flows and the complete staff permission matrix, MongoDB replica-set transactions, migration report, conflict resolution, backup restore and deletion in staging.
- Verify the entire live channel archive, cache expiry and interruption recovery. The extra channel routes are opt-in and limited to recent provider records. Confirm playlist availability, upcoming metadata, webhooks and VAPID delivery using controlled recipients.
- Test embeddings with authorized summaries and a cost cap. Local ranking and semantic similarity depend on source coverage. Editorial series order is used only for fully ordered sets. Other series use publication order.
- Test real-device autoplay permissions, touch and screen readers, iOS installation and notifications, Android media keys, lock-screen audio, timer suspension, rotation, reduced motion, rain and service worker updates. Review privacy wording and local storage retention.
- Confirm domain, sitemap, Search Console and deployment-specific headers. No production deployment, production database migration, live notification or creator OAuth grant was performed as part of these checks.
