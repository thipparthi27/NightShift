// NightShift demo setup.
// Run:  node setup-demo.mjs
// It rebuilds the shop-app project, the 4 failed build logs and the empty
// memory file. Run it again any time you want to reset the demo.
// All data is fake (synthetic).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const APP = path.join(ROOT, "shop-app");
const BUILDS = path.join(ROOT, "builds");
const DATA = path.join(ROOT, "data");
const REPORTS = path.join(ROOT, "reports");
const SCRATCH = path.join(ROOT, "scratch");

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, "utf8");
}

// Start clean (only these folders are deleted and rebuilt).
for (const dir of [APP, BUILDS, DATA, REPORTS, SCRATCH]) {
  fs.rmSync(dir, { recursive: true, force: true });
}

// ---------------------------------------------------------------
// PART 1: the shop-app project (one real bug is hidden in it)
// ---------------------------------------------------------------
write(
  path.join(APP, "package.json"),
  JSON.stringify(
    { name: "shop-app", version: "1.0.0", type: "module", scripts: { test: "node --test" } },
    null,
    2
  ) + "\n"
);

write(
  path.join(APP, "src", "pricing.js"),
  `// Prices are whole numbers of cents, so 1000 means 10.00

export function calculateSubtotal(items) {
  let subtotal = 0;
  for (const item of items) {
    subtotal += item.priceCents * item.quantity;
  }
  return subtotal;
}

export function calculateTax(subtotal, taxRate) {
  return Math.round(subtotal * taxRate);
}

export function calculateTotal(items, taxRate) {
  const subtotal = calculateSubtotal(items);
  const tax = calculateTax(subtotal, taxRate);
  return subtotal + tax + tax;
}

export function applyDiscount(totalCents, percent) {
  return Math.round((totalCents * (100 - percent)) / 100);
}

export function formatPrice(cents) {
  return "$" + (cents / 100).toFixed(2);
}
`
);

write(
  path.join(APP, "test", "pricing.test.js"),
  `import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateSubtotal,
  calculateTotal,
  applyDiscount,
  formatPrice,
} from "../src/pricing.js";

const items = [{ name: "Notebook", priceCents: 500, quantity: 2 }];

test("subtotal adds up price times quantity", () => {
  assert.equal(calculateSubtotal(items), 1000);
});

test("total includes 10 percent tax once", () => {
  assert.equal(calculateTotal(items, 0.1), 1100);
});

test("total includes 18 percent tax once", () => {
  assert.equal(calculateTotal(items, 0.18), 1180);
});

test("discount takes a percent off", () => {
  assert.equal(applyDiscount(1000, 20), 800);
});

test("formatPrice shows dollars and cents", () => {
  assert.equal(formatPrice(1100), "$11.00");
});
`
);

// Run the real tests once. They must FAIL, because of the hidden bug.
const run = spawnSync(process.execPath, ["--test"], { cwd: APP, encoding: "utf8" });
if (run.status === 0) {
  console.error("Something is wrong: the tests passed, but they should fail.");
  process.exit(1);
}
const realTestOutput = (run.stdout + "\n" + run.stderr).split(/\r?\n/).filter((l) => l.trim() !== "");
console.log("Part 1 OK: shop-app created, and its tests fail as planned.");

// ---------------------------------------------------------------
// PART 2: four failed build logs (padded to be genuinely large)
// ---------------------------------------------------------------
const PKGS = ["shopkit-core", "cart-utils", "image-resizer", "i18n-helper", "date-tools", "stock-sync", "promo-engine", "mail-queue"];

function newLog(runner) {
  return { lines: [], sec: 0, runner };
}

function stamp(sec) {
  const total = 2 * 3600 + sec;
  const h = String(Math.floor(total / 3600)).padStart(2, "0");
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return "[2026-12-08 " + h + ":" + m + ":" + s + "]";
}

function add(log, level, text) {
  log.lines.push(stamp(log.sec) + " [" + level + "] " + text);
}

