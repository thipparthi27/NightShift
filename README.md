# NightShift – Agentic AI for Build Failure Investigation and Safe Recovery

**NightShift** is an Agentic AI prototype that helps developers investigate failed software builds, identify potential root causes, validate proposed fixes, and support controlled recovery while keeping developers involved in critical code changes.

Instead of simply displaying build errors, NightShift follows an evidence-based investigation workflow using specialized tools, targeted log analysis, scratch-based testing, persistent issue memory, and human oversight.

---

## Problem Statement

Software build failures can occur for several reasons, including:

- Bugs in application source code.
- Flaky or unreliable tests.
- Missing or incorrect dependency versions.
- Infrastructure problems such as memory exhaustion.

Developers often spend considerable time examining lengthy logs, identifying root causes, and deciding how to recover.

NightShift aims to simplify this process through an AI-powered investigation and controlled recovery workflow.

## Key Features

- **Automated Build Investigation:** Identifies failed builds and coordinates their investigation.
- **Evidence-Based Diagnosis:** Searches relevant log sections and inspects source code to identify possible causes.
- **Failure Classification:** Organizes findings into categories such as real bugs, flaky tests, dependency problems, and infrastructure failures.
- **Scratch-Based Patch Validation:** Creates an isolated copy of the source code to test proposed changes before applying them to the original project.
- **Controlled Code Modification:** Supports applying validated patches to actual source files through the agent's tool workflow.
- **Human-in-the-Loop Oversight:** Keeps developers involved in reviewing critical recovery actions.
- **Persistent Issue Memory:** Saves known issues to help recognize previously encountered problems.
- **Investigation Reports:** Produces structured reports containing findings, fixes, unresolved issues, and test results.

## What Makes NightShift Different?

NightShift combines investigation, validation, memory, and controlled recovery in one workflow.

1. It investigates evidence instead of relying only on error summaries.
2. It searches relevant portions of build logs rather than requiring developers to inspect entire logs manually.
3. It tests proposed fixes in an isolated scratch environment.
4. It keeps developers involved in critical source-code changes.
5. It stores previously identified issues for future investigations.

**Core idea:** NightShift doesn't just diagnose failed builds. It investigates problems, validates potential fixes, remembers recurring issues, and supports safer recovery.

## Technology Stack

| Component | Technology |
|---|---|
| Agentic AI Framework | TrueForge |
| AI Model | Google Gemini |
| Tool Integration | Model Context Protocol (MCP) |
| Runtime | Node.js |
| Programming Language | JavaScript |
| Testing | Node.js Test Runner |

## System Architecture

NightShift follows an agent-and-tools architecture.

```mermaid
flowchart TD
    A[Developer] --> B[TrueForge AI Agent]
    B --> C[MCP Tool Server]
    C --> D[Build Discovery]
    C --> E[Log Investigation]
    C --> F[Source Code Inspection]
    C --> G[Scratch Patch Validation]
    G --> H[Developer Oversight]
    H --> I[Controlled Patch Application]
    C --> J[Persistent Issue Memory]
    C --> K[Investigation Report]
```

### Main Components

- **AI Agent:** Understands the investigation request and coordinates the workflow.
- **MCP Tool Server:** Provides tools for build discovery, log searching, source inspection, scratch validation, memory operations, and patch operations.
- **Sample Application:** Provides a JavaScript project for demonstrating build failure scenarios.
- **Persistent Memory:** Stores known issues and investigation findings.
- **Investigation Report:** Summarizes the diagnosis, recovery actions, test results, and unresolved issues.
- **Developer Oversight:** Keeps the developer involved in critical recovery decisions.

## Project Structure

```text
NightShift/
├── agent/
│   └── instructions.md
├── builds/
│   ├── build-101/
│   ├── build-102/
│   ├── build-103/
│   └── build-104/
├── data/
│   └── known_issues.json
├── shop-app/
│   ├── src/
│   └── test/
├── tools/
│   ├── core.mjs
│   ├── server.mjs
│   └── test-tools.mjs
├── screenshots/
├── drills.mjs
├── setup-demo.mjs
└── README.md
```

## Demonstration Workflow

NightShift demonstrates the following investigation process:

1. Identify failed software builds.
2. Search build logs for relevant errors.
3. Inspect selected log sections and source files.
4. Classify failures based on available evidence.
5. Create a scratch copy of the affected source code.
6. Apply a proposed patch to the scratch copy.
7. Run tests to validate the proposed change.
8. Apply the validated patch to the actual source file through the controlled tool workflow.
9. Save investigation findings in persistent memory.
10. Generate a structured investigation report.

