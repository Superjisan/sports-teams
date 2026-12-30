import { expect, test } from "bun:test";
import { join } from "node:path";
import { fullName, isCorrect, leagues, localLogoUrl, logoUrl, shuffled, teams } from "../js/quiz.js";
import { remoteLogos } from "../js/remote-logos.js";

const team = (league, code) => leagues[league].find(other => other.code === code);

test("includes 32 NFL, 30 NBA, 30 MLB and 32 NHL teams with distinct codes and names", () => {
  expect(leagues.nfl).toHaveLength(32);
  expect(leagues.nba).toHaveLength(30);
  expect(leagues.mlb).toHaveLength(30);
  expect(leagues.nhl).toHaveLength(32);
  for (const list of Object.values(leagues)) {
    expect(new Set(list.map(({ code }) => code)).size).toBe(list.length);
    expect(new Set(list.map(({ name }) => name)).size).toBe(list.length);
  }
});

test("every team's logo is either in the repository or on Wikimedia, not both", async () => {
  for (const each of teams) {
    const local = await Bun.file(join(import.meta.dir, "..", localLogoUrl(each))).exists();
    const url = logoUrl(each);
    if (url.startsWith("./")) expect(local).toBe(true);
    else {
      expect(url).toStartWith("https://upload.wikimedia.org/");
      expect(local).toBe(false);
    }
  }
  expect(Object.keys(remoteLogos).every(key => teams.some(each => `${each.league}-${each.code.toLowerCase()}` === key))).toBe(true);
});

test("a game includes each team once without changing the source order", () => {
  const original = [...leagues.nba];
  expect(new Set(shuffled(leagues.nba))).toEqual(new Set(original));
  expect(leagues.nba).toEqual(original);
});

test("accepts the area, the team name, the full name or a nickname", () => {
  const patriots = team("nfl", "NE");
  for (const guess of ["pats", "Patriots", "New England", "  new   england patriots ", "New England Pats"]) {
    expect(isCorrect(guess, patriots)).toBe(true);
  }
  expect(isCorrect("Pat", patriots)).toBe(false);
  expect(isCorrect("Boston", patriots)).toBe(false);
  expect(isCorrect("", patriots)).toBe(false);
});

test("ignores spacing and punctuation", () => {
  expect(isCorrect("trailblazers", team("nba", "POR"))).toBe(true);
  expect(isCorrect("Blazers", team("nba", "POR"))).toBe(true);
  expect(isCorrect("Philadelphia 76 ers", team("nba", "PHI"))).toBe(true);
  expect(isCorrect("t-wolves", team("nba", "MIN"))).toBe(true);
  expect(isCorrect("gmen", team("nfl", "NYG"))).toBe(true);
});

test("a place shared by two teams in a league is not enough on its own", () => {
  expect(isCorrect("Los Angeles", team("nfl", "LAR"))).toBe(false);
  expect(isCorrect("LA", team("nba", "LAL"))).toBe(false);
  expect(isCorrect("New York", team("nfl", "NYJ"))).toBe(false);
  expect(isCorrect("LA Rams", team("nfl", "LAR"))).toBe(true);
  expect(isCorrect("L.A. Lakers", team("nba", "LAL"))).toBe(true);
  expect(isCorrect("NY Giants", team("nfl", "NYG"))).toBe(true);
  expect(isCorrect("New York", team("nba", "NYK"))).toBe(true);
  expect(isCorrect("Lakers", team("nba", "LAL"))).toBe(true);
});

test("an answer only counts for its own league's team", () => {
  expect(isCorrect("Bucs", team("nba", "MIL"))).toBe(false);
  expect(isCorrect("Bucks", team("nba", "MIL"))).toBe(true);
  expect(isCorrect("Bucs", team("nfl", "TB"))).toBe(true);
});

test("the Athletics count by name or by any past or planned home", () => {
  const athletics = team("mlb", "ATH");
  expect(fullName(athletics)).toBe("Athletics");
  for (const guess of ["Athletics", "A's", "As", "Oakland", "Oakland A's", "Sacramento Athletics", "Las Vegas", "las vegas athletics"]) {
    expect(isCorrect(guess, athletics)).toBe(true);
  }
  expect(isCorrect("Athletic", athletics)).toBe(false);
});

test("accents and St. are matched loosely", () => {
  for (const guess of ["St Louis Blues", "St. Louis", "Saint Louis", "Blues"]) {
    expect(isCorrect(guess, team("nhl", "STL"))).toBe(true);
  }
  for (const guess of ["Montreal", "Montréal Canadiens", "Habs"]) {
    expect(isCorrect(guess, team("nhl", "MTL"))).toBe(true);
  }
  expect(isCorrect("Las Vegas", team("nhl", "VGK"))).toBe(true);
  expect(isCorrect("Vegas Knights", team("nhl", "VGK"))).toBe(true);
});

test("MLB and NHL shared places need the team name", () => {
  expect(isCorrect("Chicago", team("mlb", "CHC"))).toBe(false);
  expect(isCorrect("Chicago White Sox", team("mlb", "CHW"))).toBe(true);
  expect(isCorrect("LA", team("mlb", "LAD"))).toBe(false);
  expect(isCorrect("New York", team("nhl", "NYR"))).toBe(false);
  expect(isCorrect("NY Rangers", team("nhl", "NYR"))).toBe(true);
  expect(isCorrect("Chicago", team("nhl", "CHI"))).toBe(true);
});

test("the same nickname works in each league it belongs to", () => {
  expect(isCorrect("Rangers", team("mlb", "TEX"))).toBe(true);
  expect(isCorrect("Rangers", team("nhl", "NYR"))).toBe(true);
  expect(isCorrect("Kings", team("nhl", "LAK"))).toBe(true);
  expect(isCorrect("Kings", team("nba", "SAC"))).toBe(true);
  expect(isCorrect("Cards", team("mlb", "STL"))).toBe(true);
  expect(isCorrect("Bucs", team("mlb", "PIT"))).toBe(true);
});
