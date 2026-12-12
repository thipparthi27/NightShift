// NightShift tool logic. No outside libraries, only Node's built-in modules.
// server.mjs wraps these functions as MCP tools. test-tools.mjs tests them directly.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUILDS = path.join(ROOT, "builds");
const APP = path.join(ROOT, "shop-app");
const SCRATCH = path.join(ROOT, "scratch");
const SCRATCH_APP = path.join(SCRATCH, "shop-app");
const DATA = path.join(ROOT, "data");
const REPORTS = path.join(ROOT, "reports");
const MEMORY_FILE = path.join(DATA, "known_issues.json");
const AUDIT_FILE = path.join(DATA, "audit.log");

export class ToolError extends Error {}

// Things the server remembers while it is running.
const state = {
  scratchPatch: null, // the one patch currently applied in the scratch copy
  testsBefore: null, // test result of the scratch copy BEFORE any patch
  verified: new Map(), // patch id -> evidence that the patch passed the tests
};

// ---------- small helpers ----------

function truncate(text, max) {
  return text.length > max ? text.slice(0, max) + " ...[cut]" : text;
}

function resolveInside(base, rel, allowedTop) {
  if (typeof rel !== "string" || rel.trim() === "" || rel.includes("\0")) {
    throw new ToolError("A file path is required, like src/pricing.js.");
  }
  const norm = rel.replace(/\\/g, "/");
  if (norm.startsWith("/") || /^[A-Za-z]:/.test(norm) || norm.split("/").includes("..")) {
    throw new ToolError("The path must be relative and stay inside the project.");
  }
  if (!allowedTop.includes(norm.split("/")[0])) {
    throw new ToolError("Only files under " + allowedTop.join(" or ") + " are allowed here.");
  }
  const full = path.resolve(base, norm);
  if (!full.startsWith(path.resolve(base) + path.sep)) {
    throw new ToolError("The path must stay inside the project.");
  }
  return { full, norm };
}

function buildDir(buildId) {
  if (typeof buildId !== "string" || !/^build-\d{1,6}$/.test(buildId)) {
    throw new ToolError("Invalid build_id. Use a name like build-101.");
  }
  const dir = path.join(BUILDS, buildId);
  if (!fs.existsSync(dir)) {
    throw new ToolError("No such build: " + buildId + ". Call list_failed_builds to see valid ids.");
  }
  return dir;
}

function readLogLines(buildId) {
  const file = path.join(buildDir(buildId), "build.log");
  if (!fs.existsSync(file)) throw new ToolError("The log file for " + buildId + " is missing.");
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

function patchId(file, oldText, newText) {
  return crypto.createHash("sha256").update(file + "\0" + oldText + "\0" + newText).digest("hex").slice(0, 12);
}

function replaceOnce(fullPath, oldText, newText) {
  if (!fs.existsSync(fullPath)) throw new ToolError("That file does not exist.");
  if (typeof oldText !== "string" || oldText === "") throw new ToolError("old_text must not be empty.");
  if (typeof newText !== "string") throw new ToolError("new_text is required.");
  const src = fs.readFileSync(fullPath, "utf8");
  if (src.includes("\r\n")) {
    oldText = oldText.replace(/\r?\n/g, "\r\n");
    newText = newText.replace(/\r?\n/g, "\r\n");
  }
  const first = src.indexOf(oldText);
  if (first === -1) throw new ToolError("old_text was not found in the file. Copy it exactly from read_source_file.");
  if (src.indexOf(oldText, first + 1) !== -1) {
    throw new ToolError("old_text appears more than once. Use a longer, unique piece of text.");
  }
  fs.writeFileSync(fullPath, src.slice(0, first) + newText + src.slice(first + oldText.length), "utf8");
}

function listProjectFiles(base) {
  const out = [];
  for (const top of ["src", "test"]) {
    const dir = path.join(base, top);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) out.push(top + "/" + name);
  }
  return out;
}

function loadMemory() {
  if (!fs.existsSync(MEMORY_FILE)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(MEMORY_FILE, "utf8"));
    if (!Array.isArray(data)) throw new Error("not a list");
    return data;
  } catch {
    throw new ToolError("The memory file data/known_issues.json is damaged. A human should check it.");
  }
}

// ---------- audit log + safe wrapper used by every tool ----------

function audit(tool, args, ok, message) {
  try {
    fs.mkdirSync(DATA, { recursive: true });
    const short = {};
    for (const [k, v] of Object.entries(args || {})) {
      short[k] = typeof v === "string" ? truncate(v, 120) : v;
    }
    const line = { time: new Date().toISOString(), tool, args: short, ok, message: truncate(message || "", 160) };
    fs.appendFileSync(AUDIT_FILE, JSON.stringify(line) + "\n", "utf8");
  } catch {
    // The audit log must never crash a tool.
  }
}

