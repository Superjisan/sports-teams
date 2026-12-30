import { fullName, isCorrect, leagues, logoUrl, shuffled } from "./quiz.js";
import { bindSuggestions } from "./suggestions.js";

const round = document.querySelector("#round");
const score = document.querySelector("#score");
const logoArea = document.querySelector("#logo-area");
const logo = document.querySelector("#logo");
const logoMessage = document.querySelector("#logo-message");
const form = document.querySelector("#guess-form");
const answer = document.querySelector("#answer");
const submit = document.querySelector("#submit");
const skip = document.querySelector("#skip");
const next = document.querySelector("#next");
const feedback = document.querySelector("#feedback");
const replay = document.querySelector("#replay");
const scoreTable = document.querySelector("#score-table");
const scoreRows = document.querySelector("#score-rows");
const modePrompt = document.querySelector("#mode-prompt");
const leagueButtons = {
  nfl: document.querySelector("#nfl-league"),
  nba: document.querySelector("#nba-league"),
};
const playMode = document.querySelector("#play-mode");
const studyMode = document.querySelector("#study-mode");
const studyPrev = document.querySelector("#study-prev");
const studyNext = document.querySelector("#study-next");
const studyControls = document.querySelector("#study-controls");
const studyName = document.querySelector("#study-name");
const studyReveal = document.querySelector("#study-reveal");

const teamNames = Object.fromEntries(Object.entries(leagues).map(([league, teams]) =>
  [league, teams.map(fullName)]
));
const closeSuggestions = bindSuggestions(
  answer,
  document.querySelector("#answer-suggestions"),
  () => teamNames[league],
);

const gameConfigs = {
  nfl: {
    teams: leagues.nfl,
    storageKey: "sports-teams:nfl:v1",
    studyStorageKey: "sports-teams:nfl-study:v1",
    prompt: "Which NFL team has this logo?",
    studyPrompt: "Browse NFL logos and reveal their teams.",
    noun: "NFL teams",
  },
  nba: {
    teams: leagues.nba,
    storageKey: "sports-teams:nba:v1",
    studyStorageKey: "sports-teams:nba-study:v1",
    prompt: "Which NBA team has this logo?",
    studyPrompt: "Browse NBA logos and reveal their teams.",
    noun: "NBA teams",
  },
};
const viewStorageKey = "sports-teams:view:v1";

let league = "nfl";
let studying = false;
let game;

function newGame(teams) {
  return { rounds: shuffled(teams), index: 0, correct: 0, guesses: [], draft: "" };
}

function saveGame() {
  if (!studying) game.draft = answer.value;
  try {
    localStorage.setItem(game.storageKey, JSON.stringify({
      codes: game.rounds.map(({ code }) => code),
      index: game.index,
      guesses: game.guesses,
      draft: game.draft,
    }));
  } catch {
    // The quiz remains playable when storage is unavailable.
  }
}

function restoreOrder(teams, codes) {
  if (!Array.isArray(codes) || codes.length !== teams.length ||
      new Set(codes).size !== teams.length) return null;
  const order = codes.map(code => teams.find(team => team.code === code));
  return order.every(Boolean) ? order : null;
}

function loadGame({ teams, storageKey }) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) return null;
    const { codes, index, guesses, draft } = saved;
    if (!Number.isInteger(index) ||
        index < 0 || index > teams.length || !Array.isArray(guesses) ||
        guesses.length < index || guesses.length > Math.min(index + 1, teams.length) ||
        !guesses.every(guess => guess === null || typeof guess === "string") ||
        typeof draft !== "string") return null;

    const rounds = restoreOrder(teams, codes);
    return rounds ? { rounds, index, correct: 0, guesses, draft } : null;
  } catch {
    return null;
  }
}

function loadStudy({ teams, studyStorageKey }) {
  try {
    const saved = JSON.parse(localStorage.getItem(studyStorageKey));
    const rounds = restoreOrder(teams, saved?.codes) ?? shuffled(teams);
    const index = Number.isInteger(saved?.index) && saved.index >= 0 && saved.index < teams.length ?
      saved.index : 0;
    return { rounds, index, studying: saved?.studying === true };
  } catch {
    return { rounds: shuffled(teams), index: 0, studying: false };
  }
}

