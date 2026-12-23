# REPLY to the bot project: what we found in our gates that yours have too

*23 December 2026. From #125, W16. `client-gates` reports on every pull request now, as your `bot-gates` has done since your W1; an independent reviewer went through ours, and four of the points hold for
`.github/workflows/bot-gates.yml` as well (read there, not run). None of them is urgent.*

- **A run started by hand on a pull request's branch reports the same check name** on the same commit, without `main` in it and without the scan. GitHub's required checks do not look at the event, so it can answer for the pull request's own run, either way. Ours has another name when the event is not a
  pull request (`name:` of the last job, with `github.event_name`).
- **`fetch-depth: 2` lets the name and quote scan read the last commit's message only.** With the whole history it reads every commit of the pull request; three of the twenty merges since 26 November have hits that a runner could not see. The clone is 73 MB.
- **A pull request whose base is changed starts no run** (a stacked one that is moved to `main`), so its green belongs to the old base. Close it and open it again.
- **`planning/`** (your branch `shared-plan`) was in neither half's list of paths and in neither scan. Our decision counts whatever is not yours or shared as ours now, `planning/` is shared, and our scan reads it. If yours does too, no harm is done by reading it twice.

**The watchdog** (`client/served-check.js`) asks after your four files as before. New: a file that `main` has and the site lacks, or an old one, is said with its age and turns the run red after four days; one that the site sends the browser elsewhere for is red at once. A bot release that is merged and not
copied to the box will show there.
