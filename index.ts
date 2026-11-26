// Guess the Number — run with: bun run index.ts
//
// Score per game = -(number of wrong guesses). 0 is perfect; closer to 0 is better.
// Best scores are saved to leaderboard.json next to this file.

import { createInterface } from "node:readline";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MIN = 1;
const MAX = 10;
const LEADERBOARD_FILE = join(import.meta.dir, "leaderboard.json");
const TOP_N = 10;

// ---------- styling ----------

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const code = (c: string) => (s: string) => (useColor ? `\x1b[${c}m${s}\x1b[0m` : s);

const style = {
  bold: code("1"),
  dim: code("2"),
  cyan: code("36"),
  green: code("32"),
  magenta: code("35"),
  yellow: code("33"),
  red: code("31"),
  gray: code("90"),
  white: code("97"),
};

const WIDTH = 46;
const line = (n = WIDTH) => style.gray("─".repeat(n));

function banner() {
  const title = "G U E S S   T H E   N U M B E R";
  const subtitle = "fewer misses = better score";
  const pad = (s: string) => s + " ".repeat(Math.max(0, WIDTH - 4 - s.length));
  console.log();
  console.log(style.cyan("╭" + "─".repeat(WIDTH - 2) + "╮"));
  console.log(style.cyan("│ ") + style.bold(style.white(pad(title))) + style.cyan(" │"));
  console.log(style.cyan("│ ") + style.dim(pad(subtitle)) + style.cyan(" │"));
  console.log(style.cyan("╰" + "─".repeat(WIDTH - 2) + "╯"));
  console.log();
}

const prompt = (text: string) => style.cyan("› ") + style.bold(text);

// ---------- leaderboard storage ----------

type Entry = {
  name: string;
  bestScore: number;
  gamesPlayed: number;
  lastPlayed: string;
};

