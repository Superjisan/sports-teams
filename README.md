# Sports Teams

Name every NFL and NBA team from its logo.  Each game shuffles one league's teams (32 NFL, 30 NBA) and tracks how many you identify.  Switch between **NFL** and **NBA**, and between **Play** and **Study** modes; each league keeps its own saved progress.

An answer counts if it names the team's area, its team name, both, or a common nickname: "New England", "Patriots", "New England Patriots" and "Pats" all work.  Where two teams in a league share an area (the Giants and Jets, the Rams and Chargers, the Lakers and Clippers), the area alone is not enough.  Nicknames live in `js/quiz.js`.

## Run locally

After cloning, run `bun run logos` once while online to fetch the logos that are not in the repository (see below).  Then run `bun start` and open `http://localhost:8000`.  Set `PORT` to use a different port.  A local server works without internet access, including on the first visit.  On an HTTPS host, open the quiz and wait for **Ready to play offline** to cache the page and its logos in the browser.

## Logos

Each team's logo is the infobox image of its English Wikipedia article.  The repository holds only the logos marked public domain.  The rest are marked fair use and listed in `.gitignore`, so `bun run logos` downloads them into `logos/` instead.  The script skips files that already exist; to refresh one, delete it and run the script again.  The script stops with an error if a team's article is missing or has no image, which is also how a renamed or relocated team shows up.

Team logos are trademarks of their teams and leagues.  Most are marked fair use on Wikipedia, a license that covers Wikipedia's own use and does not carry over.  `logos/SOURCES.md` lists each file's source page and license.

## Tests

Run `bun test` from the repository root.
