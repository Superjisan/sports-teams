# Sports Teams

Name every NFL, NBA, MLB and NHL team from its logo.  Each game shuffles one league's teams (32 NFL, 30 NBA, 30 MLB, 32 NHL) and tracks how many you identify.  Switch between **NFL**, **NBA**, **MLB** and **NHL**, and between **Play** and **Study** modes; each league keeps its own saved progress.

An answer counts if it names the team's area, its team name, both, or a common nickname: "New England", "Patriots", "New England Patriots" and "Pats" all work.  Where two teams in a league share an area (for example the Giants and Jets, the Cubs and White Sox, the Rangers and Islanders), the area alone is not enough.  The Athletics have no city in their name, so "Athletics" and "A's" work, and so do their past and planned homes: Oakland, Sacramento and Las Vegas.  Nicknames live in `js/quiz.js`.

## Run locally

Run `bun start` and open `http://localhost:8000`.  Set `PORT` to use a different port.  A local server works without internet access, including on the first visit.  On an HTTPS host, open the quiz and wait for **Ready to play offline** to cache the page and its logos in the browser.

## Logos

Each team's logo is the infobox image of its English Wikipedia article.  Logos marked public domain are copied into `logos/`.  The rest are marked fair use, so the quiz loads them from Wikimedia (`upload.wikimedia.org`, listed in `js/remote-logos.js`) instead of hosting copies.  The first visit needs Wikimedia to be reachable; after that the service worker keeps them for offline play.  To refresh the list, run `bun run logos` while online.  It rewrites `logos/SOURCES.md` and `js/remote-logos.js`, and downloads any public-domain logo missing from `logos/`.  The script stops with an error if a team's article is missing or has no image, which is also how a renamed or relocated team shows up.

Team logos are trademarks of their teams and leagues.  Most are marked fair use on Wikipedia, a license that covers Wikipedia's own use and does not carry over.  `logos/SOURCES.md` lists each file's source page and license.

## Deploy

The site is static: GitHub Pages serves `main` from the repository root.  `.nojekyll` turns off Jekyll processing.

## Tests

Run `bun test` from the repository root.
