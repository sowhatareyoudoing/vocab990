# ADR-028 P2 Draft Processing Adapter — 종료 보고
2026-12-04 KST | L00-2 → 00-3 | **기술 구현·실제 처리 PASS / 종합 INCOMPLETE**

## 1. 승인 및 경계
DECISION_LOG 49e4b297f727f59b3ac33a500faeabbbec4ad8df (blob acbe6962934fe0d4a5e4da6c0ba82a20e3b6be08) 확인. feature/lexical-engine-adr028-production-pilot-p2 from c3e52f81032447edece2001baaa42ac2b8027c86. 기존 P1/C4 fixed inputs 및 6 heads/8 slots per arm, 30/35 and 500/616 보존. main, ADR027, L00, L01, D0-R/B0/B1/B2, P1 동결 refs identical 확인. 기존 B2 SYNTHETIC_ONLY, 기존 runtime, CI, DB, ledger 변경 없음.
B3/B4 source/contracts and replay-genesis source 확인: fixed genesis 전용 B3 build/B4 prepare/verifyResponse는 actual P1 sidecar input에 불호환. 기존 canonical, SHA256, B4 wire functions 직접 재사용; 독립 exact-P1 validator and packet projection만 구현. 일반적인 실제 review-delta ingestion engine이 아님. Node 표준 라이브러리, no new dependency. Local Node22.16.0 available but no pinned checkout files; one ordinary git ls-remote failed DNS; no repeat. Authorized one dedicated runner workflow, pinned checkout/read-only/no persistent credentials/no external data acquisition. Test guard regex error semantics identified locally before CI and fixed only new test file; no rerun. One connector-side proposal assembly attempt failed due to structuredClone unavailable, corrected before any write, not a CI/source retry.
Code commit eed96be6d24316dcce7273650e1847b2a0d86b65; adapter blob 25f3464900eef1482a2af03c9fb0374f34384cf6; test final blob 10511087caa48e30c98b64fe5268120ab0277234. Execution SHA c9c33abee4bd03e13e5e02df9d6a34ca8bb62902. [CI 47265027495](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47265027495), job 144813443963 attempt1 SUCCESS.

## 2. CLI 및 실제 검증
From exact repository checkout: `node workstreams/04-vocab/lexical-engine/production-pilot/p2/draft-adapter.cjs process > /tmp/p2-result.json`; `node workstreams/04-vocab/lexical-engine/production-pilot/p2/draft-adapter.cjs verify < /tmp/p2-result.json`. Outputs draft-only stdout and timing stderr; no production export/apply command or source writes. Use separate output path, never redirect onto original input. Source paths fixed, exact Git blob pins before parse, strict row/field shapes, fixed C4 IDs/POS/grade, review provenance and rights, pair correspondence, null metrics, HOLD/false flags. Raw source expression is not supplied; exact pinned project-authored P1 input only. Does not establish general semantic/rights detection for arbitrary future files.
Targeted tests 35/35 PASS, fail 0: 26 in-memory mutations + wrong bytes + unauthorized write command + tampered result =29 rejection checks; six positive checks (actual CLI, coverage, checkpoint/packet hashes, fresh-process exact deterministic verification, source preservation, revision selection parity). No legacy735 rerun. Original input bytes checked unchanged by CLI and runner tracked worktree clean. Independent log chunk reconstruction and connector SHA256/UTF8 byte count/canonical/checkpoint/packet/prior field hash checks PASS. Registered output readback byte-equal original CI stdout, test record equals actual log, revision prior-value/hash checks PASS.
Actual inputs: draft 34,211B, review 93,967B, C4 47,529B =175,707B. Process reads each twice (351,414B/6 reads), outputs 77,726B, no source writes. Actual output SHA256 9610d9ccc7081bcc96c835be4ef69cae10be1364796fba35303ef3a7f283f637; checkpoint b9a495843b7e0c116fc9dc7f708f37d3ae6b36b300e57af8f7baddecbc0306cf. Output blob 154f757ed79d72679798eb5dd716aefef1697d13, execution-results blob 5c03c2eae7c6dcecd19724c0efa38633653e8911, revision-proposals blob 8ed0fc8753cf45cecabad709cd80315c25010ac5.
Two draft packets (one each arm, all sibling slots retained). 16 actual slot records and128 findings, 128 HOLD, 114 populated,14 null fields, 20 original en/ko examples and32 collocations retained. Queue mutually exclusive: 9 REVISION_SUGGESTED,14 NULL_DRAFT,10 UNCERTAIN (non-null),95 EVIDENCE_PENDING; 128 total. AI uncertain findings total24 includes14 nulls. No actual reference/quality/grade promotion.

