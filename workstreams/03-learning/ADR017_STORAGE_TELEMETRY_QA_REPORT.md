# ADR-017 — WebKit storage telemetry incident / remaining validation
Date: 2026-12-02 KST (resumed). Version v0.5.0-alpha.2. Candidate fd77899e70d60ac4c9b6ed15851d9dff2e5abf9e.
Decision: QA HOLD. No production integration, main merge, deployment or ADR-023 Phase 3 changes.

## Evidence and diagnosis
Coordinator reported WebKit navigator.storage.estimate failure. Exact CI run/job ID and original stack trace were not available: commit combined status and PR-filtered workflow run listing returned empty arrays for ba3507b8f48e645cb904d639f275dfe3607a142e and candidate; repository public Actions page/API also inaccessible from the current tool. Empty results do NOT establish no push-triggered run or prove a pass/fail. Original WebKit internal cause is not confirmed.
Old browser-fixture.cjs SHA 1bcb68caff3a19c35914c6c9d5dacffaf98deba8 calls estimate and persisted after 100000 recall writes, validated replay, reopen, JSON restore and aggregate equality, without catching estimate/persisted exceptions. A rejected metric can prevent returning otherwise completed integrity evidence. navigator.storage itself may be absent; optional chaining of the method alone is insufficient. This is a confirmed reporting/control-flow defect, not proof that prior transactions succeeded.
References: WHATWG Storage Standard https://storage.spec.whatwg.org/ ; MDN https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate ; WebKit https://webkit.org/blog/14403/updates-to-storage-policy/ . The standard permits TypeError on internal estimate errors; specific WebKit reason still requires actual logs.

## Changes
- New storage-telemetry.cjs independently invokes estimate, persisted, persist, preserving the receiver. Records MEASURED, UNSUPPORTED, REJECTED (error name/message), INVALID_RESULT or TIMEOUT (10s per probe). Boolean false is a measured permission denial, not persistence approval; unavailable values never replaced by zero. No wrapping of authoritative IDB operations.
- All 19 existing browser correctness groups retained. 4000 distinct reviewed cards / 100000 recall transactions / 102000 total commands / original aggregate checks unchanged. Added exact canonical JSON backup SHA256 equality between original and activated restored DB, and source equality at restored origin. Added memory overhead of a second JSON export; actual WebKit capacity must be verified.
- Runner writes integrity/stress result before invoking telemetry, records failed phase on correctness failure, preserves separate telemetry status. CI exits nonzero if stress telemetry incomplete; correctness assertions remain fatal. No acceptance criterion weakened, no browser failure converted to PASS. Explicit NOT_RUN for stress omitted. Browser launch failure still appears in console/job log before result file is created.
- Existing branch-only CI includes new native diagnostic suite; existing beta/alpha1/domain/paged/frame/byte/supplement and browser matrix remain intact.

## Native evidence (this turn)
Node.js 22.16.0; exit 0; 8/8 telemetry groups. Local files reconstructed and git hash-object exactly matched GitHub:
storage-telemetry.cjs e21ff37de16b7da0fb66d7a489c8665bd4b8ee1b
storage-telemetry.test.cjs 0fd49152fd0bd0d913676ae58b3ebabf6c65a8d7
Tests: measured false permission, estimate rejection, independent persisted/persist rejection, unsupported APIs, throwing getter, invalid values, timeout, receiver binding. Synthetic StorageManager adapters only, not actual browser APIs or IDB. Browser fixture/server/runner syntax compiled with V8; no actual browser results for this candidate. Prior native suite totals are historical, not rerun here.

## Remaining gates
- Exact original failing run/job ID and logs; candidate CI artifacts for beta and both browser jobs. Full native Beta runner not completed in this environment.
- Chromium and WebKit: 19 correctness groups, 100000 actual recall commits/102000 commands, readback, replay, restore equality, matching backup SHA256, storage telemetry separate. Actual browser run not performed here: Chromium 144 installed but managed URLBlocklist ['*']; Playwright Node package and browser cache absent; no WebKit binary available in checked cache paths. GitHub git ls-remote fails DNS. Do not bypass browser policy or claim mock as actual. Real quota/eviction and physical power-loss testing remain open.
- If integrity PASS and telemetry INCOMPLETE, preserve both results; overall QA HOLD until coordinator accepts measured or documented capability limitation under ADR. If integrity FAIL, treat as correctness defect regardless of telemetry.
- Need a GitHub Actions run URL or run ID for the branch (prefer latest candidate exact SHA); job/log/artifact retrieval can proceed with ID. No iPhone test requested.
Scope compare from ba3507b8f48e645cb904d639f275dfe3607a142e: six changed paths only within persistence and existing dedicated QA workflow. Frozen 46 files, FSRS core and production data policy unchanged by diff; main still 9fbe2a2f51086868a487c9c2c51f43db53cfbd63. No Codex Phase 3 overlap, no live data, production key/schema edits, permanent IDs or deployment.
