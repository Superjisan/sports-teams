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
  mlb: `ARI Arizona|Diamondbacks|D-backs
ATH |Athletics|A's|Oakland,Sacramento,Las Vegas|Athletics (baseball)
ATL Atlanta|Braves|
BAL Baltimore|Orioles|O's
BOS Boston|Red Sox|
CHC Chicago|Cubs|
CHW Chicago|White Sox|
CIN Cincinnati|Reds|
CLE Cleveland|Guardians|Guards
COL Colorado|Rockies|
DET Detroit|Tigers|
HOU Houston|Astros|'Stros
KC Kansas City|Royals|
LAA Los Angeles|Angels|Halos
LAD Los Angeles|Dodgers|
MIA Miami|Marlins|
MIL Milwaukee|Brewers|
MIN Minnesota|Twins|
NYM New York|Mets|
NYY New York|Yankees|Yanks
PHI Philadelphia|Phillies|Phils
PIT Pittsburgh|Pirates|Bucs
SD San Diego|Padres|
SF San Francisco|Giants|
SEA Seattle|Mariners|M's
STL St. Louis|Cardinals|Cards
TB Tampa Bay|Rays|
TEX Texas|Rangers|||Texas Rangers (baseball)
TOR Toronto|Blue Jays|Jays
WSH Washington|Nationals|Nats`,
  nhl: `ANA Anaheim|Ducks|
BOS Boston|Bruins|
BUF Buffalo|Sabres|
CGY Calgary|Flames|
CAR Carolina|Hurricanes|Canes
CHI Chicago|Blackhawks|
COL Colorado|Avalanche|Avs
CBJ Columbus|Blue Jackets|Jackets
DAL Dallas|Stars|
DET Detroit|Red Wings|Wings
EDM Edmonton|Oilers|
FLA Florida|Panthers|
LAK Los Angeles|Kings|
MIN Minnesota|Wild|
MTL Montreal|Canadiens|Habs
NSH Nashville|Predators|Preds
NJD New Jersey|Devils|
NYI New York|Islanders|Isles
NYR New York|Rangers|
OTT Ottawa|Senators|Sens
PHI Philadelphia|Flyers|
PIT Pittsburgh|Penguins|Pens
SJS San Jose|Sharks|
SEA Seattle|Kraken|
STL St. Louis|Blues|
TBL Tampa Bay|Lightning|Bolts
TOR Toronto|Maple Leafs|Leafs
UTA Utah|Mammoth|
VAN Vancouver|Canucks|Nucks
VGK Vegas|Golden Knights|Knights|Las Vegas
WSH Washington|Capitals|Caps
WPG Winnipeg|Jets|`,
};

export const leagues = Object.fromEntries(Object.entries(rows).map(([league, text]) => [
  league,
  text.split("\n").map(line => {
    const [code, rest] = [line.slice(0, line.indexOf(" ")), line.slice(line.indexOf(" ") + 1)];
    const [place, name, aliases, extraPlaces, article] = rest.split("|");
    const list = text => text ? text.split(",") : [];
    return {
      league, code, place, name, aliases: list(aliases), extraPlaces: list(extraPlaces),
      article: article || [place, name].filter(Boolean).join(" "),
    };
  }),
]));

export const teams = Object.values(leagues).flat();

export function fullName(team) {
  return [team.place, team.name].filter(Boolean).join(" ");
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
  return text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/(^|\s)st\.?(?=\s)/g, "$1saint")
    .replace(/^l\.?\s?a\.?(?=\s|$)/, "los angeles")
    .replace(/^n\.?\s?y\.?(?=\s|$)/, "new york")
    .replace(/[^a-z0-9]/g, "");
}

function places(team) {
  return [team.place, ...team.extraPlaces].filter(Boolean);
}

function placeIsShared(place, league) {
  return leagues[league].filter(other => places(other).includes(place)).length > 1;
}

export function acceptedAnswers(team) {
  const names = [team.name, ...team.aliases];
  const answers = [...names];
  for (const place of places(team)) {
    answers.push(...names.map(name => `${place} ${name}`));
    if (!placeIsShared(place, team.league)) answers.push(place);
  }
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
