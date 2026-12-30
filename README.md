# ConceptX Jobs

[Résumé match](https://conceptxjobs.pages.dev/#matches) reads a PDF, DOCX or TXT résumé in your browser. You can edit your skills and preferences, compare recent matches and apply on the employer’s own website. No résumé data is sent to a server. See [LOCAL.md](LOCAL.md) for the development setup.

[Open ConceptX Jobs](https://conceptxjobs.pages.dev/) · [Refresh status](https://github.com/tiger1247/ConceptX-Jobs/actions/workflows/catalog.yml)

Find jobs by role, city, country and years of experience. Separate alternative search terms with commas. Filter by work mode, job type and posting date. Use the bookmark to save a listing in your current browser. Open **Companies** to browse the full directory, including boards temporarily unavailable to the collector.

## How it works

- Cloudflare Pages serves the static interface in `site/` with a backup snapshot. Only /api/visits runs a Pages Function. Its D1 database stores one row of aggregate counts and the UTC start date. No personal identifiers are stored by the counter.
- A public GitHub Actions workflow runs the Python collector roughly once an hour. GitHub Pages publishes the catalogue, a small version file and a link to the app. If fewer than 75 boards return openings, the previous catalogue stays in place.
- The browser checks the catalogue version every minute while visible and when the tab returns or reconnects. A newer snapshot replaces the displayed results without resetting the active search, filters, sort, saved jobs or expanded result count. Failed checks leave the current list visible. On first load, Cloudflare serves a backup if the primary feed fails.
- Preferences and bookmarks use local storage. Clear the site's storage to remove them. External job sites and LinkedIn receive requests when you open their links.
- Recommended order mixes companies, with a preference for India and recent dated openings. Experience is estimated from available qualifications. A lower threshold may belong to a specific skill. Select **Stated experience only** after entering years to exclude listings without a detected minimum. Always verify requirements, dates and availability on the employer's website.
- Coverage is a snapshot, not exhaustive. Some boards return a limited number of recent results. Unavailable boards retain direct careers links. The directory covers 150 companies. No application forms or full job descriptions are republished.

## Run locally

Use Node 24 and Python 3.11 or newer from the repository root. The local server builds the static document readers on startup.

```sh
npm ci --ignore-scripts --omit=optional
npm start
```

Open http://127.0.0.1:8371/ in a browser. The interface reads the published catalogue first. For independent hosting, change the repository guard and feed URL in the workflow, the catalogue URL in site/app.js and the connect-src policy in site/_headers. The generated site/jobs.json is excluded from Git.

Run the browser logic tests locally with Node 24. They use simulated updates and do not contact the job boards.

```sh
npm test
```

Static preview omits the counter. For a full preview run `wrangler d1 execute conceptxjobs-counts --local --file=schema.sql` then `wrangler pages dev site`. For separate deployments create a free D1 database, change the binding ID in wrangler.toml and hostname in functions/api/visits.js, then initialize with the same SQL using --remote. The schema is safe to rerun. Counts are estimates affected by blocked storage, bots and multiple devices. If free quotas run out the counter hides and job search keeps working.

## Maintenance

The first job publishes the data. After a successful refresh, the second job waits on the GitHub environment named `catalog-hourly` with a **58-minute wait timer**. This [wait does not consume runner minutes](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments#wait-timer). Collection and publication usually take another one to two minutes. A run marked **Waiting** after a successful refresh is normal. The timer job uses only the temporary Actions token to dispatch the next run on main. No external scheduler or personal token is needed.

An hourly cron at minute 17 UTC provides recovery. Automatic attempts skip recent snapshots. To manually publish a fresh snapshot and restart the timer, use Actions → Refresh public vacancies → Run workflow and leave the skip option unchecked. The workflow only runs in the public repository on main. For a full stop, disable the workflow and cancel any waiting runs. [GitHub may delay cron events or disable schedules after 60 days of repository inactivity](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

The website interface is deployed separately from routine data updates. After testing changes, copy the latest verified [catalogue](https://tiger1247.github.io/ConceptX-Jobs/jobs.json) to site/jobs.json or run python collect.py. Publish the site directory to the existing Cloudflare Pages project with an authorized Wrangler CLI.

```sh
npm run build
wrangler pages deploy site --project-name conceptxjobs --branch main
```

Keep the repository public, use standard hosted runners, and stay on the free static Pages plan. No custom domain is required.

## Credits

Company directory based on [Job Alert](https://github.com/tiger1247/job-alert) and [the upstream company list](https://github.com/perryvegehan/job-alert). Company names and site icons belong to their respective owners and are used for identification only. ConceptX Jobs is independent of these employers. Plus Jakarta Sans and Lucide licenses are included in site/.
