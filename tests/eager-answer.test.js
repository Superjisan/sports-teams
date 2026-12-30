import { expect, test } from "bun:test";
import { leagues, logoUrl } from "../js/quiz.js";

class Element extends EventTarget {
  children = [];

  setAttribute() {}
  removeAttribute() {}
  focus() {}

  replaceChildren(...children) {
    this.children = children;
  }

  append(...children) {
    this.children.push(...children);
  }

  insertRow(index) {
    const row = new Element();
    this.children.splice(index, 0, row);
    return row;
  }

  insertCell() {
    const cell = new Element();
    this.append(cell);
    return cell;
  }
}

test("eager answers advance and each league and mode keep their own progress", async () => {
  const elements = new Map();
  const element = selector => {
    if (!elements.has(selector)) elements.set(selector, new Element());
    return elements.get(selector);
  };
  const nflCodes = leagues.nfl.map(({ code }) => code);
  const nbaCodes = leagues.nba.map(({ code }) => code);
  const storage = new Map([
    ["sports-teams:nfl:v1", JSON.stringify({ codes: nflCodes, index: 0, guesses: [], draft: "" })],
    ["sports-teams:nfl-study:v1", JSON.stringify({ studying: false, index: 0, codes: [...nflCodes].reverse() })],
    ["sports-teams:nba:v1", JSON.stringify({ codes: [...nbaCodes].reverse(), index: 0, guesses: [], draft: "" })],
    ["sports-teams:nba-study:v1", JSON.stringify({ studying: false, index: 0, codes: nbaCodes })],
  ]);
  const read = key => JSON.parse(storage.get(key));
  const globals = {
    document: { querySelector: element, createElement: () => new Element() },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  };
  const original = Object.fromEntries(Object.keys(globals).map(key =>
    [key, Object.getOwnPropertyDescriptor(globalThis, key)]
  ));
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }

  try {
    await import("../js/main.js");
    const answer = element("#answer");
    const logo = element("#logo");
    const type = value => {
      answer.value = value;
      answer.dispatchEvent(new Event("input"));
    };
    const click = selector => element(selector).dispatchEvent(new Event("click"));
    const nfl = () => read("sports-teams:nfl:v1");

    expect(logo.src).toBe(logoUrl(leagues.nfl.find(({ code }) => code === "ARI")));
    type("Card");
    logo.dispatchEvent(new Event("load"));
    expect(nfl().index).toBe(0);
    type("Cards");
    expect(nfl().index).toBe(1);
    expect(nfl().guesses).toEqual(["Cards"]);
    expect(element("#round").textContent).toBe("Logo 2 of 32");
    expect(element("#score").textContent).toBe("Score: 1");
    expect(element("#feedback").textContent).toBe("Correct! Arizona Cardinals.");
    expect(element("#score-rows").children[0].children[2].textContent).toBe("Correct");
    expect(answer.value).toBe("");

    logo.dispatchEvent(new Event("load"));
    type("Atlanta F");
    const [suggestion] = element("#answer-suggestions").children;
    expect(suggestion.textContent).toBe("Atlanta Falcons");
    suggestion.dispatchEvent(new Event("click"));
    expect(nfl().index).toBe(2);
    expect(nfl().guesses).toEqual(["Cards", "Atlanta Falcons"]);

    type("Bal");
    click("#study-mode");
    expect(element("#guess-form").hidden).toBe(true);
    expect(element("#score-table").hidden).toBe(true);
    expect(logo.src).toBe(logoUrl(leagues.nfl.find(({ code }) => code === "WAS")));
    expect(element("#study-name").textContent).toBe("");
    click("#study-reveal");
    expect(element("#study-name").textContent).toBe("Washington Commanders");
    click("#study-prev");
    expect(logo.src).toBe(logoUrl(leagues.nfl.find(({ code }) => code === "ARI")));
    click("#study-next");
    click("#study-next");
    expect(read("sports-teams:nfl-study:v1")).toEqual({ studying: true, index: 1, codes: [...nflCodes].reverse() });
    expect(logo.src).toBe(logoUrl(leagues.nfl.find(({ code }) => code === "TEN")));
    logo.dispatchEvent(new Event("load"));
    expect(nfl().guesses).toEqual(["Cards", "Atlanta Falcons"]);

    click("#play-mode");
    expect(element("#guess-form").hidden).toBe(false);
    expect(logo.src).toBe(logoUrl(leagues.nfl.find(({ code }) => code === "BAL")));
    expect(answer.value).toBe("Bal");
    expect(element("#score").textContent).toBe("Score: 2");

    click("#nba-league");
    expect(read("sports-teams:view:v1")).toEqual({ league: "nba", studying: false });
    expect(nfl().draft).toBe("Bal");
    expect(element("#mode-prompt").textContent).toBe("Which NBA team has this logo?");
    expect(element("#round").textContent).toBe("Logo 1 of 30");
    expect(element("#score").textContent).toBe("Score: 0");
    expect(logo.src).toBe(logoUrl(leagues.nba.find(({ code }) => code === "WAS")));
    logo.dispatchEvent(new Event("load"));
    type("Washington");
    const nba = () => read("sports-teams:nba:v1");
    expect(nba().guesses).toEqual(["Washington"]);
    expect(logo.src).toBe(logoUrl(leagues.nba.find(({ code }) => code === "UTA")));
    logo.dispatchEvent(new Event("load"));
    click("#skip");
    expect(element("#feedback").textContent).toBe("Skipped. The answer was Utah Jazz.");
    expect(nba().guesses).toEqual(["Washington", null]);

    click("#study-mode");
    expect(element("#study-reveal").textContent).toBe("Reveal team");
    click("#study-reveal");
    expect(element("#study-name").textContent).toBe("Atlanta Hawks");

    click("#nfl-league");
    expect(element("#study-name").textContent).toBe("");
    expect(logo.src).toBe(logoUrl(leagues.nfl.find(({ code }) => code === "TEN")));

    click("#play-mode");
    expect(element("#round").textContent).toBe("Logo 3 of 32");
    expect(element("#score").textContent).toBe("Score: 2");
    expect(answer.value).toBe("Bal");

    click("#mlb-league");
    expect(read("sports-teams:view:v1")).toEqual({ league: "mlb", studying: false });
    expect(element("#mode-prompt").textContent).toBe("Which MLB team has this logo?");
    expect(element("#round").textContent).toBe("Logo 1 of 30");
    const mlb = () => read("sports-teams:mlb:v1");
    const shownMlb = leagues.mlb.find(team => logoUrl(team) === logo.src);
    expect(shownMlb).toBeDefined();
    logo.dispatchEvent(new Event("load"));
    click("#skip");
    expect(mlb().guesses).toEqual([null]);
    expect(mlb().codes[0]).toBe(shownMlb.code);

    click("#nhl-league");
    expect(element("#mode-prompt").textContent).toBe("Which NHL team has this logo?");
    expect(element("#round").textContent).toBe("Logo 1 of 32");
    expect(element("#score").textContent).toBe("Score: 0");

    click("#mlb-league");
    expect(element("#next").hidden).toBe(false);
    expect(mlb().guesses).toEqual([null]);

    click("#nfl-league");
    expect(element("#round").textContent).toBe("Logo 3 of 32");
    expect(nfl().guesses).toEqual(["Cards", "Atlanta Falcons"]);

    click("#nba-league");
    expect(element("#feedback").textContent).toBe("Skipped. The answer was Utah Jazz.");
    expect(element("#next").hidden).toBe(false);
    expect(element("#score").textContent).toBe("Score: 1");
  } finally {
    for (const [key, descriptor] of Object.entries(original)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
