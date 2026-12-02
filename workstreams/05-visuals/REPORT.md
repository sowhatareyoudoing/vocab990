# VISUAL-05 — implementation report
Date 2026-12-01 KST; candidate preview.1, not production release.
Base management SHA a109d0e965ec69900ea1468addd24fb21ae3bb84; task branch starting SHA e24d9693fc807f1204b31e225a8a052479c77f73; index blob e72f7be1d3acfdf1163c021bc44a5e16b69880bc. Directly read TASK, index, VOCAB_SCHEMA, LEARNING_SCIENCE, DESIGN_SYSTEM, PROJECT_STATUS from feature/visual-05. Main TASK lookup 404 (branch-only task).
Deliverables: VISUAL_GUIDE.md, visual-map.json (24 entries), gallery.html (interactive 24-card QA prototype), assets/ (8 original SVG), test-gallery.mjs (mock DOM checks), this REPORT.md. No vocabulary edits, production integration, branch merge, shared-file edits, account/paid API or user data.
## Actual checks — JavaScript source-construction checks, not browser
- PASS: 24 unique stable IDs
- PASS: 8 assets, 4+4 balance
- PASS: 7 active text concepts
- PASS: all assets mapped + alt/caption
- PASS: all SVG safe subset + viewBox
- PASS: each <= 8 KiB; total <=64 KiB
- PASS: gallery static no storage or production origin
- PASS: gallery reset and reveal conditional present
Asset bytes (UTF-8): assets/v000005.svg 1546; assets/v000006.svg 1595; assets/v000010.svg 2248; assets/v000012.svg 1877; assets/v000008.svg 1860; assets/v000011.svg 1975; assets/v000019.svg 1744; assets/v000023.svg 1572. Total 14417 bytes.
NOT RUN: actual browser rendering, XML parser validation, JS browser runtime, real image fallback interaction, screen reader, 320/375/390/430px layout, device memory/network/paint, actual iPhone/PWA, real retention study. Static checks do not establish visual quality or device compatibility.
## QA procedure
Download entire workstream directory preserving relative paths; open gallery.html locally or serve from isolated localhost. No production origin. Choose sample -> before reveal check card contains no img/figure/meaning/caption; reveal -> correct asset/alt; toggle off -> no image; toggle fail -> accessible fallback; next/prev/select -> unrevealed; test text-only and no-asset cases; inspect small widths/zoom and keyboard/VoiceOver; block network and check local resources. Audit is separated into guide/map; not in learner UI. Browser steps not run; mock checks below were run.
## Integration gate
04 validates each target sense; 01 approves layout; 03 approves unhinted recall policy; 06 confirms regression, caching and accessibility; 00 approves integration. Candidate filenames and IDs fixed, no state schema changes. Rollback: discard workstream; operational files unaffected. Exact deliverable commit SHA recorded in follow-up verification or response (self-reference impossible).

## Follow-up verification
Deliverable checkpoint: e20211c7b548adbf646c9c4f9b3cb400d5fe95cd. Gallery updated to remove the QA audit from the recall view: 9cf8e93e96306310e2e56e53c49da262ab55df1b. Test source commit: 05aafa0d878b704c21127d3766e7ce57bdf14c26. Verified candidate code/guide head before report: 4a1b79d8c9c6fa97433c95dd029db47d6d584073.
Executed exact fetched test logic in V8 with injected mock document/assertion/logging and fetched gallery HTML (Node fs/import adapter replaced only). 10/10 PASS; no browser used. Reproduce locally with node test-gallery.mjs (Node invocation itself NOT RUN here).
- PASS initial hidden
- PASS reveal receipt
- PASS toggle off no image
- PASS failure source
- PASS fallback replaces img
- PASS next resets
- PASS learning shows asset
- PASS recall return hides answer
- PASS no asset word text fallback
- PASS audit absent from learner view
- 10 checks
GitHub compare task SHA vs initial deliverable showed 12 added files, all workstreams/05-visuals/. Exact blob equality vs approved main baseline for 5/5 production files: index.html e72f7be1d3acfdf1163c021bc44a5e16b69880bc; data-safety.js 708259ab6eab2fc6ba7b4bc09cacc08f53b48781; sw.js 1d33c58195fb56939e07e087016ea5c7e430656e; manifest.webmanifest 54170975e53547a328254da5bb3d7b63418661; icon.svg 7c821d2b0bee973f8c7104dfabdaff727693d732. Subsequent edits restricted to workstream. Browser binaries missing and container GitHub DNS unavailable; no deployment or browser screenshots. Visual assessment, iPhone layout and learning effect NOT RUN. Full report commit SHA must be read externally because self-reference impossible.

