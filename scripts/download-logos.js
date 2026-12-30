import { join } from "node:path";
import { fullName, logoUrl, teams } from "../js/quiz.js";

const root = join(import.meta.dir, "..");
const api = "https://en.wikipedia.org/w/api.php";
const headers = { "User-Agent": "sports-teams-quiz/0.1 (logo download script)" };
const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

async function politeFetch(url) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { headers });
    if (response.status !== 429 || attempt === 5) {
      if (!response.ok) throw new Error(`${response.status} for ${url}`);
      return response;
    }
    const waitSeconds = Number(response.headers.get("retry-after")) || 5 * attempt;
    console.log(`Rate limited, waiting ${waitSeconds}s`);
    await pause(waitSeconds * 1000);
  }
}

async function query(params) {
  const url = `${api}?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...params })}`;
  return (await (await politeFetch(url)).json()).query;
}

const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) },
  (_, index) => list.slice(index * size, index * size + size));
const plain = html => html?.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() ?? "";

const articleImages = new Map();
for (const batch of chunks(teams.map(fullName), 50)) {
  const { pages } = await query({
    titles: batch.join("|"), prop: "pageimages", piprop: "name", pilicense: "any", pilimit: "50",
  });
  for (const page of pages) articleImages.set(page.title, page);
}

const fileInfo = new Map();
const fileNames = [...new Set([...articleImages.values()].map(page => page.pageimage).filter(Boolean))];
for (const batch of chunks(fileNames, 50)) {
  const { pages, normalized = [] } = await query({
    titles: batch.map(name => `File:${name}`).join("|"), prop: "imageinfo",
    iiprop: "url|mime|extmetadata", iiextmetadatafilter: "LicenseShortName",
  });
  const original = new Map(normalized.map(({ from, to }) => [to, from]));
  for (const page of pages) fileInfo.set((original.get(page.title) ?? page.title).replace(/^File:/, ""), page.imageinfo?.[0]);
}

const failures = [];
const rows = [];
for (const team of teams) {
  const title = fullName(team);
  try {
    const page = articleImages.get(title);
    if (!page || page.missing) throw new Error(`no Wikipedia article titled "${title}"`);
    if (!page.pageimage) throw new Error(`article "${title}" has no infobox image`);
    const info = fileInfo.get(page.pageimage) ?? fileInfo.get(page.pageimage.replaceAll("_", " "));
    if (!info) throw new Error(`no file info for ${page.pageimage}`);
    if (info.mime !== "image/svg+xml") throw new Error(`${page.pageimage} is ${info.mime}, not SVG`);

    const destination = Bun.file(join(root, logoUrl(team)));
    if (!(await destination.exists())) {
      await Bun.write(destination, await (await politeFetch(info.url)).arrayBuffer());
      await pause(1000);
    }

    const repository = info.url.includes("/wikipedia/commons/") ? "Commons" : "English Wikipedia";
    const license = plain(info.extmetadata?.LicenseShortName?.value) || "unknown";
    rows.push(`| ${team.league.toUpperCase()} | ${title} | [${page.pageimage}](${info.descriptionurl}) | ${repository} | ${license} |`);
    console.log(`${title}: ${repository}, ${license}`);
  } catch (error) {
    failures.push(`${title}: ${error.message}`);
  }
}

await Bun.write(join(root, "logos/SOURCES.md"), `# Logo sources

Each team's logo is the infobox image of its English Wikipedia article, downloaded by \`bun --use-system-ca scripts/download-logos.js\`.  Team logos are trademarks of their teams and leagues.  Files marked fair use on Wikipedia are licensed for Wikipedia's use, and that license does not carry over to other uses.

| League | Team | File | Repository | License |
|--------|------|------|------------|---------|
${rows.join("\n")}
`);

if (failures.length) {
  console.error(`\n${failures.length} failed:\n${failures.join("\n")}`);
  process.exit(1);
}
console.log(`\nSaved ${rows.length} logos.`);
