# NightShift – Agentic AI for Build Failure Investigation and Safe Recovery

**NightShift** is an Agentic AI prototype designed to investigate failed software builds, identify potential root causes, validate proposed code fixes, and support controlled recovery through an evidence-based workflow.

Instead of relying only on error summaries, NightShift uses targeted log analysis, source-code inspection, isolated patch validation, persistent issue memory, and developer oversight to make build failure investigation more structured and efficient.

**Core Idea:** Investigate intelligently. Validate carefully. Recover responsibly.

---

## 1. Problem Statement

Software build failures can arise from different sources:

- Application-level bugs.
- Flaky or unreliable automated tests.
- Missing or incorrect dependency versions.
- Infrastructure failures such as memory exhaustion.

Developers often spend significant time searching lengthy build logs, understanding errors, identifying root causes, and deciding how to resolve them.

NightShift aims to simplify this process using an AI-powered agent that investigates failures, gathers supporting evidence, validates potential fixes, and records findings for future investigations.

## 2. Key Features

- **Automated Build Investigation:** Identifies failed builds and coordinates the investigation process.
- **Targeted Log Analysis:** Searches relevant log sections instead of requiring manual inspection of entire logs.
- **Evidence-Based Diagnosis:** Examines logs and source files to identify potential root causes.
- **Failure Classification:** Categorizes issues into real bugs, flaky tests, dependency problems, and infrastructure failures.
- **Scratch-Based Patch Validation:** Tests proposed code changes in an isolated working copy before modifying the original source.
- **Controlled Patch Application:** Supports applying validated changes through dedicated tools.
- **Persistent Issue Memory:** Stores previously identified issues to support future investigations.
- **Structured Investigation Reports:** Summarizes findings, fixes, unresolved issues, and test results.
- **Developer Oversight:** Keeps developers involved in critical source-code modification decisions.

## 3. What Makes NightShift Different?

NightShift combines AI-driven investigation with practical validation and controlled recovery.

1. Evidence-first investigation rather than relying only on error summaries.
2. Targeted log searching to reduce manual investigation effort.
3. Isolated testing of proposed fixes before modifying the original source.
4. Persistent memory to retain previously identified failure patterns.
5. Structured reports that distinguish resolved problems from issues requiring further action.

The objective is not simply to identify errors, but to help developers understand what happened, validate possible solutions, and make informed recovery decisions.

## 4. Technology Stack

| Component | Technology |
|---|---|
| Agentic AI Framework | TrueForge |
| AI Model | Google Gemini |
| Tool Integration | Model Context Protocol (MCP) |
| Runtime Environment | Node.js |
| Programming Language | JavaScript |
| Testing Framework | Node.js Test Runner |
| Version Control | Git and GitHub |

## 5. System Architecture

NightShift follows an agent-and-tools architecture in which the AI agent coordinates specialized tools through an MCP server.

```mermaid
flowchart TD
    A[Developer] --> B[TrueForge AI Agent]
    B --> C[MCP Tool Server]

    C --> D[Build Discovery]
    C --> E[Log Investigation]
    C --> F[Source Code Inspection]

    D --> G[Failure Analysis]
    E --> G
    F --> G

    G --> H[Failure Classification]
    H --> I[Scratch Copy]
    I --> J[Patch Validation]
    J --> K[Test Execution]

    K --> L[Controlled Patch Operation]
    L --> M[Developer Oversight]

    C --> N[Persistent Issue Memory]
    C --> O[Investigation Report]
```

### Main Components

- **TrueForge AI Agent:** Interprets investigation requests and coordinates the workflow.
- **MCP Tool Server:** Exposes specialized tools for build discovery, log searching, source inspection, scratch testing, issue memory, and patch operations.
- **Build Scenarios:** Provide sample failed-build logs for investigation and demonstration.
- **Sample Application:** Contains the JavaScript source code and tests used to demonstrate failure diagnosis and recovery.
- **Persistent Issue Memory:** Stores known issues and investigation findings.
- **Investigation Report:** Summarizes identified problems, recovery actions, and unresolved issues.

## 6. Demonstration Workflow

The prototype demonstrates the following workflow:

1. Identify failed software builds.
2. Search build logs for relevant errors.
3. Inspect selected log sections and source files.
4. Classify failures using available evidence.
5. Create an isolated scratch copy of the affected source code.
6. Apply a proposed patch to the scratch copy.
7. Execute tests to validate the proposed change.
8. Apply the validated patch to the original source through the patch tool.
9. Save investigation findings in persistent memory.
10. Generate a structured investigation report.

## 7. Phase 6A – Demonstration Results

The Phase 6A demonstration investigated four failed build scenarios.

### Results Summary

| Metric | Result |
|---|---:|
| Failed builds investigated | 4 |
| Code-level bugs fixed | 1 |
| Other issues identified and left for follow-up | 3 |
| Issues that could not be verified | 0 |
| Tests before the fix | 3 passed, 2 failed |
| Tests after the fix | 5 passed, 0 failed |
| New issue-memory records | 4 |