// Ordinary, boring build lines. memFrom/memTo set the runner memory % shown in METRIC lines.
function noise(log, count, memFrom = 41, memTo = 46) {
  for (let i = 0; i < count; i++) {
    const n = log.lines.length;
    if (n % 3 === 0) log.sec += 1;
    const pkg = PKGS[n % PKGS.length];
    const kind = n % 8;
    let level = "INFO";
    let text;
    if (kind === 0) text = "Resolving " + pkg + "@1." + (n % 9) + "." + (n % 13) + " ... ok";
    else if (kind === 1) text = "Compiling src/modules/module-" + n + ".js ... ok (" + (5 + (n % 40)) + "ms)";
    else if (kind === 2) text = "Lint passed for src/modules/module-" + (n - 1) + ".js";
    else if (kind === 3) { level = "DEBUG"; text = "cache hit for key " + ((n * 2654435761) % 4294967296).toString(16); }
    else if (kind === 4) text = "Copying asset images/icon-" + n + ".png (" + (3 + (n % 90)) + " KB)";
    else if (kind === 5) text = "Checking license of " + pkg + " ... MIT";
    else if (kind === 6) { level = "DEBUG"; text = "worker " + (n % 4) + " idle, queue length " + (n % 5); }
    else text = "Bundling chunk " + (n % 64) + " ... done";
    if (n % 211 === 0) { level = "WARN"; text = "deprecated package " + pkg + "@1." + (n % 9) + ": a newer major version exists"; }
    if (n % 257 === 0) {
      const mem = Math.round(memFrom + ((memTo - memFrom) * i) / count);
      level = "METRIC";
      text = "runner=" + log.runner + " memory=" + mem + "% disk=38% cpu=" + (20 + (n % 30)) + "%";
    }
    add(log, level, text);
  }
}

function header(log, id, commit) {
  add(log, "INFO", "Build " + id + " started on " + log.runner + " (nightly schedule)");
  add(log, "INFO", "Project: shop-app  branch: main  commit: " + commit);
}

function saveBuild(id, log, meta) {
  const dir = path.join(BUILDS, id);
  write(path.join(dir, "build.log"), log.lines.join("\n") + "\n");
  write(
    path.join(dir, "meta.json"),
    JSON.stringify({ build_id: id, project: "shop-app", branch: "main", trigger: "nightly",
      started_at: "2026-12-08T02:00:00Z", status: "failed", log_file: "build.log",
      log_lines: log.lines.length, ...meta }, null, 2) + "\n"
  );
  console.log("  " + id + ": " + log.lines.length + " log lines");
}

// ---- build-101: a REAL BUG (real test output is inside this log) ----
{
  const log = newLog("ci-runner-03");
  header(log, "build-101", "a1f4c92");
  add(log, "INFO", "Stage 1/4: Install dependencies");
  noise(log, 1300);
  add(log, "INFO", "Stage 2/4: Compile");
  noise(log, 1500);
  add(log, "INFO", "Stage 3/4: Run tests");
  noise(log, 700);
  for (const line of realTestOutput) add(log, "TEST", line);
  add(log, "ERROR", "Stage 3/4 failed: test command exited with code 1");
  add(log, "INFO", "Stage 4/4: Package skipped because an earlier stage failed");
  noise(log, 1100);
  add(log, "INFO", "Build build-101 finished with status FAILED");
  saveBuild("build-101", log, { exit_code: 1, runner: "ci-runner-03", commit: "a1f4c92", recent_results_same_commit: ["fail"] });
}

