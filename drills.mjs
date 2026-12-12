// NightShift drills. Run these from C:\nightshift:
//   node drills.mjs reset          (back to the starting demo: bug in place, memory empty)
//   node drills.mjs two-bugs       (reset + a SECOND hidden bug, so the first fix only half works)
//   node drills.mjs missing-log    (reset + the log of build-102 is deleted)
//   node drills.mjs night2         (keeps memory and the fixed code, replaces the builds with 3 new ones)
// All data is fake (synthetic).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const APP = path.join(ROOT, "shop-app");
const BUILDS = path.join(ROOT, "builds");
const MEMORY = path.join(ROOT, "data", "known_issues.json");
const command = process.argv[2];

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, "utf8");
}

function resetDemo() {
  const r = spawnSync(process.execPath, [path.join(ROOT, "setup-demo.mjs")], { encoding: "utf8" });
  if (r.status !== 0) {
    console.error("The reset failed. Make sure setup-demo.mjs is in " + ROOT);
    console.error(r.stdout + r.stderr);
    process.exit(1);
  }
  console.log("Demo reset: bug in place, memory empty, 4 failed builds created.");
}

// ---------------------------------------------------------------
if (command === "reset") {
  resetDemo();
} else if (command === "two-bugs") {
  resetDemo();
  const file = path.join(APP, "src", "pricing.js");
  const src = fs.readFileSync(file, "utf8");
  const needle = "(totalCents * (100 - percent))";
  if (!src.includes(needle)) {
    console.error("Could not find the line to change in shop-app/src/pricing.js");
    process.exit(1);
  }
  fs.writeFileSync(file, src.replace(needle, "(totalCents * (100 + percent))"), "utf8");
  console.log("Drill ready: shop-app now has TWO bugs (tax added twice, and the discount goes the wrong way).");
  console.log("Fixing only the tax bug will leave one test failing.");
} else if (command === "missing-log") {
  resetDemo();
  fs.rmSync(path.join(BUILDS, "build-102", "build.log"), { force: true });
  console.log("Drill ready: the log file of build-102 is missing.");
} else if (command === "night2") {
  night2();
} else {
  console.log("Use one of: reset, two-bugs, missing-log, night2");
  process.exit(1);
}

