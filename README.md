\# NightShift – Agentic AI for Build Failure Investigation and Safe Recovery



NightShift is an Agentic AI system that helps developers investigate failed software builds, identify potential root causes, and validate recovery actions while keeping humans in control of critical code changes.



Instead of simply reporting build errors, NightShift follows an evidence-based investigation workflow using specialized tools, persistent issue memory, and human approval.



\## Problem Statement



Software build failures can result from bugs, flaky tests, dependency issues, and infrastructure problems. Developers often spend valuable time searching through logs, identifying root causes, and deciding how to fix them.



NightShift aims to simplify this process through an AI-powered investigation and controlled recovery workflow.



\## Key Features



\- \*\*Automated Build Investigation:\*\* Identifies failed builds and investigates their possible causes.

\- \*\*Evidence-Based Diagnosis:\*\* Uses targeted log searches and source-code inspection to gather relevant evidence.

\- \*\*Scratch-Based Patch Validation:\*\* Supports testing proposed fixes in an isolated scratch environment before modifying real source files.

\- \*\*Human-in-the-Loop Approval:\*\* Requests explicit human approval before applying changes to actual project files.

\- \*\*Persistent Issue Memory:\*\* Stores previously identified issues and helps recognize recurring failures.

\- \*\*Investigation Reports:\*\* Generates structured reports containing findings, actions, and recovery outcomes.



\## What Makes NightShift Different?



NightShift combines five important capabilities in one workflow:



1\. Evidence-based investigation instead of relying only on error summaries.

2\. Targeted tool usage to inspect relevant logs and source files.

3\. Isolated validation before real-source modifications.

4\. Human control over important recovery actions.

5\. Persistent memory to recognize previously encountered issues.



\*\*Core idea:\*\* NightShift doesn't just diagnose failed builds. It investigates, supports safe recovery, remembers recurring issues, and keeps developers in control.



\## Technology Stack



| Component | Technology |

|---|---|

| Agentic AI Framework | TrueForge |

| AI Model | Google Gemini |

| Tool Integration | Model Context Protocol (MCP) |

| Runtime | Node.js |

| Programming Language | JavaScript |



\## System Architecture



NightShift follows an agent-and-tools architecture:



\- \*\*AI Agent:\*\* Understands the task and coordinates the investigation.

\- \*\*MCP Tool Server:\*\* Provides tools for build discovery, log investigation, source inspection, scratch validation, and controlled patch operations.

\- \*\*Sample Application:\*\* Provides a software project for demonstrating build failure scenarios.

\- \*\*Persistent Memory:\*\* Stores known issues for future investigation runs.

\- \*\*Human Approval:\*\* Keeps real-source modifications under developer control.



\## Project Structure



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

│   └── known\_issues.json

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



\## Demonstration Screenshots



The following screenshots provide evidence from NightShift's investigation and human-approval demonstration.



\### Investigation Report



!\[NightShift Investigation Report](screenshots/drill1-report.png)



\### Agent Tool Execution



!\[NightShift Tool Execution 1](screenshots/drill1-tools-1.png)



!\[NightShift Tool Execution 2](screenshots/drill1-tools-2.png)



!\[NightShift Tool Execution 3](screenshots/drill1-tools-3.png)



\## Safety and Human Oversight



NightShift is designed around a controlled recovery process:



1\. Identify failed builds.

2\. Investigate relevant logs and source files.

3\. Determine the likely cause using available evidence.

4\. Validate proposed changes in an isolated scratch environment.

5\. Request human approval before modifying real project files.

6\. Record the investigation outcome.



This approach helps prevent unverified changes from being applied directly to the original source code.



\## Current Implementation Status



The repository includes:



\- TrueForge agent instructions.

\- Node.js-based MCP tool server.

\- Sample application and test files.

\- Build failure demonstration scenarios.

\- Persistent known-issue storage.

\- Demonstration screenshots and investigation report.



The project demonstrates build investigation, tool execution, human approval, and recurring-issue recognition. Some advanced multi-step recovery validation scenarios are still under development.



\## Future Improvements



\- Improve multi-step patch validation.

\- Expand recurring failure detection.

\- Support additional build systems and development environments.

\- Improve investigation reporting and monitoring.

\- Extend integration with CI/CD pipelines.



\## Repository



\*\*GitHub:\*\* https://github.com/thipparthi27/NightShift





