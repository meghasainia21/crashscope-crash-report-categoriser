# CrashScope — Crash Report Categoriser

**An intelligent crash report grouping and issue-tracking platform built for the Inito SDE Intern Assignment.**

![React](https://img.shields.io/badge/Frontend-React-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Build-Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Framework-Express-000000?logo=express&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

[GitHub Repository](https://github.com/meghasainia21/crashscope-crash-report-categoriser)

---

## Table of Contents

1. [Problem Statement](#1-problem-statement)
2. [Key Features](#2-key-features)
3. [Technology Stack](#3-technology-stack)
4. [System Architecture](#4-system-architecture)
5. [Repository Structure](#5-repository-structure)
6. [Prerequisites](#6-prerequisites)
7. [Installation](#7-installation)
8. [Running the Application](#8-running-the-application)
9. [Processing the Four Weekly Datasets](#9-processing-the-four-weekly-datasets)
10. [Expected Lifecycle Behaviour](#10-expected-lifecycle-behaviour)
11. [Testing](#11-testing)
12. [Offline Grouping Evaluation](#12-offline-grouping-evaluation)
13. [API Structure](#13-api-structure)
14. [Design Decisions](#14-design-decisions)
15. [Screenshots and Demonstration](#15-screenshots-and-demonstration)
16. [Operating System and Development Environment](#16-operating-system-and-development-environment)
17. [AI Tool Usage](#17-ai-tool-usage)
18. [Assumptions and Limitations](#18-assumptions-and-limitations)
19. [Repository Information](#19-repository-information)
20. [Final Note](#20-final-note)

---

## 1. Problem Statement

Mobile applications generate thousands of crash and caught-error reports every week. However, many reports originate from the same underlying software defect.

Analysing individual reports makes it difficult for developers to identify recurring problems, understand their impact, and prioritise fixes.

**CrashScope** addresses this challenge by processing weekly crash report datasets, identifying related reports, grouping them into stable issues, tracking issue lifecycles, and ranking issues according to their current impact.

The application provides a dashboard where developers can inspect issues, review associated reports, and understand how issues evolve across releases and weekly imports.

---

## 2. Key Features

### 2.1 Crash Report Ingestion and Parsing

- Upload weekly TXT crash report files.
- Parse multiple reports from a single file.
- Extract report IDs, timestamps, releases, users, devices, crash flags, exceptions, and stack traces.
- Validate mandatory report fields.
- Support optional user IDs and anonymous reports.
- Handle LF and CRLF line endings.
- Handle malformed records without stopping the entire import.
- Preserve report information for investigation.

### 2.2 Duplicate Detection

A report is considered a duplicate if its report ID has already been successfully processed.

CrashScope identifies duplicates:

- Within the same weekly file.
- Across previously imported weekly files.
- During repeated imports within the same application session.

Duplicate reports are excluded from issue counts and statistics.

### 2.3 Intelligent Issue Categorisation

Multiple crash reports can represent the same underlying software defect even when their stack traces are not identical.

The categorisation engine uses crash fingerprinting and similarity matching to identify related reports.

The matching problem includes variations such as:

- Different line numbers.
- Changed exception messages.
- Different application releases.
- Moved or renamed code.
- Wrapped or nested exceptions.
- Variations in stack trace content.

The goal is to group reports by their underlying issue rather than relying only on exact stack trace equality.

### 2.4 Stable Issue Identity

Every issue receives a unique, stable identifier.

Issue identity is maintained across weekly imports so that a recurring issue can be recognised even when reports originate from newer releases or modified code locations.

### 2.5 Issue Lifecycle Tracking

After every successful weekly import, the application recalculates the status of all known issues.

| Status | Definition |
|---|---|
| NEW | Reports exist in the current file but not in any earlier file. |
| ONGOING | Reports exist in both the current and immediately previous files. |
| BACK | Reports exist in the current file and an earlier file, but not the immediately previous file. |
| QUIET | Reports existed earlier but are absent from the current file. |

**Expected lifecycle example:**

| Issue | Week 1 | Week 2 | Week 3 | Week 4 |
|---|---|---|---|---|
| Issue A | NEW | ONGOING | QUIET | BACK |
| Issue B | — | NEW | ONGOING | QUIET |

Lifecycle statuses describe the latest processed file, while issue statistics remain cumulative.

### 2.6 Cumulative Issue Statistics

Each issue maintains statistics across all successfully processed weekly files:

- Total number of reports.
- Total number of unique affected users.
- First report timestamp.
- Last report timestamp.
- Affected releases.
- Example stack trace.
- Associated reports.

Reports without a user ID contribute to report totals but not unique-user totals.

### 2.7 Impact-Based Issue Prioritisation

Issues are displayed in order of importance, with the most impactful issues appearing first.

The prioritisation considers:

- Currently affected users.
- Current report volume.
- Crash severity compared with caught errors.
- Issue recurrence.

Current impact is considered separately from lifetime statistics so that historical report volume does not automatically make an inactive issue the highest priority.

### 2.8 Dashboard and Issue Exploration

The application provides:

- Overview dashboard.
- Total issue and report statistics.
- Affected-user information.
- Crash and caught-error breakdown.
- Issue lifecycle information.
- Issue explorer.
- Individual issue details.
- Associated report inspection.
- Import history.
- Application reset functionality.

### 2.9 Reset Functionality

Users can reset application state and start processing datasets from scratch.

Reset is intended for a fresh evaluation or demonstration session.

> **Important:** Do not reset between weekly imports. Previous import history is required for correct lifecycle tracking.

---

## 3. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Frontend Language | TypeScript |
| Frontend Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend Runtime | Node.js |
| Backend Framework | Express.js |
| Backend Language | TypeScript |
| Testing | Vitest and configured test utilities |
| Version Control | Git and GitHub |

Refer to the root and individual package files for exact dependency versions.

---

## 4. System Architecture

CrashScope uses a frontend-backend architecture.

```text
                  USER
                    |
                    v
             REACT FRONTEND
                    |
                    v
              BACKEND API
                    |
                    v
            EXPRESS APPLICATION
                    |
          +---------+----------+
          |         |          |
          v         v          v
        PARSER   MATCHER    IMPORTER
          |         |          |
          +---------+----------+
                    |
                    v
              ISSUE MANAGEMENT
                    |
         +----------+-----------+
         |          |           |
         v          v           v
      LIFECYCLE  STATISTICS  PRIORITY
         |          |           |
         +----------+-----------+
                    |
                    v
              API RESPONSE
                    |
                    v
             REACT DASHBOARD
```

**Backend responsibility:** Parsing, validation, duplicate detection, issue matching, lifecycle management, and statistics.

**Frontend responsibility:** File upload interactions, dashboard rendering, issue exploration, and displaying backend results.

---

## 5. Repository Structure

```text
crashscope-crash-report-categoriser/
│
├── client/
│   ├── index.html
│   ├── package.json
│   ├── .env.example
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── vite.config.ts
│   │
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       ├── style.css
│       └── vite-env.d.ts
│
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── results/
│   │   └── evaluation.json
│   │
│   └── src/
│       ├── app.ts
│       ├── index.ts
│       ├── evaluate.ts
│       │
│       ├── core/
│       │   ├── parser.ts
│       │   ├── parser.test.ts
│       │   ├── matcher.ts
│       │   ├── matcher.test.ts
│       │   └── types.ts
│       │
│       ├── models/
│       │   ├── IssueModel.ts
│       │   └── StateSnapshot.ts
│       │
│       ├── routes/
│       │   ├── api.ts
│       │   └── api.test.ts
│       │
│       └── services/
│           ├── importer.ts
│           ├── importer.test.ts
│           └── store.ts
│
├── scripts/
│   └── inspect-dataset.py
│
├── tests/
│   └── README.md
│
├── docs/
│   └── SCREEN_RECORDING_GUIDE.md
│
├── .env.example
├── .gitignore
├── .prettierrc.json
├── eslint.config.js
├── package.json
├── package-lock.json
├── README.md
├── DESIGN.md
└── LICENSE
```

### Important Source Files

| File | Purpose |
|---|---|
| `client/src/App.tsx` | Main React application and dashboard. |
| `client/src/main.tsx` | Frontend entry point. |
| `client/src/style.css` | Frontend styling. |
| `server/src/app.ts` | Express application setup. |
| `server/src/index.ts` | Backend entry point. |
| `server/src/core/parser.ts` | Report parsing and validation. |
| `server/src/core/matcher.ts` | Issue fingerprinting and matching. |
| `server/src/core/types.ts` | Core TypeScript definitions. |
| `server/src/services/importer.ts` | Weekly report import processing. |
| `server/src/services/store.ts` | Application state and storage logic. |
| `server/src/models/IssueModel.ts` | Issue model. |
| `server/src/models/StateSnapshot.ts` | State snapshot model. |
| `server/src/routes/api.ts` | API route definitions. |
| `server/src/evaluate.ts` | Offline evaluation implementation. |
| `server/results/evaluation.json` | Evaluation results artifact. |
| `scripts/inspect-dataset.py` | Dataset inspection utility. |
| `DESIGN.md` | Engineering design decisions. |
| `docs/SCREEN_RECORDING_GUIDE.md` | Demonstration guide. |

---

## 6. Prerequisites

Install the following software:

- Node.js 20 or newer.
- npm.
- Git.
- A modern web browser.

Verify installation:

```bash
node --version
npm --version
git --version
```

---

## 7. Installation

### Step 1: Clone the repository

```bash
git clone https://github.com/meghasainia21/crashscope-crash-report-categoriser.git
```

### Step 2: Navigate to the project directory

```bash
cd crashscope-crash-report-categoriser
```

### Step 3: Install dependencies

```bash
npm install
```

### Step 4: Configure environment variables

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux:

```bash
cp .env.example .env
```

Check `.env.example` for the environment variables required by the application.

> Never commit actual secrets or private credentials.

---

## 8. Running the Application

Start the frontend and backend using the root development command:

```bash
npm run dev
```

The local development services are available at:

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:4000 |

Open the frontend URL in your browser.

Verify that the dashboard indicates a successful backend API connection.

Keep the development terminal running while using the application.

---

## 9. Processing the Four Weekly Datasets

The assignment provides four weekly TXT files:

```text
reports-week1.txt
reports-week2.txt
reports-week3.txt
reports-week4.txt
```

The application must process them in chronological order.

### Step 1: Start the application

```bash
npm run dev
```

### Step 2: Open the application

```text
http://localhost:5173
```

### Step 3: Import Week 1

Upload `reports-week1.txt`.

Review:

- Number of reports added.
- Duplicate reports.
- Invalid reports.
- Newly created issues.
- Issue details and statistics.

### Step 4: Import Week 2

Upload `reports-week2.txt` without resetting the application.

Review:

- New issues.
- Ongoing issues.
- Updated report counts.
- Updated affected-user counts.

### Step 5: Import Week 3

Upload `reports-week3.txt`.

Review:

- Ongoing issues.
- Quiet issues.
- Cumulative statistics.

### Step 6: Import Week 4

Upload `reports-week4.txt`.

Review:

- Reappearing issues marked BACK.
- Current issue prioritisation.
- Updated cumulative statistics.
- Import history.

### Important Evaluation Rule

> **Never reset between weekly files.**

The assignment requires the application to maintain state across consecutive imports.

Reset only when beginning a completely new evaluation run.

---

## 10. Expected Lifecycle Behaviour

The following sequence is an important assignment validation scenario:

```text
Week 1:
Issue A -> NEW

Week 2:
Issue A -> ONGOING

Week 3:
Issue A -> QUIET

Week 4:
Issue A -> BACK
```

This verifies that lifecycle status is calculated using the current and previous import history.

Issue statistics must remain cumulative even when the issue becomes QUIET.

---

## 11. Testing

The repository includes automated test files:

```text
server/src/core/parser.test.ts
server/src/core/matcher.test.ts
server/src/routes/api.test.ts
server/src/services/importer.test.ts
```

To inspect available project scripts:

```bash
npm run
```

Run the test command configured in the root `package.json`.

Important areas to validate:

**Parser**

- Valid reports.
- Missing mandatory fields.
- Missing user IDs.
- Invalid timestamps.
- Empty stack traces.
- Multiple reports in one file.
- Malformed records.
- LF and CRLF formats.

**Duplicate Detection**

- Duplicate IDs within one file.
- Duplicate IDs across weekly files.
- Repeated imports.

**Issue Categorisation**

- Similar stack traces.
- Different line numbers.
- Dynamic exception messages.
- Different releases.
- Renamed or moved code.
- Wrapped exceptions.
- Distinct underlying bugs.

**Lifecycle**

- NEW.
- ONGOING.
- QUIET.
- BACK.
- Multiple consecutive imports.
- Reset behaviour.

**Statistics and Prioritisation**

- Report counts.
- Unique-user counts.
- Anonymous reports.
- Affected releases.
- First and last timestamps.
- Current impact ranking.

---

## 12. Offline Grouping Evaluation

The assignment includes:

```text
labelled-sample.txt
```

This dataset contains ground-truth `issue_id` labels for evaluating grouping accuracy.

CrashScope includes the evaluation implementation at:

```text
server/src/evaluate.ts
```

Related files:

```text
server/results/evaluation.json
scripts/inspect-dataset.py
```

The evaluation should compare predicted groupings against ground-truth labels.

Useful metrics include:

- Pairwise precision.
- Pairwise recall.
- Pairwise F1-score.
- False merges.
- False splits.

Ground-truth `issue_id` values must only be used for offline evaluation. They must not be used as input to the production categorisation engine.

The original labelled dataset is not included in the repository. Provide it at the location expected by the evaluator before running the evaluation.

Inspect available commands:

```bash
npm run
```

Use the configured evaluation script and its documented dataset path.

---

## 13. API Structure

The backend API implementation is located at:

```text
server/src/routes/api.ts
```

The application entry points are:

```text
server/src/app.ts
server/src/index.ts
```

The backend handles report import requests and provides the application data needed by the frontend.

The importer and issue-management logic are located in:

```text
server/src/services/importer.ts
server/src/services/store.ts
```

Refer to the route implementation for the exact endpoints, HTTP methods, request formats, and response structures.

---

## 14. Design Decisions

Detailed engineering decisions are documented in [`DESIGN.md`](./DESIGN.md).

The document addresses all four major assignment questions:

1. **Same Issue:** How the categorisation engine identifies reports from the same underlying defect.
2. **Importance:** How current issue impact is measured and prioritised.
3. **Identity:** How issue identity is maintained across releases and code changes.
4. **Scale:** Potential bottlenecks and architectural improvements when report volume increases by 1,000 times.

It also explains selected approaches, rejected alternatives, trade-offs, and available evaluation evidence.

---

## 15. Screenshots and Demonstration

The application can be demonstrated using the following workflow:

1. Open the dashboard.
2. Import the first weekly report file.
3. Display the resulting issues and statuses.
4. Import the second weekly report file without resetting.
5. Display updated statuses and statistics.
6. Open an individual issue.
7. Inspect its associated reports and stack trace.
8. Show import history.

Additional screenshots can be added below.

### Dashboard

<img width="947" height="410" alt="Screenshot 2026-12-20 183649" src="https://github.com/user-attachments/assets/ba46cf9c-4c17-449a-a575-dee8e04da8d4" />


### Weekly Import

<img width="936" height="401" alt="Screenshot 2026-12-20 183739" src="https://github.com/user-attachments/assets/ffe5bf5f-59d8-42d0-a713-c46dce74910d" />



### Issue Details

<img width="948" height="404" alt="Screenshot 2026-12-20 183718" src="https://github.com/user-attachments/assets/5d98dd1a-575f-407d-bdd2-42dc4947696d" />

### Import History

<img width="947" height="398" alt="Screenshot 2026-12-20 183701" src="https://github.com/user-attachments/assets/4deda28e-7edd-41e9-b80f-a2141189b5b6" />



Recording instructions: [`docs/SCREEN_RECORDING_GUIDE.md`](./docs/SCREEN_RECORDING_GUIDE.md)

---

## 16. Operating System and Development Environment

Development environment:

| Component | Environment |
|---|---|
| Operating System | Windows |
| Code Editor | Visual Studio Code |
| Runtime | Node.js |
| Package Manager | npm |
| Version Control | Git |
| Repository Hosting | GitHub |

---

## 17. AI Tool Usage

AI assistance was used during development for:

- Understanding the assignment requirements.
- Implementation guidance.
- Debugging and troubleshooting.
- Understanding project setup and development workflows.
- Documentation preparation.

The final implementation and its behaviour should be evaluated through the submitted source code, tests, and demonstration.

---

## 18. Assumptions and Limitations

- Input files follow the specified crash report format.
- Report IDs are used to identify duplicate reports.
- Reports without user IDs are valid when all other mandatory fields are present.
- Anonymous reports contribute to report counts but not unique-user counts.
- Issue lifecycle depends on chronological import order.
- Previous import state must be retained between weekly uploads.
- Ground-truth labels are reserved for offline evaluation.
- Grouping accuracy depends on the quality of fingerprints and matching decisions.
- The application should be evaluated on unseen datasets to assess generalisation.
- Performance at substantially larger scale requires additional profiling and optimisation.



## 20. Final Note

CrashScope transforms large collections of raw crash reports into structured issues that developers can investigate and prioritise.

Its primary engineering goals are accurate issue grouping, stable issue identity, correct lifecycle tracking, reliable data processing, and meaningful impact-based prioritisation.

**Built to make crash report analysis more structured, explainable, and actionable.**
