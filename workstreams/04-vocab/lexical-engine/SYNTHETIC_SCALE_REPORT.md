# ADR-028 B7-2 — synthetic scale verification
2026-12-03 KST | L01 | lexical-engine v0.1.0-alpha.1 in development
Execution b67592877c16aa5184947da863c2993ef5598230, parent 5b80194e19d7e75bcd3c14b20874077487141a00. CI [47073173178](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47073173178), synthetic-scale job144137523784 SUCCESS, 4/4 PASS, fail0/skipped0. Exact run/job logs; Node22.16.0. Baseline job 144137523464 SUCCESS; exact log counters: {"status":"PASS","negativeCases":23,"controls":2,"inputOutputHash":"5be1ff1342f849e34303a50bad32a193ef33f9f8c3aee6ee1d0588522a90538a","scope":"Pinned-source input rejection and independent output/CSV/history audit rejection; rehashed semantic mutations; no writes to originals or production; no transaction interruption or rights/lexical certification"}; # tests 9; # pass 9; # fail 0; # skipped 0; # tests 46; # pass 46; # fail 0; # skipped 0; # tests 11; # pass 11; # fail 0; # skipped 0; # tests 24; # pass 24; # fail 0; # skipped 0; # tests 20; # pass 20; # fail 0; # skipped 0; # tests 9; # pass 9; # fail 0; # skipped 0; # B7_1_RESULT {"multiFieldSigkill":4,"forcedBarrierCases":2,"bundleSigkill":5,"files":11,"manifestSha256":"7ae612c9cc0b37d0091dc62f5c0240ff5481936b273b7fca7e807d781d2112ac","checkpoint":{"schemaVersion":1,"baseCheckpointSha256":"3cc4ecdd38def5b5b14fc772183db9d60386a31eb8d2af4f7bcb7aee74121147","eventCount":1,"headEventId":"3e5dad62f70fdce12d99b1f8d87015fe7386fdabffbe676e7b7f1b6247dc9bd4","overlaySha256":"27cc91d65f74ab7840c12f4a398947b6e70a31f78ada29e2b63ab127be62118a","status":"HOLD"},"originalStateSha256":"2efe56d1becaa7ff12840ef8f402868cdb3e495abef304ad7fa0108615e1596c"}; # tests 14; # pass 14; # fail 0; # skipped 0
Allowed diff: new synthetic-scale.cjs, synthetic-scale.test.cjs, SYNTHETIC_SCALE_CONTRACT.md and appended independent CI job; actual engine files unchanged. All 4 sizes × 2 independent runs × 9 fresh processes = 72 stage executions. Each scale 14 negative assertions, 3 simulated recovery scenarios per run; totals 112 negative assertions and 24 recovery scenarios across eight runs. All persisted files compared exact bytes. No synthetic records persisted in repo.
## Measured results (bytes, ms, KiB)
|Words|Slots|Refs|Packets|Events|Active fields|Stage sum ms A/B|Peak RSS KiB|Bundle bytes|All persistent bytes|Read bytes A|Write bytes A|
|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|
|500|999|1600|63|77|1600|4932.02 / 4662.50|239004|10898867|25424823|91431000|27880728|
|1000|1999|3198|125|151|3198|8896.45 / 8921.54|403652|21787605|50833060|182763372|55709367|
|2000|3999|6400|250|300|6400|17515.72 / 17427.08|591564|43532067|101592501|365345959|111284009|
|4000|7999|12798|500|600|12798|34560.16 / 34381.30|1265300|87139716|203341349|731125077|222729186|
## Per-stage measurements (A/B; read/write bytes equal between repeats)
|Words|Phase|ms A/B|RSS KiB A/B|Read bytes|Write bytes|Units|Unit|Units/s A/B|
|---:|---|---|---|---:|---:|---:|---|---|
|500|generate|63.81 / 70.96|86688 / 87104|0|1919690|500|words|7836.06 / 7046.35|
|500|normalize|80.33 / 85.26|94804 / 96476|1919690|1916752|3099|records|38579.47 / 36346.24|
|500|queue|209.7 / 202.31|99656 / 100008|1916752|1615937|999|slots|4763.94 / 4937.99|
|500|packets|347.9 / 369.53|134972 / 135144|3532689|3347392|63|packets|181.09 / 170.49|
|500|commit|1133.38 / 844.03|174244 / 171068|8234607|2268562|77|events|67.94 / 91.23|
|500|replay|621.22 / 647.91|197064 / 196876|9118358|3487908|77|events|123.95 / 118.84|
|500|export|353.65 / 355.95|170020 / 169488|32165723|13324487|10898867|output bytes|30818003.58 / 30619140.88|
|500|verify|822.51 / 804.3|227332 / 226428|23505133|0|77|events|93.62 / 95.74|
|500|negative|1299.52 / 1282.25|239004 / 238476|11038048|0|14|negative cases|10.77 / 10.92|
|1000|generate|117.32 / 118.6|110180 / 110088|0|3840034|1000|words|8523.62 / 8432.02|
|1000|normalize|163.32 / 158.85|123960 / 125528|3840034|3834099|6197|records|37942.79 / 39010.84|
|1000|queue|314.21 / 318.22|126128 / 126836|3834099|3233311|1999|slots|6361.91 / 6281.77|
|1000|packets|669.97 / 670.55|204332 / 205284|7067410|6697240|125|packets|186.58 / 186.41|
|1000|commit|1597.57 / 1601.4|276616 / 275872|16407286|4501837|151|events|94.52 / 94.29|
|1000|replay|1227.83 / 1236.56|282868 / 284616|18236202|6969219|151|events|122.98 / 122.11|
|1000|export|702.09 / 702.29|254020 / 253076|64309079|26633627|21787605|output bytes|31032663.71 / 31023660.57|
|1000|verify|1552.63 / 1540.21|292016 / 291864|46993026|0|151|events|97.25 / 98.04|
|1000|negative|2551.51 / 2574.86|402904 / 403652|22076236|0|14|negative cases|5.49 / 5.44|
|2000|generate|212.17 / 201.12|159348 / 159932|0|7687057|2000|words|9426.5 / 9944.2|
|2000|normalize|288.73 / 270.9|160876 / 167176|7687057|7675122|12399|records|42943.62 / 45770.11|
|2000|queue|599.6 / 595.98|181732 / 183244|7675122|6468530|3999|slots|6669.43 / 6710.01|
|2000|packets|1321.09 / 1301.79|278232 / 278216|14143652|13402694|250|packets|189.24 / 192.04|
|2000|commit|3157.47 / 3093|406780 / 380748|32803123|8944586|300|events|95.01 / 96.99|
|2000|replay|2415 / 2433.57|470244 / 469320|36460647|13912730|300|events|124.22 / 123.28|
|2000|export|1349.86 / 1372.47|424884 / 424632|128523210|53193290|43532067|output bytes|32249415.28 / 31718039.71|
|2000|verify|3055.56 / 3049.71|485944 / 485832|93905444|0|300|events|98.18 / 98.37|
|2000|negative|5116.24 / 5108.54|591172 / 591564|44147704|0|14|negative cases|2.74 / 2.74|
|4000|generate|362.12 / 371.66|235444 / 236008|0|15378766|4000|words|11046.05 / 10762.53|
|4000|normalize|490.62 / 491.36|242552 / 245236|15378766|15354832|24797|records|50542.67 / 50466.39|
|4000|queue|1127.24 / 1125.75|277448 / 277848|15354832|12938873|7999|slots|7096.08 / 7105.49|
|4000|packets|2578.45 / 2522.64|500736 / 500568|28293705|26812634|500|packets|193.92 / 198.2|
|4000|commit|6094.54 / 6141.8|774408 / 772708|65580817|17890916|600|events|98.45 / 97.69|
|4000|replay|4774.49 / 4790.3|932636 / 933224|72966970|27855897|600|events|125.67 / 125.25|
|4000|export|2573.22 / 2607.95|620900 / 621064|257241668|106497268|87139716|output bytes|33864025.26 / 33413144.06|
|4000|verify|6301.1 / 6056.01|937376 / 942532|187962583|0|600|events|95.22 / 99.08|
|4000|negative|10258.38 / 10273.83|1265300 / 1264896|88345736|0|14|negative cases|1.36 / 1.36|
Manifest SHA256 by scale: 500: d493709974a36c82aa0188bdd04353cf9920cf5552595af83f295cc8b4d72840; 1000: 4c15af0b7fe63bab3d6f673851b1c6ae12e3719ebaedc39997c48a4c9bee6442; 2000: 85fecf5157cc3ea2f5070c6cf7f343fac0a1a355d955ed358b5ea1467a9bb63e; 4000: b4022935fa49d718833649f50a29aba68ce5474e2b092b4b82d0ec74510f9c8d. Full exact metrics, checkpoints and file counts: SYNTHETIC_SCALE_METRICS.json. Stage sums exclude process startup/imports and parent file comparison; RSS is individual process high-water, not aggregate or heap-only. Logical file I/O includes repeats/recovery, not actual device traffic. Timing is two runs, no statistical performance guarantee.
## Bottleneck review
4000 vs 500 = 8× word count, 7.19× stage-sum time, 5.29× peak RSS. Near-linear observed stage time only for this fixture. Peak RSS 1265300 KiB in negative stage (full structuredClone and repeated canonical reconstruction; attribution by code inspection, no profiler); excluding negative, peak 942532 KiB in verify/replay. At 4000 mean negative ~10.27 s, verify ~6.18 s, commit ~6.12 s. High I/O from repeated full queue/packet reconstruction, whole JSON/CSV buffers, duplicated event request/derived changes and verification. Improvements to evaluate: streaming NDJSON/CSV and incremental hashes, bounded packet/overlay windows and indexed references, immutable checkpoint/cache with mandatory trusted replay verification, avoid redundant whole-state clones, separate adversarial suite memory, benchmark before/after with same fixtures. No optimization or dependency change in this stage.
## Scope and judgment
Direct reuse B1 canonical/hash, B2 digest/priorValue, B3 risk reason/tier/order, B6 CSV. Fixture-only normalization, reference validation, packet assembly, delta/commit/replay, export and publication; actual B1/B2 pinned paths reject these fixture bytes at all sizes. B5 real per-commit full replay/validation and B4/B6 pinned wrappers not benchmarked at 4000. B7-1 anchored publication directly requires real pinned genesis/ledger; fixture replicates stage/fsync/rename/verify, not direct reuse. Candidate refactor: share low-level bounded byte publication under separately validated callers and maintain pinned production gates. Two exceptions before/after event publication and one output exception tested, no large-scale SIGKILL/concurrency/power loss. Fixture evidence is invented test markers not lexical sources, no grades/rights certification; all HOLD/U, false release/human/permanent ID, null exam metrics. Scale PASS is not full production engine 4000 certification. Actual baseline remains fixed 500/616/25. B7-3 ADR027 548 full regression and action compatibility review pending; B7-4 technical completion assessment pending. No real expansion, new IDs, sources, grade changes, integration or deployment. Report-only commit no new CI.
