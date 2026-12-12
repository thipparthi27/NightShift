**NightShift Report — 2026-12-12**
4 builds failed: 1 fixed, 3 left alone, 0 could not be verified.

### Needs Your Action

|Build|What to do|Who|
|-|-|-|
|build-103|Correct package version (ETARGET)|Dev|
|build-104|Rerun on healthy runner (OOM exit 137)|Ops|
|build-102|Quarantine/rewrite flaky test|Dev|

### Fixed

|File|Change|Tests Before|Tests After|Human Decision|
|-|-|-|-|-|
|src/pricing.js|Fixed calculateTotal to add tax once instead of twice|pass 3, fail 2|pass 5, fail 0|Pending review|

### Left Alone \& Why

|Build|Type|Evidence Line Numbers|
|-|-|-|
|build-102|FLAKY\_TEST|lines 3222-3224|
|build-103|DEPENDENCY|line 2604|
|build-104|INFRASTRUCTURE|line 4206|

### Could Not Verify

None.

### Memory

* New issues: 4 (real\_bug\_fixed: 1, flaky\_test: 1, dependency: 1, infrastructure: 1)
* Repeat issues: None (seen count: 1 each)