const games = Object.fromEntries(Object.entries(gameConfigs).map(([name, config]) =>
  [name, { ...config, ...(loadGame(config) ?? newGame(config.teams)), study: loadStudy(config) }]
));

function showRound() {
  closeSuggestions();
  const team = game.rounds[game.index];
  round.textContent = `Logo ${game.index + 1} of ${game.rounds.length}`;
  score.textContent = `Score: ${game.correct}`;
  feedback.textContent = "";
  answer.value = "";
  answer.disabled = false;
  submit.hidden = false;
  submit.disabled = true;
  skip.hidden = false;
  next.hidden = true;
  next.textContent = game.index === game.rounds.length - 1 ? "See results" : "Next logo";
  showLogo(team);
}

function showLogo(team) {
  logo.hidden = true;
  logoMessage.hidden = false;
  logoMessage.textContent = "Loading logo…";
  logo.src = logoUrl(team);
}

function showStudyName(revealed) {
  const { study } = game;
  studyName.textContent = revealed ? fullName(study.rounds[study.index]) : "";
  studyReveal.textContent = `${revealed ? "Hide" : "Reveal"} team`;
  studyReveal.setAttribute("aria-expanded", String(revealed));
}

function showStudyCard() {
  const { study } = game;
  round.textContent = `Logo ${study.index + 1} of ${study.rounds.length}`;
  showStudyName(false);
  showLogo(study.rounds[study.index]);
}

function saveStudy() {
  try {
    localStorage.setItem(game.studyStorageKey, JSON.stringify({
      studying,
      index: game.study.index,
      codes: game.study.rounds.map(({ code }) => code),
    }));
    localStorage.setItem(viewStorageKey, JSON.stringify({ league, studying }));
  } catch {
    // Study mode remains usable when storage is unavailable.
  }
}

function setView(nextLeague, nextStudying) {
  if (league === nextLeague && studying === nextStudying) return;
  if (!studying) saveGame();
  league = nextLeague;
  studying = nextStudying;
  game = games[league];
  closeSuggestions();
  for (const [name, button] of Object.entries(leagueButtons)) {
    button.setAttribute("aria-pressed", String(name === league));
  }
  playMode.setAttribute("aria-pressed", String(!studying));
  studyMode.setAttribute("aria-pressed", String(studying));
  studyControls.hidden = !studying;
  score.hidden = studying;
  feedback.hidden = studying;
  if (studying) {
    modePrompt.textContent = game.studyPrompt;
    form.hidden = true;
    replay.hidden = true;
    scoreTable.hidden = true;
    logoArea.hidden = false;
    showStudyCard();
  } else {
    renderGame();
  }
  saveStudy();
}

function moveStudyCard(direction) {
  const { study } = game;
  study.index = (study.index + direction + study.rounds.length) % study.rounds.length;
  showStudyCard();
  saveStudy();
}

function addScoreRow(team, guess, matched) {
  const result = guess === null ? "Skipped" : matched ? "Correct" : "Incorrect";
  const row = scoreRows.insertRow(0);
  const teamCell = row.insertCell();
  const thumbnail = document.createElement("img");
  thumbnail.className = "score-logo";
  thumbnail.alt = "";
  thumbnail.addEventListener("error", () => thumbnail.remove(), { once: true });
  thumbnail.src = logoUrl(team);
  teamCell.append(thumbnail, fullName(team));
  for (const value of [guess?.trim() ?? "—", result]) {
    row.insertCell().textContent = value;
  }
  scoreTable.hidden = false;
}

function showRoundResult(team, guess, matched) {
  closeSuggestions();
  const expected = fullName(team);
  feedback.textContent = matched ? `Correct! ${expected}.` :
    guess === null ? `Skipped. The answer was ${expected}.` :
    `The answer was ${expected}.`;
  answer.disabled = true;
  submit.hidden = true;
  skip.hidden = true;
  next.hidden = false;
}

function finishRound(guess) {
  const team = game.rounds[game.index];
  const matched = guess !== null && isCorrect(guess, team);
  game.guesses.push(guess);
  if (matched) game.correct++;
  score.textContent = `Score: ${game.correct}`;
  addScoreRow(team, guess, matched);
  if (matched) {
    advanceRound(`Correct! ${fullName(team)}.`);
    return;
  }
  showRoundResult(team, guess, matched);
  saveGame();
  next.focus();
}