// Runs a tool function, records it in the audit log, and never throws.
export function runTool(name, args, fn) {
  try {
    const result = fn(args || {});
    audit(name, args, true, "ok");
    return { ok: true, result };
  } catch (e) {
    const message = e instanceof ToolError ? e.message : "Unexpected error: " + (e && e.message ? e.message : String(e));
    audit(name, args, false, message);
    return { ok: false, message };
  }
}

// ---------- READ-ONLY TOOLS ----------

export function listFailedBuilds() {
  if (!fs.existsSync(BUILDS)) throw new ToolError("The builds folder was not found. A human should run: node setup-demo.mjs");
  const builds = [];
  for (const name of fs.readdirSync(BUILDS).sort()) {
    const metaFile = path.join(BUILDS, name, "meta.json");
    if (!fs.existsSync(metaFile)) continue;
    let m;
    try {
      m = JSON.parse(fs.readFileSync(metaFile, "utf8"));
    } catch {
      continue;
    }
    if (m.status !== "failed") continue;
    builds.push({
      build_id: m.build_id,
      project: m.project,
      commit: m.commit,
      started_at: m.started_at,
      runner: m.runner,
      exit_code: m.exit_code,
      log_lines: m.log_lines,
      recent_results_same_commit: m.recent_results_same_commit,
    });
  }
  return { count: builds.length, builds };
}

export function readLogChunk({ build_id, start_line = 1, num_lines = 100 }) {
  const lines = readLogLines(build_id);
  const n = Math.min(Math.max(Math.floor(num_lines), 1), 200);
  const start = Math.max(Math.floor(start_line), 1);
  if (start > lines.length) throw new ToolError("start_line is past the end. The log has " + lines.length + " lines.");
  const slice = lines.slice(start - 1, start - 1 + n);
  const end = start + slice.length - 1;
  return {
    build_id,
    total_lines: lines.length,
    start_line: start,
    end_line: end,
    next_start_line: end < lines.length ? end + 1 : null,
    text: slice.map((l, i) => start + i + ": " + truncate(l, 400)).join("\n"),
  };
}

export function searchLog({ build_id, pattern, max_results = 20 }) {
  if (typeof pattern !== "string" || pattern.trim().length < 2) {
    throw new ToolError("pattern must be at least 2 characters.");
  }
  const lines = readLogLines(build_id);
  const needle = pattern.toLowerCase();
  const cap = Math.min(Math.max(Math.floor(max_results), 1), 50);
  const matches = [];
  let total = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].toLowerCase().includes(needle)) {
      total++;
      if (matches.length < cap) matches.push({ line: i + 1, text: truncate(lines[i], 300) });
    }
  }
  return { build_id, pattern, total_matches: total, shown: matches.length, matches };
}

export function readSourceFile({ file }) {
  const { full, norm } = resolveInside(APP, file, ["src", "test"]);
  if (!fs.existsSync(full)) throw new ToolError("No such file: " + norm + ". Files: " + listProjectFiles(APP).join(", "));
  const text = fs.readFileSync(full, "utf8");
  return { file: norm, text: truncate(text, 20000) };
}

export function recallKnownIssues() {
  const issues = loadMemory();
  return { count: issues.length, issues };
}

// ---------- SAFE WRITE TOOLS (they only touch scratch, memory or reports) ----------

export function saveKnownIssue({ kind, signature, note }) {
  const allowed = ["flaky_test", "dependency", "infrastructure", "real_bug_fixed"];
  if (!allowed.includes(kind)) throw new ToolError("kind must be one of: " + allowed.join(", "));
  if (typeof signature !== "string" || signature.trim().length < 3) throw new ToolError("signature must be a short unique name for the problem.");
  const issues = loadMemory();
  const now = new Date().toISOString();
  const existing = issues.find((i) => i.signature.toLowerCase() === signature.trim().toLowerCase());
  if (existing) {
    existing.seen_count += 1;
    existing.last_seen = now;
    if (note) existing.note = truncate(String(note), 500);
  } else {
    issues.push({ kind, signature: signature.trim(), note: truncate(String(note || ""), 500), first_seen: now, last_seen: now, seen_count: 1 });
  }
  fs.mkdirSync(DATA, { recursive: true });
  fs.writeFileSync(MEMORY_FILE, JSON.stringify(issues, null, 2) + "\n", "utf8");
  return { saved: true, total_known_issues: issues.length, seen_count: (existing || issues[issues.length - 1]).seen_count };
}

