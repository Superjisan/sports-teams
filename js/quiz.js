import { remoteLogos } from "./remote-logos.js";

const rows = {
  nfl: `ARI Arizona|Cardinals|Cards
ATL Atlanta|Falcons|
BAL Baltimore|Ravens|
BUF Buffalo|Bills|
CAR Carolina|Panthers|
CHI Chicago|Bears|
CIN Cincinnati|Bengals|
CLE Cleveland|Browns|
DAL Dallas|Cowboys|
DEN Denver|Broncos|
DET Detroit|Lions|
GB Green Bay|Packers|Pack
HOU Houston|Texans|
IND Indianapolis|Colts|
JAX Jacksonville|Jaguars|Jags
KC Kansas City|Chiefs|
LV Las Vegas|Raiders|
LAC Los Angeles|Chargers|Bolts
LAR Los Angeles|Rams|
MIA Miami|Dolphins|Fins,Phins
MIN Minnesota|Vikings|Vikes
NE New England|Patriots|Pats
NO New Orleans|Saints|
NYG New York|Giants|G-Men
NYJ New York|Jets|
PHI Philadelphia|Eagles|
PIT Pittsburgh|Steelers|
SF San Francisco|49ers|Niners
SEA Seattle|Seahawks|
TB Tampa Bay|Buccaneers|Bucs
TEN Tennessee|Titans|
WAS Washington|Commanders|`,
  nba: `ATL Atlanta|Hawks|
BOS Boston|Celtics|
BKN Brooklyn|Nets|
CHA Charlotte|Hornets|
CHI Chicago|Bulls|
CLE Cleveland|Cavaliers|Cavs
DAL Dallas|Mavericks|Mavs
DEN Denver|Nuggets|
DET Detroit|Pistons|
GSW Golden State|Warriors|Dubs
HOU Houston|Rockets|
IND Indiana|Pacers|
LAC Los Angeles|Clippers|Clips
LAL Los Angeles|Lakers|
MEM Memphis|Grizzlies|Grizz
MIA Miami|Heat|
MIL Milwaukee|Bucks|
MIN Minnesota|Timberwolves|Wolves,T-Wolves
NOP New Orleans|Pelicans|Pels
NYK New York|Knicks|
OKC Oklahoma City|Thunder|
ORL Orlando|Magic|
PHI Philadelphia|76ers|Sixers
PHX Phoenix|Suns|
POR Portland|Trail Blazers|Blazers
SAC Sacramento|Kings|
SAS San Antonio|Spurs|
TOR Toronto|Raptors|
UTA Utah|Jazz|
WAS Washington|Wizards|`,
};

export const leagues = Object.fromEntries(Object.entries(rows).map(([league, text]) => [
  league,
  text.split("\n").map(line => {
    const [code, rest] = [line.slice(0, line.indexOf(" ")), line.slice(line.indexOf(" ") + 1)];
    const [place, name, aliases] = rest.split("|");
    return { league, code, place, name, aliases: aliases ? aliases.split(",") : [] };
  }),
]));

export const teams = Object.values(leagues).flat();

export function fullName(team) {
  return `${team.place} ${team.name}`;
}

export function shuffled(list) {
  const rounds = [...list];
  for (let index = rounds.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [rounds[index], rounds[other]] = [rounds[other], rounds[index]];
  }
  return rounds;
}

function normalize(text) {
  return text.trim().toLowerCase()
    .replace(/^l\.?\s?a\.?(?=\s|$)/, "los angeles")
    .replace(/^n\.?\s?y\.?(?=\s|$)/, "new york")
    .replace(/[^a-z0-9]/g, "");
}

function placeIsShared(team) {
  return leagues[team.league].filter(other => other.place === team.place).length > 1;
}

export function acceptedAnswers(team) {
  const names = [team.name, ...team.aliases];
  const answers = [...names, ...names.map(name => `${team.place} ${name}`)];
  if (!placeIsShared(team)) answers.push(team.place);
  return new Set(answers.map(normalize));
}

export function isCorrect(guess, team) {
  const normalized = normalize(guess);
  return normalized !== "" && acceptedAnswers(team).has(normalized);
}

export function logoKey(team) {
  return `${team.league}-${team.code.toLowerCase()}`;
}

export function localLogoUrl(team) {
  return `./logos/${logoKey(team)}.svg`;
}

export function logoUrl(team) {
  return remoteLogos[logoKey(team)] ?? localLogoUrl(team);
}
