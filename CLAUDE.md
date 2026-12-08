# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A set of educational browser games for children (Dutch primary school), served as a plain static site. There is no build step, no package.json, no bundler, no tests, and no linter: every page is a self-contained HTML file plus shared `<script src>` files, all using globals.

## Running

Serve the folder with any static server (the devcontainer forwards port 8080), e.g.:

```
python3 -m http.server 8080    # or: npx http-server -p 8080
```

Then open `http://localhost:8080/index.html`. Useful URL parameters:
- `?theme=<key>` — force a theme from `themes.js` (also persists it to localStorage).
- `wordgame.html?subject=<key>` — open a specific word-list subject.
- `traffic.html?all` — testing mode: every level unlocked and nothing is logged to the sheet. `traffic.html?reset` clears traffic progress.
- `traffic.html?q=goFirst-11,walk-7` — testing mode: plays only those `QUESTIONS` keys as one level (nothing logged, no progress saved).

## Structure

- `index.html` — home page / game picker and theme picker.
- Games: `wordgame.html` (vocabulary), `math.html` (long division), `capitals.html` (map/capitals), `traffic.html` ("Verkeersheld", traffic rules). Each is one large HTML file with all game logic inline.
- Shared scripts, loaded in this order by each game (order matters — later files use globals from earlier ones):
  1. three.js r128 from cdnjs (global `THREE`)
  2. `settings.js` — `LOG_URL`, `DEFAULT_THEME`, `deviceId()`, `logEvent()`
  3. `themes.js` — `THEMES`, resolves `THEME_NAME`/`THEME` at load time and applies `THEME.vars` as CSS variables; also 3D prop builders used by tracks (`themeSky`, `themeFall`, `trackPine`, …)
  4. `progress.js` — `recordResult()` / `drawProgress()` for "better than last time" end-screen feedback (localStorage keys `progress-*`)
  5. `kart.js` — `KART` settings + `createKart(THREE, opt)`, the 3-lane kart-race mode shared by `wordgame.html` and `math.html`
  6. Content/config files: `wordlists.js` (`WORD_SUBJECTS`), `mathsettings.js` (`MATH`), `traffic-content.js` (signs, situations, questions, routes, levels)
- Each game has a small first inline `<script>` with its tunable constants and a `logGame` wrapper, then a second script whose `start()` runs after the Nunito fonts load. Games render with three.js (including WebXR "Speel in VR" for Quest) and draw text/UI panels onto 2D canvases used as `CanvasTexture`s, coloured from `THEME.ui`.

## Conventions

- Code, identifiers and comments are in English; all player-facing text is Dutch. Content files are meant to be edited by non-programmers — keep their header comments and the "one line per item, single quotes, escape `\'`" format.
- Themes: each entry in `THEMES` has `words` (themed Dutch text like monster names), `vars` (page CSS variables), `ui` (canvas/3D colours) and optionally `track` (kart scenery) and `period` (date range for `'auto'`). New themes must provide the same keys the games read.
- Analytics: `logEvent` sends GET requests to a Google Apps Script sheet. Event names, field names and values (`'bezoek'`, `g: 'woorden'`, `'Mobiel'`, …) are sheet columns/data — do not rename or translate them.
- All localStorage access is wrapped in `try/catch`; follow that pattern.
- Traffic game: levels carry `lessons` tags (`LESSONS` in `traffic-content.js`) that the player filters on the map; the map shows at most 12 levels. A quiz question with `show` is played as a 3D scene (`setupScene` in `traffic.html`); the options are documented above `QUESTIONS`.
- The working copy uses CRLF line endings; keep them when editing (Python's default text mode silently converts to LF). The mounted folder sometimes reports `ENOENT` right after a successful write: re-check the file before retrying an edit.
- Target devices include phones/tablets (touch steer buttons, safe-area insets) and Meta Quest; respect `prefers-reduced-motion`.