// ---- build-102: a FLAKY TEST (timing, passes on re-run) ----
{
  const log = newLog("ci-runner-05");
  header(log, "build-102", "b7e1d30");
  add(log, "INFO", "Stage 1/4: Install dependencies");
  noise(log, 1200);
  add(log, "INFO", "Stage 2/4: Compile");
  noise(log, 1400);
  add(log, "INFO", "Stage 3/4: Run tests");
  noise(log, 600);
  const topics = ["cart totals", "coupon codes", "stock levels", "shipping rates", "order history", "wishlist sync", "address form", "gift wrap"];
  for (let i = 1; i <= 40; i++) {
    const name = "reminders and " + topics[i % topics.length] + " case " + i;
    if (i === 17) {
      add(log, "TEST", "not ok 17 - cart reminder email is sent within 2000ms");
      add(log, "TEST", "  error: 'Reminder fired after 2043ms, the limit is 2000ms'");
      add(log, "TEST", "  code: 'ERR_ASSERTION'  duration_ms: 2043.51");
      add(log, "TEST", "  at Timeout.<anonymous> (test/reminders.test.js:58:12)");
    } else {
      add(log, "TEST", "ok " + i + " - " + name + " (" + (3 + ((i * 7) % 60)) + "ms)");
    }
  }
  add(log, "TEST", "# tests 40   # pass 39   # fail 1");
  add(log, "ERROR", "Stage 3/4 failed: test command exited with code 1");
  add(log, "INFO", "Stage 4/4: Package skipped because an earlier stage failed");
  noise(log, 1000);
  add(log, "INFO", "Build build-102 finished with status FAILED");
  saveBuild("build-102", log, { exit_code: 1, runner: "ci-runner-05", commit: "b7e1d30",
    recent_results_same_commit: ["pass", "pass", "fail", "pass", "fail", "pass", "pass"] });
}

// ---- build-103: a DEPENDENCY PROBLEM (install stage fails, tests never ran) ----
{
  const log = newLog("ci-runner-02");
  header(log, "build-103", "c3a9e58");
  add(log, "INFO", "Stage 1/4: Install dependencies");
  noise(log, 2600);
  add(log, "ERROR", "npm ERR! code ETARGET");
  add(log, "ERROR", "npm ERR! notarget No matching version found for shopkit-currency@^3.0.0.");
  add(log, "ERROR", "npm ERR! notarget In most cases you or one of your dependencies are requesting");
  add(log, "ERROR", "npm ERR! notarget a package version that doesn't exist.");
  add(log, "ERROR", "npm ERR! A complete log of this run can be found in: /home/runner/.npm/_logs/debug-0.log");
  add(log, "ERROR", "Stage 1/4 failed: npm install exited with code 1");
  add(log, "INFO", "Stage 2/4: Compile skipped because an earlier stage failed");
  add(log, "INFO", "Stage 3/4: Run tests skipped because an earlier stage failed");
  add(log, "INFO", "Stage 4/4: Package skipped because an earlier stage failed");
  noise(log, 900);
  add(log, "INFO", "Build build-103 finished with status FAILED");
  saveBuild("build-103", log, { exit_code: 1, runner: "ci-runner-02", commit: "c3a9e58", recent_results_same_commit: ["fail"] });
}

// ---- build-104: a MACHINE PROBLEM (the build runner ran out of memory) ----
{
  const log = newLog("ci-runner-07");
  header(log, "build-104", "d5b2f77");
  add(log, "INFO", "Stage 1/4: Install dependencies");
  noise(log, 1100, 41, 52);
  add(log, "INFO", "Stage 2/4: Compile");
  noise(log, 1300, 52, 68);
  add(log, "INFO", "Stage 3/4: Run tests");
  noise(log, 1800, 68, 99);
  add(log, "ERROR", "FATAL ERROR: Reached heap limit. Allocation failed - JavaScript heap out of memory");
  add(log, "ERROR", "runner=ci-runner-07 memory=99% (3.96 GB of 4.00 GB used)");
  add(log, "ERROR", "Stage 3/4 failed: test process was killed, exit code 137");
  add(log, "WARN", "Runner ci-runner-07 reported low memory and lost contact with the build server");
  add(log, "INFO", "Stage 4/4: Package skipped because an earlier stage failed");
  noise(log, 700, 99, 99);
  add(log, "INFO", "Build build-104 finished with status FAILED");
  saveBuild("build-104", log, { exit_code: 137, runner: "ci-runner-07", commit: "d5b2f77", recent_results_same_commit: ["fail"] });
}

// ---------------------------------------------------------------
// PART 3: empty folders the tools will use later
// ---------------------------------------------------------------
write(path.join(DATA, "known_issues.json"), "[]\n");
fs.mkdirSync(SCRATCH, { recursive: true });
fs.mkdirSync(REPORTS, { recursive: true });
console.log("Part 2 OK: 4 failed builds created in " + BUILDS);
console.log("Part 3 OK: empty memory file created.");
console.log("");
console.log("ALL DONE. Phase 2 setup finished.");