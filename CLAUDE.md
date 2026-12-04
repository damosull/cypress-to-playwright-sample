@AGENTS.md

For Claude Code: the conventions above are the whole of it. Before handing back a change to
`playwright/`, run `npx tsc --noEmit -p playwright`, `npx eslint playwright`, `npx prettier --check
playwright` and the suite in all four projects, and keep LEDGER.md in step with the tests' line
numbers.
