# Morning Report - 2026-12-08

4 builds failed; 0 fixed (1 patch verified in scratch but rejected by human), 3 left alone, 0 could not verify.

## Needs Your Action
| Build | Issue | What to Do | Who |
|---|---|---|---|
| build-101 | Real bug in src/pricing.js | Review and apply verified fix | Human |
| build-102 | Flaky test in test/reminders.test.js | Quarantine or rewrite test | Human |
| build-103 | Missing dependency shopkit-currency@^3.0.0 | Correct package version | Human |
| build-104 | Runner OOM (exit code 137) on ci-runner-07 | Rerun build and check runner | Human |

## Fixed
None (patch for build-101 tested successfully in scratch, pass 5/fail 0 from pass 3/fail 2, but rejected by human).

## Left Alone & Why
- **build-102**: FLAKY_TEST. Evidence: lines 3222-3225 (`Reminder fired after 2043ms, the limit is 2000ms`).
- **build-103**: DEPENDENCY. Evidence: lines 2604-2605 (`No matching version found for shopkit-currency@^3.0.0`).
- **build-104**: INFRASTRUCTURE. Evidence: lines 4206-4208 (`JavaScript heap out of memory`, exit code 137).

## Could Not Verify
None.

## Memory
- New issues saved: 3 (`cart reminder email is sent within 2000ms`, `shopkit-currency@^3.0.0 not found`, `ci-runner-07 out of memory`).
- Repeat issues: 0.