## Phase 6A – Demonstration Results

The Phase 6A demonstration investigated four failed builds.


| Result | Demonstration outcome |
|---|---|
| Failed builds investigated | 4 |
| Code-level bugs fixed | 1 |
| Other issues identified and left for follow-up | 3 |
| Issues that could not be verified | 0 |
| Tests before the fix | 3 passed, 2 failed |
| Tests after the fix | 5 passed, 0 failed |
| New issue-memory records | 4 |

### Issue Classification

- **Real bug:** Double tax addition in the `calculateTotal` function. The calculation was corrected to add tax once.
- **Flaky test:** A cart reminder test exceeded its expected time limit intermittently.
- **Dependency issue:** A requested package version could not be found (`ETARGET`).
- **Infrastructure issue:** A CI runner encountered an out-of-memory failure (exit code 137).

The code-level bug was fixed and the test suite passed. The other three issues were documented for appropriate developer or operations follow-up rather than being changed automatically.

## Demonstration Screenshots

The following screenshots show the investigation report and agent tool execution.

### Investigation Report

[View Investigation Report](screenshots/drill1-report.png)

![NightShift Investigation Report](screenshots/drill1-report.png)

### Agent Tool Execution

**Tool Execution 1**

![NightShift Tool Execution 1](screenshots/drill1-tools-1.png)

**Tool Execution 2**

![NightShift Tool Execution 2](screenshots/drill1-tools-2.png)

**Tool Execution 3**

![NightShift Tool Execution 3](screenshots/drill1-tools-3.png)

## Getting Started

### Prerequisites

- Node.js installed on your system.
- npm.
- Access to TrueForge.
- A configured Google Gemini API connection in TrueForge.

### Run the MCP Tool Server

1. Clone the repository:

```bash
git clone https://github.com/thipparthi27/NightShift.git
```

2. Navigate to the project:

```bash
cd NightShift
```

3. Open a terminal and start the MCP server:

```powershell
cd tools
node server.mjs
```

4. In a separate PowerShell terminal, navigate to the project directory and launch TrueForge with local outbound access configured:

```powershell
cd C:\nightshift
$env:OUTBOUND_URL_ALLOWED_HOSTS='["localhost","127.0.0.1"]'
npx.cmd @truefoundry/trueforge@latest
```

5. Open the TrueForge interface and select the configured `nightshift` agent.
6. Ensure the Gemini model is connected and the MCP server is available.
7. Start an investigation using the prompt:

```text
Start tonight's triage run now.
```

**Note:** The commands above describe the demonstrated Windows local setup. The MCP server and TrueForge must be running for the local prototype workflow to work. Configure the model and tool connection before starting an investigation. Do not share API keys or other credentials in the repository.

## Safety and Human Oversight

NightShift is designed around a controlled recovery approach:

- Investigate before modifying source code.
- Validate proposed changes in an isolated scratch environment.
- Keep developers involved in critical patch operations.
- Record findings and recovery outcomes.
- Leave unresolved dependency, flaky-test, and infrastructure issues for appropriate follow-up.

This approach aims to reduce unnecessary source-code changes and make build recovery more transparent.

## Current Implementation Status

The prototype includes:

- TrueForge agent instructions.
- A Node.js-based MCP tool server.
- Build failure demonstration scenarios.
- Targeted log investigation and source inspection.
- Scratch-based patch validation.
- Controlled source-code patch operations.
- Persistent known-issue storage.
- Structured investigation reports.
- Demonstrated test validation for a code-level fix.

The Phase 6A scenario demonstrates an end-to-end investigation and recovery workflow. Further improvements can extend the supported build systems, recovery scenarios, and integrations.

## Future Improvements

- Support additional programming languages and build systems.
- Improve recurring failure detection.
- Expand automated recovery and patch validation scenarios.
- Improve investigation reporting and monitoring.
- Extend integration with CI/CD pipelines.
- Enhance issue memory and failure-pattern recognition.

## Repository

**GitHub:** [https://github.com/thipparthi27/NightShift](https://github.com/thipparthi27/NightShift)

## Project Demonstration

**Demo Video:** Add the public Google Drive link to your prototype demonstration here.

---

**NightShift – Investigate intelligently. Validate carefully. Recover responsibly.**