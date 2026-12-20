# Assignment demo recording guide (3–5 minutes)

1. **Start-up (15 sec):** show the terminal running `npm run dev`; open the dashboard and `/api/health`.
2. **Overview (30 sec):** explain the metric cards, lifecycle counts, weekly chart and current-impact top issues. Start with an empty state if possible.
3. **Import (45 sec):** upload week 1. Show added, duplicate, invalid and created-issue counts. Explain that parsing/matching happens in the API.
4. **Issue explorer (40 sec):** search an exception, filter by status, show current impact and cumulative reports/users.
5. **Issue details (40 sec):** open an issue; show stable UUID, releases, first/last seen, example stack and matching evidence. Explain anonymous reports.
6. **Lifecycle (45 sec):** upload weeks 2, 3 and 4 in order. Show ongoing, quiet and back transitions for recurring issues.
7. **Evaluation and tests (35 sec):** run `npm test` and `npm run evaluate` from the project root; show pairwise metrics and output JSON.
8. **Reset (15 sec):** click reset, confirm, and show that issues/import history clear.

Do not show credentials or personal data. Use the supplied dataset and report the actual test/evaluation output from your run; do not narrate unverified metrics as facts.