function loadBoard(): Entry[] {
  try {
    const data = JSON.parse(readFileSync(LEADERBOARD_FILE, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch {
    return []; // no file yet, or unreadable: start fresh
  }
}

function saveBoard(board: Entry[]) {
  writeFileSync(LEADERBOARD_FILE, JSON.stringify(board, null, 2));
}

function printLeaderboard(board: Entry[], currentName: string) {
  const sorted = [...board].sort(
    (a, b) => b.bestScore - a.bestScore || a.name.localeCompare(b.name),
  );

  console.log(line());
  console.log(style.bold(style.white("  LEADERBOARD")) + style.dim("   best score per player"));
  console.log(line());

  if (sorted.length === 0) {
    console.log(style.dim("  No scores yet."));
    return;
  }

  const isCurrent = (e: Entry) => e.name.toLowerCase() === currentName.toLowerCase();
  const rankColor = (rank: number) =>
    rank === 1 ? style.yellow : rank === 2 ? style.white : rank === 3 ? style.red : style.dim;

  const row = (e: Entry, rank: number) => {
    const rankText = rankColor(rank)(`#${rank}`.padEnd(4));
    const name = e.name.padEnd(16).slice(0, 16);
    const score = String(e.bestScore).padStart(4);
    const scoreText = e.bestScore === 0 ? style.green(score) : style.magenta(score);
    const games = style.dim(`${e.gamesPlayed} game${e.gamesPlayed === 1 ? "" : "s"}`);
    const you = isCurrent(e) ? "  " + style.cyan("◀ you") : "";
    const nameText = isCurrent(e) ? style.bold(style.cyan(name)) : name;
    return `  ${rankText}  ${nameText}  ${scoreText}   ${games}${you}`;
  };

  sorted.slice(0, TOP_N).forEach((e, i) => console.log(row(e, i + 1)));

  // If the current player is outside the top N, still show their row.
  const myIndex = sorted.findIndex(isCurrent);
  if (myIndex >= TOP_N) {
    console.log(style.dim("     ⋮"));
    console.log(row(sorted[myIndex], myIndex + 1));
  }
  console.log(line());
}

// ---------- input ----------

const rl = createInterface({ input: process.stdin, output: process.stdout });

// Lines are buffered so that pasted or piped input isn't lost between questions.
const pending: string[] = [];
let ended = false;
let waiting: ((line: string | null) => void) | null = null;

rl.on("line", (input) => {
  if (waiting) {
    const resolve = waiting;
    waiting = null;
    resolve(input.trim());
  } else {
    pending.push(input.trim());
  }
});

rl.on("close", () => {
  ended = true;
  if (waiting) {
    const resolve = waiting;
    waiting = null;
    resolve(null);
  }
});

/** Asks a question. Resolves to null if input ends (e.g. Ctrl+D). */
function ask(text: string): Promise<string | null> {
  if (pending.length > 0) {
    console.log(prompt(text) + style.white(pending[0]));
    return Promise.resolve(pending.shift()!);
  }
  if (ended) return Promise.resolve(null);
  rl.setPrompt(prompt(text));
  rl.prompt();
  return new Promise((resolve) => (waiting = resolve));
}

// ---------- game ----------

async function main() {
  banner();
  const board = loadBoard();

  const nameInput = await ask("Your name: ");
  if (nameInput === null) return;
  const name = nameInput || "Player";

  const existing = board.find((e) => e.name.toLowerCase() === name.toLowerCase());
  console.log();
  if (existing) {
    console.log(
      style.bold(`Welcome back, ${existing.name}!`) +
        style.dim(`  best score: ${existing.bestScore}`),
    );
  } else {
    console.log(style.bold(`Welcome, ${name}!`));
  }

  let max = MAX;
  while (true) {
    const maxInput = await ask(`Highest number (Enter for ${MAX}): `);
    if (maxInput === null) return;
    if (maxInput === "") break;
    const value = Number(maxInput);
    if (Number.isInteger(value) && value >= 2) {
      max = value;
      break;
    }
    console.log(style.dim("  enter a whole number, 2 or more"));
  }

  const secret = Math.floor(Math.random() * (max - MIN + 1)) + MIN;
  console.log(style.dim(`I've picked a number between ${MIN} and ${max}. Type 'quit' to exit.`));
  console.log();

  let wrong = 0;
  let guesses = 0;
  let won = false;

  while (true) {
    const input = await ask("Guess: ");
    if (input === null) break; // input ended
    if (input.toLowerCase() === "quit") break;

    const guess = Number(input);
    if (input === "" || !Number.isInteger(guess) || guess < MIN || guess > max) {
      console.log(style.dim(`  enter a whole number from ${MIN} to ${max}`));
      continue;
    }

    guesses++;
    if (guess < secret) {
      wrong++;
      console.log(style.cyan("  ▲ Higher"));
    } else if (guess > secret) {
      wrong++;
      console.log(style.magenta("  ▼ Lower"));
    } else {
      won = true;
      break;
    }
  }

  console.log();
  if (won) {
    console.log(style.green(style.bold(`  ✔ Correct! The number was ${secret}.`)));
  } else {
    console.log(style.yellow(`  Game over. The number was ${secret}.`));
  }

  const score = -wrong;
  const scoreLabel = score === 0 ? style.green(String(score)) : style.magenta(String(score));
  console.log();
  console.log(line(40));
  console.log(`  ${style.dim("Player")}  ${style.bold(name)}`);
  console.log(`  ${style.dim("Score ")}  ${style.bold(scoreLabel)}  ${style.dim(`(${wrong} wrong guess${wrong === 1 ? "" : "es"})`)}`);
  console.log(line(40));
  console.log();

  // Record any game where at least one guess was made, so quitting doesn't hide a bad score.
  if (guesses > 0) {
    const today = new Date().toISOString().slice(0, 10);
    if (existing) {
      existing.bestScore = Math.max(existing.bestScore, score);
      existing.gamesPlayed++;
      existing.lastPlayed = today;
    } else {
      board.push({ name, bestScore: score, gamesPlayed: 1, lastPlayed: today });
    }
    saveBoard(board);
  }

  printLeaderboard(board, name);
  console.log();
}

await main();
rl.close();
