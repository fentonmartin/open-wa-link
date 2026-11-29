# AGENTS.md

Guidance for AI coding agents and automated tools working in this repository. Human contributors can read it too.

## What this project is

A browser-based WhatsApp link builder. Enter a phone number and an optional message, and it produces a wa.me link. Everything runs locally in the browser.

## Commands

| Task | Command |
|------|---------|
| Run tests | `npm test` |
| Serve locally | `npm run serve` (http://localhost:8080) |

There is no build step. The files in the repository are the deployed files.

## Constraints

- Plain HTML, CSS, and ES modules. No frameworks, no bundler, no runtime dependencies.
- English only for code, comments, docs, and UI text.
- No network requests from the tool and no analytics.
- Core logic lives in the core module, with no DOM access. `app.js` only wires the UI.
- Keep third-party licence headers intact. Record new third-party code in `NOTICE.md`.

## Before you change code

1. Read the core module and its tests.
2. Make the smallest change that solves the problem.
3. Add or update a test for the behaviour you change.
4. Run `npm test` and make sure every test passes.
5. If user-facing behaviour changes, update `README.md`.

## Do not

- Do not add tracking, telemetry, or remote calls.
- Do not add a dependency to save a few lines of code.
- Do not commit generated output, secrets, or personal data.
- Do not change the licence.