### Failure Classification

| Build | Failure Category | Finding |
|---|---|---|
| build-101 | Real bug | Double tax addition in the pricing calculation |
| build-102 | Flaky test | Cart reminder exceeded the expected execution time |
| build-103 | Dependency | Requested package version could not be found (ETARGET) |
| build-104 | Infrastructure | CI runner encountered an out-of-memory failure (exit code 137) |

### Recovery Outcome

**Resolved:**
- Corrected the `calculateTotal` function to add tax only once.
- Validated the proposed change in a scratch environment.
- Test results improved from 3 passing and 2 failing to 5 passing and 0 failing.

**Left for follow-up:**
- Flaky test investigation.
- Dependency version correction.
- Infrastructure and runner stability.

These three issues were documented rather than automatically modified.

**Review status:** The recorded investigation report marks the human decision for the applied patch as Pending review.

### Phase 6A Evidence

- [View Phase 6A Investigation Report](docs/phase6A/phase6A-report.md)
- [View Phase 6A Audit Log](docs/phase6A/phase6A-audit.txt)

## 8. Project Screenshots

The following screenshots demonstrate the investigation report and agent tool execution.

### Investigation Report

![NightShift Investigation Report](screenshots/drill1-report.png)

[View Full Investigation Report](screenshots/drill1-report.png)

### Agent Tool Execution

**Tool Execution 1**

![NightShift Tool Execution 1](screenshots/drill1-tools-1.png)

**Tool Execution 2**

![NightShift Tool Execution 2](screenshots/drill1-tools-2.png)

**Tool Execution 3**

![NightShift Tool Execution 3](screenshots/drill1-tools-3.png)

## 9. Project Structure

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
├── docs/
│   └── phase6A/
│       ├── phase6A-report.md
│       └── phase6A-audit.txt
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

## 10. Getting Started

### Prerequisites

- Node.js installed.
- npm package manager.
- Access to TrueForge.
- A configured Google Gemini model connection in TrueForge.

### Step 1: Clone the Repository

```bash
git clone https://github.com/thipparthi27/NightShift.git
```

### Step 2: Navigate to the Project

```bash
cd NightShift
```

### Step 3: Start the MCP Tool Server

Open a terminal:

```powershell
cd tools
node server.mjs
```

Keep this terminal running.

### Step 4: Launch TrueForge

Open a separate PowerShell terminal in the project directory:

```powershell
$env:OUTBOUND_URL_ALLOWED_HOSTS='["localhost","127.0.0.1"]'
npx.cmd @truefoundry/trueforge@latest
```

### Step 5: Connect the Agent

1. Open the TrueForge interface.
2. Select the configured `nightshift` agent.
3. Ensure the Google Gemini model is connected.
4. Verify that the MCP tool server is available.

### Step 6: Start an Investigation

Use the following prompt:

```text
Start tonight's triage run now.
```

The agent will begin the configured investigation workflow.

**Note:** These commands describe the demonstrated Windows local setup. The MCP server and TrueForge must be running for the local prototype to work. Configure the required model and tool connections before starting an investigation. Never commit API keys, credentials, or private configuration files.

## 11. Safety and Developer Oversight

NightShift follows a controlled recovery approach:

- Investigate failures before modifying source code.
- Gather evidence from relevant logs and source files.
- Validate proposed changes in an isolated scratch environment.
- Use dedicated tools for source-code patch operations.
- Keep developers involved in critical recovery decisions.
- Record unresolved issues for further investigation.

The goal is to make recovery more transparent and reduce unnecessary source-code modifications.

## 12. Current Implementation Status

The prototype currently includes:

- TrueForge-based AI agent instructions.
- Node.js MCP tool server.
- Sample failed-build scenarios.
- Targeted log investigation.
- Source-code inspection.
- Scratch-based patch validation.
- Controlled source-code patch operations.
- Persistent known-issue storage.
- Structured investigation reports.
- Demonstrated test validation for a code-level fix.

The Phase 6A demonstration establishes an end-to-end investigation and recovery workflow using the included sample scenarios.

## 13. Future Enhancements

- Support additional programming languages and build systems.
- Integrate with real-world CI/CD platforms.
- Improve recurring failure detection.
- Expand automated recovery and patch validation scenarios.
- Add investigation history and monitoring dashboards.
- Improve issue memory and failure-pattern recognition.
- Extend integrations with development and deployment tools.

## 14. Repository

**GitHub Repository:**  
https://github.com/thipparthi27/NightShift

## 15. Project Demonstration

**Demo Video:**  
**Watch the NightShift prototype demonstration:**
https://drive.google.com/file/d/1qOnuhUceNM_R6oBxrzeyCUdHEPjbCTsC/view?usp=drivesdk

The demonstration video will showcase the agent investigation process, tool execution, scratch validation, patch operation, persistent memory, and final report.

---

**NightShift – Investigate intelligently. Validate carefully. Recover responsibly.**
