# ConceptX Jobs · Résumé match

Double-click **Start ConceptX.cmd** and open [Résumé match](http://127.0.0.1:8371/#matches). Keep the preview window running. The server binds to this computer only and accepts GET and HEAD requests. It has no file upload or job application endpoints.

## Try it

- Click **Try a sample résumé**, upload a résumé or select **Enter details**. The sample uses a fictional data analyst with three years of experience in Bengaluru.
- Check **Match profile**. Correct your target role, city, experience or skills with **Edit**. Remove any irrelevant skills directly from the profile.
- Review matches from the last 30 days, choose a shorter time period or switch to **Newest first**. Under **Preferences** you can change location and work mode or hide jobs that do not state an experience minimum.
- **Why this job?** shows the role, location, experience and skills used to rank the listing. A skill mentioned in the job text may be optional. Verify requirements on the employer site. Select **Apply** to visit the listing and apply manually. Bookmarks are stored in this browser.
- Clear the profile with the **×** beside the filename. Reloading clears it too. Browsing other tabs in ConceptX keeps the profile available until you reload.

## How matching works

The browser reads text PDFs of up to 25 pages, Word DOCX and UTF-8 TXT files, up to 5 MB. It uses PDF.js and fflate served from this site. The file and profile stay in the tab. Scanned or encrypted documents may need a text export or manual entry. The app uses a list of recognized skills, job title families and location aliases. It uses explicit experience or estimates it from overlapping month ranges in work sections, counting each month once. Missing information and unconventional formatting can affect matches.

Role and skill evidence are required for admission to results. Ranking also considers freshness, proximity and experience. A stated minimum above the applicant’s years excludes that listing. Seniority keywords help filter out unsuitable roles. Listings without detected minimums can appear by default. The browser checks the existing feed every minute while the tab is visible and when the tab returns. No employer login, form filler, submission automation or paid API is involved.

## Local development

Node 24 and Python 3.13 were used for development. To set up a fresh checkout, run `npm ci --ignore-scripts --omit=optional`, then `npm start`. Run `npm test` to verify the matcher, UI, server, collector and catalogue refresh behavior.

The public feed carries skill tags from available job descriptions. Some listings have only title and location information. When testing with an older feed on localhost, the optional `python local/index_skills.py` command creates a supplementary file. Leave that file out of public deployments.

For production run `npm run build` to copy the pinned PDF.js and fflate libraries and licenses to `site/lib`. The server is only for development. Production uses static files and the existing aggregate visitor counter.