## Phase 2 — research implementation (2026-12-02 KST)
Version visual-05-preview.2. Pre-change branch e837f760fd1ba21a6f742210734a34a95eb5dc26; main observed 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 (V3.4.1 status, no rebase). TASK, guide, gallery, map, test, report, 8 SVG labels and current main status/spec/learning science reviewed. Research report from Deep Research dated 2026-12-02 incorporated; no new systematic review or full source re-verification.
- RESEARCH_POLICY.md: evidence limitations, selection and FSRS integration contract (proposed), experiment protocol (30-day primary; 7-day secondary), QA and release gates.
- visual-map.json: additive research fields; 24 provisional sense assessments (15 priority, 5 experimental, 4 text only); all releaseEligible=false, pending 04. 8 assets retained as preview only; assetReview notes for Phase 3 label/meaning improvement.
- gallery.html: preview.2, text always on reveal/learning, gate rejects missing research, blockers, text-only and unexpected asset QC; preserves no-hint pre-reveal. No persistent state or scheduler. Original assets unchanged.
- VISUAL_GUIDE.md addendum supersedes historical selection; test-gallery.mjs expanded.
Verification at 9c962279b537fecd52e65900b0ae29d4665ba330: fetched exact saved test source and executed in V8 with mock DOM, injected file/Node assertion/log adapter only. 114/114 PASS including 10 original checks, 8 research/map checks, 4 per 24 words. Legacy map entry fields exact value equality 24/24; compare to pre-change shows only 5 workstream files (before this report commit), no runtime files or SVG change. Node CLI, real browser/device/VoiceOver, learning-effect trial NOT RUN. No human QC or actual FSRS integration. Subjective scores/cutoffs and conservative text-only veto unvalidated; 04 sense check, 03 contract, 01/06 QA, 00 approval pending. Next Phase 3: remove answer labels, refine semantic precision in 8 existing SVGs, verify browser rendering and prepare pilot. No production deploy or branch merge.

## Phase 3 / initial Phase 4 verification (2026-12-02 KST)
Version visual-05-preview.3; new eight SVGs at assets/phase3/; original eight retained. Gallery and map pinned to new versioned paths; previousAsset recorded. All releaseEligible=false, semanticStatus=pending-04; legacy core vocabulary fields 24/24 exact. No new words or production code changes. Final source test checkpoint 2b543e1d82b6ea7e749ab26c504e7eeff484d0d3: V8 mock 117/117 PASS (Node import/fs adapter only). Actual Chromium 144.0.7559.96 with reconstructed 24-entry runtime fixture, exact shell fingerprint 316f0e1c and 8/8 exact Git blob hashes: 160/160 PASS at 320/375/390/430px including reveal, image accessibility role/name, image decode, toggle, fallback, navigation, keyboard, horizontal overflow. Browser policy blocked local file and loopback; test-only src-to-data-URI delivery, not actual origin/cache/offline or storage verification. Eight SVGs XML and limited element/attribute checks passed, 10054 bytes total (max 1694). Screenshots examined; flat vector style, contingency branch text/line collision noted for UI refinement. No claim of high-detail artistic quality, retention benefit or independent 04/03/01/06 approval. WebKit, iPhone, VoiceOver, real origin and PWA tests NOT RUN. Detailed evidence, SHA manifest and gate requirements: PHASE3_QA_HANDOFF.md (60545d060082f3f998b0b96c279fff57bcb7d267). VISUAL_GUIDE updated at 295cd219b842c6e86ccbedb4669a481fd9e8d80a. All changes only workstreams/05-visuals; no main merge, no deploy. HOLD until independent review and 00 approval; no expansion beyond authorized eight. Final report commit SHA externally verified.
