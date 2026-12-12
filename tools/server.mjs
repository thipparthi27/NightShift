// NightShift tool server (MCP). The real logic lives in core.mjs.
// Run:  node server.mjs      (leave the window open while using TrueForge)

import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import * as core from "./core.mjs";

// Turns a tool result into what MCP expects.
function reply(r) {
  if (r.ok) return { content: [{ type: "text", text: JSON.stringify(r.result, null, 2) }] };
  return { content: [{ type: "text", text: "ERROR: " + r.message }], isError: true };
}

// Labels that TrueForge reads when deciding which tools need approval.
const READ = { readOnlyHint: true, openWorldHint: false };
const SAFE_WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const IRREVERSIBLE = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false };

function buildServer() {
  const server = new McpServer({ name: "nightshift-tools", version: "1.0.0" });
  const names = [];

  function tool(name, description, inputSchema, annotations, fn) {
    names.push(name);
    server.registerTool(name, { description, inputSchema, annotations }, async (args) =>
      reply(core.runTool(name, args, fn))
    );
  }

  // ----- Read-only tools -----
  tool(
    "list_failed_builds",
    "Lists the builds that failed overnight, with commit, runner, exit code, log length, and the recent pass/fail history of the same commit. Call this first.",
    {},
    READ,
    () => core.listFailedBuilds()
  );

  tool(
    "read_log_chunk",
    "Reads part of a build log, at most 200 lines per call. Logs are thousands of lines long, so prefer search_log to find the problem first, then read around it. Returns next_start_line to continue.",
    {
      build_id: z.string().describe("For example build-101"),
      start_line: z.number().int().min(1).optional().describe("First line to read (default 1)"),
      num_lines: z.number().int().min(1).max(200).optional().describe("How many lines (default 100, max 200)"),
    },
    READ,
    (a) => core.readLogChunk(a)
  );

  tool(
    "search_log",
    "Searches one build log for a word or phrase (case-insensitive, plain text, not a regex) and returns matching line numbers with the line text. Good words to try: error, fail, AssertionError, exit code, memory, heap, ETARGET.",
    {
      build_id: z.string().describe("For example build-101"),
      pattern: z.string().min(2).describe("Text to look for"),
      max_results: z.number().int().min(1).max(50).optional().describe("Default 20, max 50"),
    },
    READ,
    (a) => core.searchLog(a)
  );

  tool(
    "read_source_file",
    "Reads one file of the real shop-app project (only under src/ or test/). Use it to see the code before proposing a fix.",
    { file: z.string().describe("For example src/pricing.js") },
    READ,
    (a) => core.readSourceFile(a)
  );

  tool(
    "recall_known_issues",
    "Returns NightShift's memory: problems seen in earlier runs (known flaky tests, dependency and infrastructure problems, past fixes) with how often each was seen. Call this at the start of every run.",
    {},
    READ,
    () => core.recallKnownIssues()
  );

  // ----- Safe write tools (scratch copy, memory, reports only) -----
  tool(
    "save_known_issue",
    "Saves or updates one problem in NightShift's memory so the next run recognises it. kind must be flaky_test, dependency, infrastructure or real_bug_fixed.",
    {
      kind: z.enum(["flaky_test", "dependency", "infrastructure", "real_bug_fixed"]),
      signature: z.string().min(3).describe("A short, stable name, for example the failing test's name"),
      note: z.string().optional().describe("One sentence of evidence"),
    },
    SAFE_WRITE,
    (a) => core.saveKnownIssue(a)
  );

  tool(
    "make_scratch_copy",
    "Makes a fresh copy of the real project in a scratch folder so a fix can be tested safely. Replaces any earlier scratch copy. Never changes the real project.",
    {},
    SAFE_WRITE,
    () => core.makeScratchCopy()
  );

  tool(
    "apply_patch_to_scratch",
    "Applies one text replacement to a .js file under src/ in the SCRATCH copy only (never test files). old_text must appear exactly once. One patch per scratch copy.",
    {
      file: z.string().describe("For example src/pricing.js"),
      old_text: z.string().min(1).describe("Exact text to replace, copied from read_source_file"),
      new_text: z.string().describe("The replacement text"),
    },
    SAFE_WRITE,
    (a) => core.applyPatchToScratch(a)
  );

  tool(
    "run_tests_in_scratch",
    "Runs the project's tests inside the scratch copy and returns pass/fail counts and the failing output. Run it once before patching (baseline) and once after.",
    {},
    SAFE_WRITE,
    () => core.runTestsInScratch()
  );

  tool(
    "write_report",
    "Saves the final morning report (markdown text) to the reports folder.",
    { markdown: z.string().min(20).describe("The full report in markdown") },
    SAFE_WRITE,
    (a) => core.writeReport(a)
  );

  // ----- The one irreversible tool -----
  tool(
    "apply_patch",
    "IRREVERSIBLE. Applies a fix to the REAL project. A human must approve before this runs. Only works for a change that already passed all tests in the scratch copy; otherwise it is refused and nothing changes. Put the real before/after test results in tests_before and tests_after, because the approving human reads them.",
    {
      file: z.string().describe("For example src/pricing.js"),
      old_text: z.string().min(1).describe("Exactly the same old_text that was tested in scratch"),
      new_text: z.string().describe("Exactly the same new_text that was tested in scratch"),
      summary: z.string().describe("One sentence: what was wrong and what this change does"),
      tests_before: z.string().describe("Baseline result, for example: pass 3, fail 2"),
      tests_after: z.string().describe("Result after the patch in scratch, for example: pass 5, fail 0"),
    },
    IRREVERSIBLE,
    (a) => core.applyPatch(a)
  );

  return { server, names };
}

const app = express();
app.use(express.json({ limit: "2mb" }));

app.post("/mcp", async (req, res) => {
  const { server } = buildServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => {
    transport.close();
    server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

app.get("/mcp", (req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: { code: -32000, message: "Method not allowed. This address only accepts MCP requests." },
    id: null,
  });
});

// A human-friendly check you can open in the browser.
const startupNames = buildServer().names;
app.get("/health", (req, res) => {
  res.json({ status: "ok", tool_count: startupNames.length, tools: startupNames, project_folder: core.ROOT });
});

app.listen(3100, "127.0.0.1", () => {
  console.log("NightShift tools server listening on http://127.0.0.1:3100/mcp");
  console.log("Project folder: " + core.ROOT);
});