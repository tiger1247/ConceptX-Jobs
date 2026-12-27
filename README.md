# ConceptX Jobs

[Open ConceptX Jobs](https://conceptxjobs.pages.dev/) · [Refresh status](https://github.com/tiger1247/ConceptX-Jobs/actions/workflows/catalog.yml)

Find jobs by role, city, country and years of experience. Separate alternative search terms with commas. Filter by work mode, job type and posting date. Use the bookmark to save a listing in your current browser. Open **Companies** to browse the full directory, including boards temporarily unavailable to the collector.

## How it works

- Cloudflare Pages serves the static interface in `site/` with a backup snapshot. Only /api/visits runs a Pages Function. Its D1 database stores one row of aggregate counts and the UTC start date. No personal identifiers are stored by the counter.
- A public GitHub Actions workflow runs the Python collector on a standard Linux runner at minute 17 every three hours UTC. Scheduling is best effort. Only the generated catalogue and a link to the app are published on GitHub Pages. A refresh with fewer than 75 boards returning openings fails before publication. The previous published data stays in place.
- The browser downloads the public index, then filters locally. Preferences and bookmarks use local storage. Clear the site's storage to remove them. External job sites and LinkedIn receive requests when you open their links.
- Recommended order mixes companies, with a preference for India and recent dated openings. Experience is estimated from available qualifications. A lower threshold may belong to a specific skill. Select **Stated experience only** after entering years to exclude listings without a detected minimum. Always verify requirements, dates and availability on the employer's website.
- Coverage is a snapshot, not exhaustive. Some boards return a limited number of recent results. Unavailable boards retain direct careers links. The directory covers 150 companies. No application forms or full job descriptions are republished.

## Run locally

Use Python 3.11 or newer from the repository root.

```sh
python collect.py
python -m http.server 8371 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8371/ in a browser. The interface reads the published catalogue first. For independent hosting, change the catalogue URL in site/app.js and the connect-src policy in site/_headers. The generated site/jobs.json is excluded from Git.

Static preview omits the counter. For a full preview run `wrangler d1 execute conceptxjobs-counts --local --file=schema.sql` then `wrangler pages dev site`. For separate deployments create a free D1 database, change the binding ID in wrangler.toml and hostname in functions/api/visits.js, then initialize with the same SQL using --remote. The schema is safe to rerun. Counts are estimates affected by blocked storage, bots and multiple devices. If free quotas run out the counter hides and job search keeps working.

## Maintenance

To trigger a new snapshot, use Actions → Refresh public vacancies → Run workflow. [GitHub may disable scheduled workflows after 60 days of repository inactivity](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows). Check the update time on the website. Re-enable the workflow from Actions if necessary.

The website interface is deployed separately from routine data updates. After testing changes, refresh the backup copy with python collect.py and publish the site directory to the existing Cloudflare Pages project with an authorized Wrangler CLI.

```sh
wrangler pages deploy site --project-name conceptxjobs --branch main
```

Keep the repository public, use standard hosted runners, and stay on the free static Pages plan. No custom domain is required.

## Credits

Company directory based on [Job Alert](https://github.com/tiger1247/job-alert) and [the upstream company list](https://github.com/perryvegehan/job-alert). Company names and site icons belong to their respective owners and are used for identification only. ConceptX Jobs is independent of these employers. Plus Jakarta Sans and Lucide licenses are included in site/.
