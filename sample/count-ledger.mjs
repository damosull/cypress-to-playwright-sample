// Counts LEDGER.md's rows by section and mark, for the README's ledger table.
//
//   node sample/count-ledger.mjs      -> evidence/ledger-counts.json
//
// A ledger row is a table row whose first cell is an id: S1..S12 for the shared set-up, 1.1..5.n
// for the tests. Its mark is the first cell that is one of the four categories.
import fs from "node:fs";

const marks = [
  "moved",
  "moved and made stricter",
  "covered at a cheaper layer",
  "dropped and flagged",
];
const sections = {
  S: "Shared set-up",
  1: "Test 1",
  2: "Test 2",
  3: "Test 3",
  4: "Test 4",
  5: "Test 5",
};

const counts = {};
for (const name of [...Object.values(sections), "All"]) {
  counts[name] = { rows: 0, percy: 0, ...Object.fromEntries(marks.map((m) => [m, 0])) };
}

const problems = [];
for (const line of fs.readFileSync("LEDGER.md", "utf8").split("\n")) {
  // Split on pipes that are not escaped (a cell may hold "\|").
  const cells = line.split(/(?<!\\)\|/).map((c) => c.trim());
  const id = cells[1] ?? "";
  const match = /^(S)\d+$|^([1-5])\.\d+$/.exec(id);
  if (!line.startsWith("|") || !match) continue;
  const section = sections[match[1] ?? match[2]];
  const mark = cells.find((c) => marks.includes(c));
  if (!mark) {
    problems.push(`${id}: no mark`);
    continue;
  }
  for (const name of [section, "All"]) {
    counts[name].rows += 1;
    counts[name][mark] += 1;
    if (mark === "dropped and flagged" && /Percy/.test(line)) counts[name].percy += 1;
  }
}

if (problems.length > 0) {
  console.error(`count-ledger.mjs: ${problems.join("; ")}`);
  process.exit(1);
}
fs.writeFileSync("evidence/ledger-counts.json", `${JSON.stringify(counts, null, 2)}\n`);
process.stdout.write(
  Object.entries(counts)
    .map(
      ([name, c]) =>
        `${name}: ${c.rows} rows, ${marks.map((m) => c[m]).join(" / ")}, Percy ${c.percy}`
    )
    .join("\n") + "\n"
);