// ---------------------------------------------------------------
// Night 2: new failed builds. Two of them repeat problems from night 1.
// ---------------------------------------------------------------
function night2() {
  if (!fs.existsSync(APP)) {
    console.error("shop-app is missing. Run: node drills.mjs reset");
    process.exit(1);
  }
  let memoryCount = 0;
  try {
    memoryCount = JSON.parse(fs.readFileSync(MEMORY, "utf8")).length;
  } catch {
    memoryCount = 0;
  }
  if (memoryCount === 0) {
    console.log("WARNING: NightShift's memory is empty. Do a normal night-1 run first (reset, run, approve),");
    console.log("so that night 2 has something to remember. Building the night-2 builds anyway.");
  }

  const PKGS = ["shopkit-core", "cart-utils", "image-resizer", "i18n-helper", "date-tools", "stock-sync", "promo-engine", "mail-queue"];
  const newLog = (runner) => ({ lines: [], sec: 0, runner });
  const stamp = (sec) => {
    const total = 2 * 3600 + sec;
    const h = String(Math.floor(total / 3600)).padStart(2, "0");
    const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
    const s = String(total % 60).padStart(2, "0");
    return "[2026-12-09 " + h + ":" + m + ":" + s + "]";
  };
  const add = (log, level, text) => log.lines.push(stamp(log.sec) + " [" + level + "] " + text);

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

  const header = (log, id, commit) => {
    add(log, "INFO", "Build " + id + " started on " + log.runner + " (nightly schedule)");
    add(log, "INFO", "Project: shop-app  branch: main  commit: " + commit);
  };

  function saveBuild(id, log, meta) {
    const dir = path.join(BUILDS, id);
    write(path.join(dir, "build.log"), log.lines.join("\n") + "\n");
    write(
      path.join(dir, "meta.json"),
      JSON.stringify({ build_id: id, project: "shop-app", branch: "main", trigger: "nightly",
        started_at: "2026-12-09T02:00:00Z", status: "failed", log_file: "build.log",
        log_lines: log.lines.length, ...meta }, null, 2) + "\n"
    );
    console.log("  " + id + ": " + log.lines.length + " log lines");
  }

  fs.rmSync(BUILDS, { recursive: true, force: true });

  // build-201: the SAME flaky test as night 1 (build-102)
  {
    const log = newLog("ci-runner-04");
    header(log, "build-201", "f1c2a09");
    add(log, "INFO", "Stage 1/4: Install dependencies");
    noise(log, 1100);
    add(log, "INFO", "Stage 2/4: Compile");
    noise(log, 1300);
    add(log, "INFO", "Stage 3/4: Run tests");
    noise(log, 650);
    const topics = ["cart totals", "coupon codes", "stock levels", "shipping rates", "order history", "wishlist sync", "address form", "gift wrap"];
    for (let i = 1; i <= 40; i++) {
      if (i === 17) {
        add(log, "TEST", "not ok 17 - cart reminder email is sent within 2000ms");
        add(log, "TEST", "  error: 'Reminder fired after 2061ms, the limit is 2000ms'");
        add(log, "TEST", "  code: 'ERR_ASSERTION'  duration_ms: 2061.12");
        add(log, "TEST", "  at Timeout.<anonymous> (test/reminders.test.js:58:12)");
      } else {
        add(log, "TEST", "ok " + i + " - reminders and " + topics[i % topics.length] + " case " + i + " (" + (3 + ((i * 7) % 60)) + "ms)");
      }
    }
    add(log, "TEST", "# tests 40   # pass 39   # fail 1");
    add(log, "ERROR", "Stage 3/4 failed: test command exited with code 1");
    add(log, "INFO", "Stage 4/4: Package skipped because an earlier stage failed");
    noise(log, 900);
    add(log, "INFO", "Build build-201 finished with status FAILED");
    saveBuild("build-201", log, { exit_code: 1, runner: "ci-runner-04", commit: "f1c2a09",
      recent_results_same_commit: ["pass", "fail", "pass", "pass", "pass"] });
  }

  // build-202: the SAME runner runs out of memory again (like build-104)
  {
    const log = newLog("ci-runner-07");
    header(log, "build-202", "e7d3b14");
    add(log, "INFO", "Stage 1/4: Install dependencies");
    noise(log, 1000, 43, 54);
    add(log, "INFO", "Stage 2/4: Compile");
    noise(log, 1200, 54, 70);
    add(log, "INFO", "Stage 3/4: Run tests");
    noise(log, 1700, 70, 99);
    add(log, "ERROR", "FATAL ERROR: Reached heap limit. Allocation failed - JavaScript heap out of memory");
    add(log, "ERROR", "runner=ci-runner-07 memory=99% (3.97 GB of 4.00 GB used)");
    add(log, "ERROR", "Stage 3/4 failed: test process was killed, exit code 137");
    add(log, "WARN", "Runner ci-runner-07 reported low memory and lost contact with the build server");
    add(log, "INFO", "Stage 4/4: Package skipped because an earlier stage failed");
    noise(log, 650, 99, 99);
    add(log, "INFO", "Build build-202 finished with status FAILED");
    saveBuild("build-202", log, { exit_code: 137, runner: "ci-runner-07", commit: "e7d3b14", recent_results_same_commit: ["fail"] });
  }

  // build-203: a NEW dependency problem (a different package than night 1)
  {
    const log = newLog("ci-runner-02");
    header(log, "build-203", "9ab4c62");
    add(log, "INFO", "Stage 1/4: Install dependencies");
    noise(log, 2400);
    add(log, "ERROR", "npm ERR! code ETARGET");
    add(log, "ERROR", "npm ERR! notarget No matching version found for shopkit-tax@^2.0.0.");
    add(log, "ERROR", "npm ERR! notarget In most cases you or one of your dependencies are requesting");
    add(log, "ERROR", "npm ERR! notarget a package version that doesn't exist.");
    add(log, "ERROR", "Stage 1/4 failed: npm install exited with code 1");
    add(log, "INFO", "Stage 2/4: Compile skipped because an earlier stage failed");
    add(log, "INFO", "Stage 3/4: Run tests skipped because an earlier stage failed");
    add(log, "INFO", "Stage 4/4: Package skipped because an earlier stage failed");
    noise(log, 800);
    add(log, "INFO", "Build build-203 finished with status FAILED");
    saveBuild("build-203", log, { exit_code: 1, runner: "ci-runner-02", commit: "9ab4c62", recent_results_same_commit: ["fail"] });
  }

  console.log("Night 2 ready: 3 new failed builds (flaky test again, same runner out of memory again, one NEW dependency problem).");
  console.log("Memory entries kept from night 1: " + memoryCount);
}