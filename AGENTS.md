# AGENTS.md

Guidance for AI coding agents working in this repository.

## What this is

A small interactive terminal game, "Guess the Number", written in TypeScript and run with [Bun](https://bun.sh). Before the game starts, the player chooses the maximum (default 10). The computer picks a secret number from 1 to that maximum, the player guesses, and the game answers "Higher" or "Lower" until the guess is right. Each game's score is `-(wrong guesses)`, so 0 is perfect and closer to 0 is better. Best scores per player are stored in a local leaderboard.

The whole game lives in one file, `index.ts`. There are no dependencies beyond Bun and Node built-ins.

## Layout

- `index.ts`: the entire game (styling, leaderboard storage, input handling, game loop).
- `package.json`: `"type": "module"`, and the `start` script (`bun run index.ts`).
- `leaderboard.json`: the saved leaderboard, an array of `{ name, bestScore, gamesPlayed, lastPlayed }`. It is committed with sample data. Playing the game rewrites it.
- `README.md`: user-facing description and run instructions.

## Commands

- Run the game: `bun start` or `bun run index.ts`
- There is no build step, test suite, linter, or formatter configured. Verify changes by running the game and playing through a few inputs (including invalid ones, `quit`, and piped input).

## Code conventions

- Match the existing style in `index.ts`: double quotes, semicolons, two-space indentation, trailing commas in multi-line literals.
- Keep it a single file with no new dependencies unless the user asks for them. Prefer Bun and `node:` built-ins, as the file already does.
- Section headers use `// ---------- name ----------` comments. Follow that pattern for new sections.
- Terminal output goes through the `style` helpers. Do not write raw ANSI codes elsewhere. Color must stay off when stdout is not a TTY or `NO_COLOR` is set.
- Keep the game's visible text in English, matching the existing messages.

## Behavior to preserve

- Scores are negative or zero. A higher `bestScore` (closer to 0) ranks better. Ties sort by name.
- A player's name is matched case-insensitively, both for "Welcome back" and for updating an existing entry.
- Only games with at least one guess are recorded, so quitting early still counts.
- The leaderboard shows the top 10. If the current player is outside the top 10, their row is shown below a `⋮` separator.
- Input is buffered (`pending`) so pasted or piped lines are not lost between prompts. Keep this when changing the input code.
- A missing or unreadable `leaderboard.json` must not crash the game; `loadBoard` starts fresh.
- `MIN`, `MAX`, `TOP_N`, and `WIDTH` are the tuning constants. Change them in one place.

## Working in this repo

- Before creating an issue, check for duplicates: search open and closed issues with `gh issue list --state all --search "<keywords>"`. If a matching issue exists, reuse it or comment on it instead of creating a new one.
- Before making any change to this repository, create a GitHub issue for it (`gh issue create`) describing what will change and why. Every issue must include acceptance criteria: a checklist of concrete, verifiable conditions that define when the issue is done. Issue titles for features and other non-bug work must use the Connextra format: "As a <role>, I want <feature>, so that <benefit>". Bug reports are exempt and may use a plain descriptive title. Make the change only after the issue exists, and reference the issue number in the commit message or PR.
- Report bugs as GitHub issues with the `bug` label (`gh issue create --label bug`). Use a short, descriptive title that names the wrong behavior, for example "Leaderboard shows wrong rank after quitting early". The issue body must contain:
  - **Steps to reproduce:** the exact commands and inputs, in order.
  - **Expected behavior:** what should happen.
  - **Actual behavior:** what happens instead, including the exact error text or output if there is one.
  - **Environment:** the output of `bun --version` and the OS.
- This project does not use pull requests. Work on a feature branch (named after its issue, for example `feature/1-max-number`). When the maintainer confirms that the feature is ready, squash-merge the branch into `main`. Do not merge on your own, and do not merge before that confirmation.
- After a squash-merge into `main`, close the feature's issue (`gh issue close <number>`) and delete the feature branch, both locally (`git branch -D <branch>`) and on `origin` if it exists there (`git push origin --delete <branch>`). The maintainer has approved these steps in advance, so do them without asking again.
- The agent may push `main` to `origin`. Do not push `main` before the maintainer has approved the change that goes into it.
- Acceptance criteria still apply to bugs. Write them as the observable fix, for example "Running the steps above shows rank #2 for the current player."
- Do not hand-edit `leaderboard.json` to test unless asked. Running the game changes it. If you do run the game during testing, check `git diff leaderboard.json` and restore it when the change was not intended.
- Keep changes small and focused. Avoid adding frameworks, config files, or abstraction layers that the task does not need.
- Update `README.md` if you change how the game is run or what it does.
