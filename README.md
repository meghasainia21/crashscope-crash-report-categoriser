# CrashScope — Crash Report Categoriser

A local-first crash intelligence application. Upload weekly TXT exports, parse and validate reports, remove duplicate IDs, group related exceptions, track issue lifecycle, rank current impact and inspect associated reports.

## Features
- Resilient report-boundary parser; LF/CRLF, optional users, invalid-record recovery and raw report retention.
- Duplicate detection across imports and within a file.
- Explainable hybrid matcher using exception, normalised message, root cause and application stack frames.
- Stable UUID issue identities; `new`, `ongoing`, `back`, `quiet` lifecycle based on import sequence.
- Cumulative issue report/user/release/timestamp statistics and current-file impact score.
- React dashboard: overview, TXT import, issue explorer, issue details, import history and reset confirmation.
- REST API, JSON snapshot persistence, optional Mongoose issue schema, automated tests and labelled-data evaluator.

## Architecture
`client/` is a React + TypeScript + Vite dashboard. `server/` is an Express + TypeScript API. All parsing, deduplication, matching, priority and lifecycle logic is in the backend. Default storage is a durable gzip-compressed local JSON snapshot (`server/data/state.json.gz`). If `MONGODB_URI` is set, the backend connects to MongoDB and persists the compressed state in a single `StateSnapshot` document. The snapshot is atomically replaced on successful imports. The included `IssueModel` is a collection-oriented schema for future repository evolution. Imports and reset operations are serialised within one API process; multi-instance deployment still needs distributed locking or transactional repository coordination.

## Requirements
- Node.js 20 or newer and npm 10+
- No database required for local mode
- MongoDB is optional; set `MONGODB_URI` to enable Mongo-backed snapshot persistence

## Install and run
From the project root:

```bash
npm install
cp .env.example server/.env
npm run dev
```

Open http://localhost:5173. API: http://localhost:4000/api/health. Upload one weekly TXT file at a time, in chronological order. Each successful import updates lifecycle state. Re-importing report IDs is safe and counted as duplicates.

### Environment
`server/.env` can set `PORT`, `CLIENT_ORIGIN`, and `STATE_FILE`. Client can set `VITE_API_URL` in `client/.env` (defaults to `http://localhost:4000/api`). Never commit `.env` files.

### MongoDB (optional)
Start a local MongoDB server or create a database in MongoDB Atlas, then set `MONGODB_URI` in `server/.env`, for example `mongodb://127.0.0.1:27017/crashscope`. Restart the API. When configured, the API persists its gzip-compressed state snapshot in MongoDB; without it, the local gzip JSON file is used. Do not expose a database URI publicly.

### Import the four weekly files
Extract the supplied `sample-data.zip` separately. In the UI import `reports-week1.txt`, `reports-week2.txt`, `reports-week3.txt`, then `reports-week4.txt`. Or use curl:

```bash
for f in reports-week1.txt reports-week2.txt reports-week3.txt reports-week4.txt; do
  curl -F "file=@$f" http://localhost:4000/api/imports
 done
```

Do not run the loop in parallel; lifecycle order matters. The ZIP's labelled sample is for offline evaluation only.

### Reset
Use **Reset application data** in the sidebar and confirm, or call:

```bash
curl -X DELETE http://localhost:4000/api/reset
```

This clears reports, issues, duplicate state and import history in the configured store (local gzip JSON or MongoDB snapshot).

## Commands

```bash
npm run dev       # frontend + backend
npm run build     # TypeScript compile + Vite production build
npm test          # backend Vitest suite
npm run lint      # TypeScript checks
npm run evaluate  # evaluate ../data/labelled-sample.txt from server directory
```

To evaluate a supplied file at a custom path:

```bash
cd server
npm run evaluate -- /absolute/path/to/labelled-sample.txt
```

Evaluation labels are read by the evaluator only. `issue_id` is excluded by the production parser and is never passed to the matching algorithm. Output is printed and saved as `server/results/evaluation.json`.

## API
All endpoints are prefixed `/api`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Health and stored report count |
| POST | `/imports` | Multipart TXT upload; field name `file`; max 20 MB |
| GET | `/imports` | Import history |
| GET | `/imports/:id` | One import summary |
| GET | `/dashboard` | Dashboard metrics and top issues |
| GET | `/issues?search=&status=&sort=priority&page=1&limit=25` | Filtered/paginated issues |
| GET | `/issues/:id` | Issue and associated reports |
| GET | `/issues/:id/reports` | Reports for an issue |
| GET | `/reports/:id` | Individual report |
| DELETE | `/reset` | Reset all state |

Issue IDs are public UUIDs, not MongoDB IDs. Errors return JSON `{ "error": "..." }`.

## Project layout

```text
client/                 React dashboard, Vite and Tailwind
server/src/core/        Parser, fingerprint matcher and types
server/src/services/    Import workflow and durable local store
server/src/routes/      Express API routes
server/src/models/      Mongoose issue and snapshot schemas
server/src/evaluate.ts  Labelled sample evaluator
tests/                  Reserved for cross-package tests
scripts/                Helper scripts
docs/                   Demo guide
DESIGN.md               Engineering decisions
```

## Dataset observations
The provided archive contains four weekly files and `labelled-sample.txt`. Weekly header counts are 5,597 / 6,364 / 6,342 / 6,432. Repeated report-ID occurrences within those files are 66 / 83 / 64 / 88. The labelled file contains 500 unique reports and 37 ground-truth issue labels; all 500 IDs overlap week 1. A small number of weekly records are malformed (missing required metadata or a usable stack trace); these are counted invalid rather than aborting an import. A full sequential import with the current engine accepted 24,410 reports, classified 253 duplicate occurrences and 72 invalid blocks, and produced 44 issues. After week 4 the status distribution was 38 ongoing and 6 quiet. These counts describe the supplied dataset only. The labelled-sample evaluator produced pairwise precision 1.0000, recall 0.9997 and F1 0.9999 (0 false-merge pairs and 2 false-split pairs); see `server/results/evaluation.json` for the exact output.

## Screenshots
Add real screenshots after running the app:
- `docs/screenshots/overview.png`
- `docs/screenshots/import.png`
- `docs/screenshots/issues.png`
- `docs/screenshots/issue-detail.png`

## Development environment and AI disclosure
- Environment used to generate and verify this deliverable: Linux container. The submitter should add their own local OS if they continue development on another machine.
- AI tools used: ChatGPT assisted with dataset inspection, implementation, algorithm evaluation, test scaffolding and documentation. Review and understand the code before submission.

## Assumptions and limitations
- One uploaded file is one lifecycle step; sequence is import order, not calendar arithmetic.
- User IDs are counted uniquely per issue; missing IDs do not count as users.
- Duplicate means an already accepted report ID, including an earlier file.
- Medium-confidence matches are conservative; substantial full code rewrites can still split an issue.
- Uploads are buffered in memory and capped at 20 MB; the current parser processes one file at a time rather than streaming report batches. The snapshot store is single-process and rewrites a compressed state snapshot after each import. It is suitable for assignment-scale review, not high-volume multi-instance production. MongoDB snapshot writes are atomic at the document level, but distributed import ordering/locking is not implemented.
- Priority weights are documented initial values and should be tuned using product-specific impact data.

### Source formatting
Source files are saved with normal line breaks and indentation. If you want to reformat the project in VS Code or from the terminal, run:

```bash
npm run format
npm run format:check
```

The repository includes Prettier as a development dependency and a `.prettierrc.json` configuration.