function renderGame() {
  closeSuggestions();
  modePrompt.textContent = game.prompt;
  scoreRows.replaceChildren();
  scoreTable.hidden = true;
  logoArea.hidden = false;
  form.hidden = false;
  replay.hidden = true;
  game.correct = 0;
  game.guesses.forEach((guess, roundIndex) => {
    const team = game.rounds[roundIndex];
    const matched = guess !== null && isCorrect(guess, team);
    if (matched) game.correct++;
    addScoreRow(team, guess, matched);
  });
  if (game.index === game.rounds.length) {
    showResults();
    return;
  }
  showRound();
  answer.value = game.draft;
  if (game.index < game.guesses.length) {
    const guess = game.guesses[game.index];
    const team = game.rounds[game.index];
    showRoundResult(team, guess, guess !== null && isCorrect(guess, team));
  }
}

function startGame() {
  Object.assign(game, newGame(game.teams));
  renderGame();
  saveGame();
}

logo.addEventListener("load", () => {
  logo.hidden = false;
  logoMessage.hidden = true;
  if (studying) return;
  submit.disabled = false;
  if (!submit.hidden) checkTypedAnswer();
});

logo.addEventListener("error", () => {
  logoMessage.textContent = studying ? "Logo unavailable." : "Logo unavailable. Skip to continue.";
});

form.addEventListener("submit", event => {
  event.preventDefault();
  if (submit.disabled || submit.hidden) return;
  if (!answer.value.trim()) {
    feedback.textContent = "Enter a team or city.";
    return;
  }
  finishRound(answer.value);
});

function checkTypedAnswer(event) {
  if (!studying && game.index < game.rounds.length && !event?.isComposing &&
      !submit.disabled && !submit.hidden &&
      isCorrect(answer.value, game.rounds[game.index])) {
    finishRound(answer.value);
    return;
  }
  saveGame();
}

answer.addEventListener("input", checkTypedAnswer);
answer.addEventListener("change", checkTypedAnswer);
answer.addEventListener("compositionend", checkTypedAnswer);
skip.addEventListener("click", () => finishRound(null));
next.addEventListener("click", () => advanceRound());

function advanceRound(message = "") {
  game.index++;
  if (game.index < game.rounds.length) {
    showRound();
    feedback.textContent = message;
    saveGame();
    answer.focus();
    return;
  }
  showResults();
  saveGame();
  replay.focus();
}

function showResults() {
  round.textContent = "Quiz complete";
  score.textContent = `Score: ${game.correct}`;
  logoArea.hidden = true;
  form.hidden = true;
  feedback.textContent = `You identified ${game.correct} of ${game.rounds.length} ${game.noun}.`;
  replay.hidden = false;
}

replay.addEventListener("click", () => {
  startGame();
  answer.focus();
});

game = games.nfl;
renderGame();
saveGame();

for (const [name, button] of Object.entries(leagueButtons)) {
  button.addEventListener("click", () => setView(name, studying));
}
playMode.addEventListener("click", () => setView(league, false));
studyMode.addEventListener("click", () => setView(league, true));
studyReveal.addEventListener("click", () => showStudyName(!studyName.textContent));
studyPrev.addEventListener("click", () => moveStudyCard(-1));
studyNext.addEventListener("click", () => moveStudyCard(1));

try {
  const view = JSON.parse(localStorage.getItem(viewStorageKey));
  if (view?.league in games && typeof view.studying === "boolean") setView(view.league, view.studying);
  else if (games.nfl.study.studying) setView("nfl", true);
} catch {
  // Default to playing NFL when the saved view cannot be read.
}

if ("serviceWorker" in navigator) {
  const offlineStatus = document.querySelector("#offline-status");
  offlineStatus.hidden = false;
  offlineStatus.textContent = "Preparing offline play…";
  navigator.serviceWorker.register(new URL("../sw.js", import.meta.url), { type: "module" })
    .then(registration => {
      const worker = registration.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "redundant" && !registration.active) {
          offlineStatus.textContent = "Offline setup failed. Reload while online to retry.";
        }
      });
      return navigator.serviceWorker.ready;
    })
    .then(() => {
      offlineStatus.textContent = "Ready to play offline";
    })
    .catch(() => {
      offlineStatus.textContent = "Offline setup failed. Reload while online to retry.";
    });
}
