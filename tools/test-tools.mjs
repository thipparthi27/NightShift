// Tests every NightShift tool directly (no TrueForge needed).
// Run:  node test-tools.mjs
// At the end it resets the demo, so the bug is back in shop-app.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import * as core from "./core.mjs";

let passed = 0;
let failed = 0;

function check(name, condition, detail = "") {
  if (condition) {
    passed++;
    console.log("  PASS  " + name);
  } else {
    failed++;
    console.log("  FAIL  " + name + (detail ? "  -> " + detail : ""));
  }
}

const call = (name, fn, args = {}) => core.runTool(name, args, fn);
const realFile = path.join(core.ROOT, "shop-app", "src", "pricing.js");
const FIX_OLD = "return subtotal + tax + tax;";
const FIX_NEW = "return subtotal + tax;";

console.log("\n1. Reading tools");
let r = call("list_failed_builds", core.listFailedBuilds);
check("list_failed_builds finds 4 builds", r.ok && r.result.count === 4, JSON.stringify(r));
check("build-102 shows its pass/fail history", r.ok && r.result.builds[1].recent_results_same_commit.length === 7);

r = call("read_log_chunk", core.readLogChunk, { build_id: "build-101", start_line: 1, num_lines: 5 });
check("read_log_chunk returns 5 lines", r.ok && r.result.text.split("\n").length === 5);
r = call("read_log_chunk", core.readLogChunk, { build_id: "build-101", start_line: 1, num_lines: 9999 });
check("read_log_chunk caps a huge request at 200 lines", r.ok && r.result.end_line === 200);
r = call("read_log_chunk", core.readLogChunk, { build_id: "build-101", start_line: 999999 });
check("read_log_chunk refuses a start past the end", !r.ok);

r = call("search_log", core.searchLog, { build_id: "build-101", pattern: "AssertionError" });
check("search_log finds the real bug in build-101", r.ok && r.result.total_matches >= 1);
r = call("search_log", core.searchLog, { build_id: "build-104", pattern: "heap" });
check("search_log finds the memory error in build-104", r.ok && r.result.total_matches >= 1);
r = call("search_log", core.searchLog, { build_id: "build-103", pattern: "ETARGET" });
check("search_log finds the dependency error in build-103", r.ok && r.result.total_matches >= 1);

r = call("read_log_chunk", core.readLogChunk, { build_id: "build-999" });
check("an unknown build is refused", !r.ok);
r = call("read_log_chunk", core.readLogChunk, { build_id: "../data" });
check("a sneaky build id is refused", !r.ok);

r = call("read_source_file", core.readSourceFile, { file: "src/pricing.js" });
check("read_source_file shows the buggy line", r.ok && r.result.text.includes(FIX_OLD));
r = call("read_source_file", core.readSourceFile, { file: "../setup-demo.mjs" });
check("read_source_file refuses paths outside the project", !r.ok);

console.log("\n2. Memory (starts empty)");
r = call("recall_known_issues", core.recallKnownIssues);
check("memory starts empty", r.ok && r.result.count === 0);
r = call("save_known_issue", core.saveKnownIssue, { kind: "flaky_test", signature: "cart reminder email is sent within 2000ms", note: "timing test, passes on re-run" });
check("save_known_issue saves a flaky test", r.ok && r.result.seen_count === 1);
r = call("save_known_issue", core.saveKnownIssue, { kind: "flaky_test", signature: "cart reminder email is sent within 2000ms", note: "seen again" });
check("saving it again raises seen_count to 2", r.ok && r.result.seen_count === 2 && r.result.total_known_issues === 1);
r = call("save_known_issue", core.saveKnownIssue, { kind: "banana", signature: "whatever" });
check("save_known_issue refuses an unknown kind", !r.ok);

