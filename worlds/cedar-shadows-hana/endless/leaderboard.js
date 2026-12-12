import { leaderboardEndpoint } from "./config.js";

const status = document.querySelector("#status");
const table = document.querySelector("#ranking");
const body = document.querySelector("#score-rows");
const retry = document.querySelector("#retry");
const score = new Intl.NumberFormat("en");
const countries = new Intl.DisplayNames(["en"], { type: "region" });
const ninjaColors = ["Black", "Red", "White"];

function showKills(cell, row) {
  const kills = [row.kills_black, row.kills_red, row.kills_white];
  if (!kills.every(value => Number.isSafeInteger(value) && value >= 0)) {
    cell.textContent = "—";
    return;
  }
  cell.className = "kills";
  cell.append(...kills.map((value, index) => {
    const count = document.createElement("span");
    count.textContent = `${ninjaColors[index]} ${score.format(value)}`;
    return count;
  }));
}

function showCountry(cell, code) {
  if (typeof code !== "string" || !/^[A-Z]{2}$/.test(code)) {
    cell.textContent = "—";
    return;
  }
  const flag = document.createElement("img");
  flag.className = "flag";
  flag.src = `flags/${code.toLowerCase()}.svg`;
  flag.alt = "";
  flag.width = 20;
  flag.height = 15;
  const name = document.createElement("span");
  name.className = "country-name";
  name.textContent = countries.of(code);
  const abbreviation = document.createElement("abbr");
  abbreviation.className = "country-code";
  abbreviation.title = name.textContent;
  abbreviation.ariaLabel = name.textContent;
  abbreviation.textContent = code;
  cell.append(flag, name, abbreviation);
}

async function load() {
  status.hidden = false;
  table.hidden = true;
  retry.hidden = true;
  if (!leaderboardEndpoint.startsWith("https://")) {
    status.textContent = "The leaderboard is not live yet.";
    return;
  }
  status.textContent = "Loading scores…";
  try {
    const response = await fetch(`${leaderboardEndpoint.replace(/\/$/, "")}/v1/leaderboard`, {
      credentials: "omit", signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("Leaderboard unavailable");
    const { scores } = await response.json();
    if (!Array.isArray(scores)) throw new Error("Invalid leaderboard");
    body.replaceChildren();
    for (const [index, row] of scores.slice(0, 10).entries()) {
      if (typeof row.nickname !== "string" || !Number.isSafeInteger(row.score)) throw new Error("Invalid row");
      const entry = body.insertRow();
      const rank = document.createElement("span");
      rank.className = "rank";
      rank.textContent = String(index + 1);
      entry.insertCell().append(rank);
      entry.insertCell().textContent = row.nickname;
      showCountry(entry.insertCell(), row.country);
      showKills(entry.insertCell(), row);
      entry.insertCell().textContent = score.format(row.score);
    }
    if (body.rows.length) {
      status.hidden = true;
      table.hidden = false;
    } else status.textContent = "No scores yet. Submit an Endless Forest run to start the leaderboard.";
  } catch {
    status.textContent = "Scores are unavailable right now.";
    retry.hidden = false;
  }
}

retry.addEventListener("click", load);
load();
