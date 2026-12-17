# RU A Unit Prep — static site

Phone-first static site (plain HTML/CSS/JS, no build step, no CDN) for Rakib's
Rajshahi University A Unit preparation. Target: Top 1,500 (Law route), exam
20 February 2027. Planned hosting: GitHub Pages under MDRAKIB222
(`mdrakib222.github.io/ru-admission-prep`). Not yet published.

## Run locally

```bash
cd site && python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` as a `file://` URL will not load question JSON (fetch);
use a web server / the published link.

## Files

- `index.html` — shell + tab navigation
- `assets/styles.css` — phone-first styles, light/dark via `prefers-color-scheme`
- `assets/scoring.js` — pure scoring/stats/error-state logic (browser + Node)
- `assets/app.js` — views: home, sets, attempt, result/review, error notebook
  + drill, stats, topic map, Law written prep; mock mode (locked until 80+
  questions available)
- `data/sets.json` — set registry + target (4,000) + exam date
- `data/set-001.json` — Set 001, 60 questions
- `data/topic-map.json` — Tier S/A/B topics from research
- `tools/validate.js` — data validation + scoring simulation tests

## Add a new set

1. Create `data/set-00N.json` with the schema below (~67 questions:
   Bangla ~23–24, English ~23–24, GK ~20; ratio 28/28/24).
2. Register it in `data/sets.json` → `sets` array:
   `{"id":"set-00N","number":N,"title":"Set 00N","file":"data/set-00N.json","questionCount":67,"status":"available"}`
3. Run `node tools/validate.js` — must pass before publishing.
4. Update the question-bank ledger (topics used, running total vs 4,000).
5. Commit + push (publishing step is done by the parent agent / Rakib's go-ahead).

Mock mode unlocks automatically once available questions ≥ 80 with enough per
section (28 Bangla / 28 English / 24 GK); it draws a shuffled 80.

## Data schema

```json
{
  "id": "set-002", "number": 2, "title": "Set 002",
  "dateAdded": "2026-12-18", "secondsPerQuestion": 45,
  "questions": [
    {
      "id": "set002-b01",
      "section": "bangla | english | gk",
      "sectionLabel": "Bangla",
      "topic": "সন্ধি",
      "question": "…",
      "options": ["…", "…", "…", "…"],
      "answer": 1,
      "explanation": "One-line rule/fact."
    }
  ]
}
```

Rules: exactly 4 options, `answer` is the 0-based correct index, unique
question ids, original questions only, no volatile current-affairs facts
without an as-of date, one clearly correct option.

## Progress storage

All progress lives in the phone browser's `localStorage` under key `ruPrep.v1`:

- `attempts[]` — set id, date, total/section scores, per-question results
- `errors{}` — error notebook entries `{streak, stage, due, lastStatus}`;
  cleared after two consecutive correct retries under time
- `questions{}` — cached question content for error drill/stats

No account, no server. Clearing browser data deletes progress; the Stats page
has backup copy/restore (JSON code) and reset (double confirmation).

## Scoring

+1.25 correct, −0.25 wrong, 0 skipped. Section scores shown with the Law
floor (≥45% in Bangla and English, scaled to the set's section size).