export function makeScratchCopy() {
  if (!fs.existsSync(APP)) throw new ToolError("The shop-app project was not found. A human should run: node setup-demo.mjs");
  fs.rmSync(SCRATCH, { recursive: true, force: true });
  fs.cpSync(APP, SCRATCH_APP, { recursive: true });
  state.scratchPatch = null;
  state.testsBefore = null;
  return { scratch_ready: true, files: listProjectFiles(SCRATCH_APP), note: "A fresh copy of the real project. Nothing has been changed in the real project." };
}

export function applyPatchToScratch({ file, old_text, new_text }) {
  if (!fs.existsSync(SCRATCH_APP)) throw new ToolError("There is no scratch copy yet. Call make_scratch_copy first.");
  if (state.scratchPatch) throw new ToolError("The scratch copy already has a patch. Call make_scratch_copy to start fresh.");
  const { full, norm } = resolveInside(SCRATCH_APP, file, ["src"]);
  if (!norm.endsWith(".js")) throw new ToolError("Only .js files under src/ can be patched. Tests must never be edited.");
  replaceOnce(full, old_text, new_text);
  const id = patchId(norm, old_text, new_text);
  state.scratchPatch = { id, file: norm };
  return { applied_in_scratch: true, patch_id: id, note: "Now call run_tests_in_scratch to check the patch." };
}

export function runTestsInScratch() {
  if (!fs.existsSync(SCRATCH_APP)) throw new ToolError("There is no scratch copy yet. Call make_scratch_copy first.");
  const r = spawnSync(process.execPath, ["--test"], { cwd: SCRATCH_APP, encoding: "utf8", timeout: 60000 });
  if (r.error && r.error.code === "ETIMEDOUT") throw new ToolError("The tests took longer than 60 seconds and were stopped.");
  const output = (r.stdout || "") + "\n" + (r.stderr || "");
  const pass = (output.match(/^\s*(?:#|ℹ)\s+pass\s+(\d+)\s*$/m) || [])[1];
  const fail = (output.match(/^\s*(?:#|ℹ)\s+fail\s+(\d+)\s*$/m) || [])[1];
  const passed = r.status === 0;
  const summary = "pass " + (pass ?? "?") + ", fail " + (fail ?? "?");
  const patched = Boolean(state.scratchPatch);
  if (!patched) state.testsBefore = summary;
  if (patched && passed) {
    state.verified.set(state.scratchPatch.id, { file: state.scratchPatch.file, before: state.testsBefore, after: summary });
  }
  return {
    passed,
    exit_code: r.status,
    tests_pass: pass ? Number(pass) : null,
    tests_fail: fail ? Number(fail) : null,
    patch_applied: patched,
    patch_id: patched ? state.scratchPatch.id : null,
    summary,
    failing_output: passed ? "" : truncate(output.trim(), 2500),
  };
}

export function writeReport({ markdown }) {
  if (typeof markdown !== "string" || markdown.trim().length < 20) throw new ToolError("The report text is too short.");
  if (markdown.length > 100000) throw new ToolError("The report is too long (limit 100,000 characters).");
  fs.mkdirSync(REPORTS, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
  const name = "report-" + stamp + ".md";
  fs.writeFileSync(path.join(REPORTS, name), markdown, "utf8");
  fs.writeFileSync(path.join(REPORTS, "latest.md"), markdown, "utf8");
  return { saved: true, file: "reports/" + name, also_saved_as: "reports/latest.md" };
}

// ---------- THE ONE IRREVERSIBLE TOOL (TrueForge pauses for a human before this) ----------

export function applyPatch({ file, old_text, new_text, summary, tests_before, tests_after }) {
  const { full, norm } = resolveInside(APP, file, ["src"]);
  if (!norm.endsWith(".js")) throw new ToolError("Only .js files under src/ can be patched. Tests must never be edited.");
  const id = patchId(norm, old_text, new_text);
  const evidence = state.verified.get(id);
  if (!evidence) {
    throw new ToolError(
      "REFUSED: this exact change has not passed the tests in the scratch copy. " +
        "Run make_scratch_copy, run_tests_in_scratch, apply_patch_to_scratch and run_tests_in_scratch first. Nothing was changed."
    );
  }
  replaceOnce(full, old_text, new_text);
  state.verified.delete(id);
  return {
    applied: true,
    file: norm,
    patch_id: id,
    agent_summary: truncate(String(summary || ""), 300),
    server_recorded_evidence: { tests_before: evidence.before || "no baseline recorded", tests_after: evidence.after },
    note: "The change is now in the real project.",
  };
}