## 3. Actual measurement / comparison INCOMPLETE
| Metric | Actual result |
|---|---:|
| Node runner version | v22.23.5 |
| Read + parse | 2.844632 ms |
| Validation | 3.742124 ms |
| Projection + serialize | 8.053836 ms |
| Source preservation check | 0.208380 ms |
| Full internal process | 14.848972 ms |
| Process subprocess wall (includes startup) | 51.483008 ms |
| Fresh verify internal / subprocess wall | 13.954535 / 51.116838 ms |
| Input / local read / output bytes | 175707 / 351414 / 77726 |
| File read operations / source writes | 6 / 0 |
| Actual processing calls | process1 + verify1 |
| Manual selection / adapter equivalent selection | 9 / 9 |
| Equivalent compact selection payload | 343B / 343B |
Manual comparator only: 9 concrete P1 revision-target records manually transcribed by same AI in conversation, pre-execution, matches automatic selection exactly. Not human independent, not full same-task manual validation/summary benchmark; manual active/wall time, actual manual steps and per-arm tool calls NOT MEASURED. Full CLI time not selection-only time, no paired time difference or percentage, no overall AI/human production speed, token cost or quality superiority claim. Shared connector and CI operations not attributed as per-arm tool calls.

## 4. Original editorial revision proposals
Seven atomic groups, 12 proposed changed fields (9 actual P1 suggestions + 3 linked example-translation consistency fields). Old meeting concise translation, old conduct noun collocation/handbook translation; new meeting concise translation, new conduct noun collocation and client-visit actor clarification, new goods example agent clarification. Original P1 arm records untouched. Every proposed field binds exact prior value and canonical SHA256, with rationale; coupled examples/translation proposed together. Separate AI editorial pass only; no reference/independent human, all HOLD, applied0.
Priority findings preserved separately for both arms (8 slot-arm records / 16 field HOLDs): conduct/present verb IPA/variants retain original uncertain draft; no guessed correction to force narrow CMU encoding match. goods meaning/grammar restricted to commercial plural usage candidate, no independent proof; bankruptcy legal meaning/countability remains jurisdiction/sense uncertainty, no conflation of filing with final status or insolvency. No new source requests/downloads/CMU reads; previously recorded P1/D0 evidence only, no source-body AI input. Exact independent rights/evidence remain lacking; not claiming free source route impossible. Independent direct/context/audio0, actual comparable0/35.

## 5. Decision
P2 practical utility shown for exact-P1 technical handling: automatic identity/shape/rights-gate checks, review queue/packet generation and exact output reproduction with frozen originals. No evidence of full workflow speedup or actual lexical quality improvement. Keep adapter as bounded draft-only utility; do not expand/refactor engine without specific new production need. Next coordinator decision should focus on actual independent field evidence and a genuinely timed comparable work environment, or retain HOLD; no new D0 or speculative development. No purchases/cost, human claim, new ID, expansion or operations integration. Request B beyond scoped prior approval/C HOLD; formal D/E NOT RUN; F–H unapproved; adoption HOLD; L01/ADR027/P1/D0 frozen. P2 technical PASS / overall INCOMPLETE.