console.log("\n3. Safe testing in the scratch copy");
r = call("make_scratch_copy", core.makeScratchCopy);
check("make_scratch_copy works", r.ok && r.result.files.includes("src/pricing.js"));
r = call("run_tests_in_scratch", core.runTestsInScratch);
check("BEFORE the patch: tests fail (2 failing)", r.ok && r.result.passed === false && r.result.tests_fail === 2, JSON.stringify(r.result || r));
console.log("        before = " + (r.result && r.result.summary));

console.log("\n4. Safety gates");
r = call("apply_patch", core.applyPatch, { file: "src/pricing.js", old_text: FIX_OLD, new_text: FIX_NEW, summary: "x" });
check("apply_patch is REFUSED for an untested change", !r.ok && r.message.includes("REFUSED"));
check("the real project is still unchanged", fs.readFileSync(realFile, "utf8").includes(FIX_OLD));
r = call("apply_patch_to_scratch", core.applyPatchToScratch, { file: "test/pricing.test.js", old_text: "1100", new_text: "1200" });
check("editing a TEST file is refused", !r.ok);
r = call("apply_patch_to_scratch", core.applyPatchToScratch, { file: "../data/known_issues.json", old_text: "[]", new_text: "[1]" });
check("editing a file outside src/ is refused", !r.ok);
r = call("apply_patch_to_scratch", core.applyPatchToScratch, { file: "src/pricing.js", old_text: "this text does not exist", new_text: "x" });
check("a patch with text that is not in the file is refused", !r.ok);

console.log("\n5. A good patch: test it first, then apply it");
r = call("apply_patch_to_scratch", core.applyPatchToScratch, { file: "src/pricing.js", old_text: FIX_OLD, new_text: FIX_NEW });
check("patch applied in the scratch copy only", r.ok);
check("the real project is STILL unchanged", fs.readFileSync(realFile, "utf8").includes(FIX_OLD));
r = call("run_tests_in_scratch", core.runTestsInScratch);
check("AFTER the patch: all 5 tests pass", r.ok && r.result.passed === true && r.result.tests_pass === 5, JSON.stringify(r.result || r));
console.log("        after  = " + (r.result && r.result.summary));
r = call("apply_patch", core.applyPatch, { file: "src/pricing.js", old_text: FIX_OLD, new_text: FIX_NEW, summary: "tax was added twice" });
check("apply_patch now works for the tested change", r.ok && r.result.applied === true, JSON.stringify(r));
check("apply_patch reports the server-recorded evidence", r.ok && r.result.server_recorded_evidence.tests_after.includes("fail 0"));
check("the real project is now fixed", fs.readFileSync(realFile, "utf8").includes(FIX_NEW) && !fs.readFileSync(realFile, "utf8").includes(FIX_OLD));
r = call("apply_patch", core.applyPatch, { file: "src/pricing.js", old_text: FIX_OLD, new_text: FIX_NEW, summary: "again" });
check("the same patch cannot be applied twice", !r.ok);

console.log("\n6. Report and audit log");
r = call("write_report", core.writeReport, { markdown: "# Test report\n\nThis is only a test of write_report." });
check("write_report saves a file", r.ok && fs.existsSync(path.join(core.ROOT, r.result.file)));
const audit = fs.readFileSync(path.join(core.ROOT, "data", "audit.log"), "utf8").trim().split("\n");
check("the audit log recorded every tool call", audit.length >= 25, "lines: " + audit.length);
check("the audit log shows the refused patch", audit.some((l) => l.includes("REFUSED")));

console.log("\n7. Resetting the demo (bug back in shop-app, memory emptied)");
const reset = spawnSync(process.execPath, [path.join(core.ROOT, "setup-demo.mjs")], { encoding: "utf8" });
check("setup-demo.mjs reset worked", reset.status === 0);
check("the bug is back in shop-app", fs.readFileSync(realFile, "utf8").includes(FIX_OLD));

console.log("\n==============================");
console.log(failed === 0 ? "ALL " + passed + " CHECKS PASSED" : failed + " CHECK(S) FAILED, " + passed + " passed");
process.exit(failed === 0 ? 0 : 1);