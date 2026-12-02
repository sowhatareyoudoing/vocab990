# VISUAL-05 Phase 3 / 4 QA handoff
2026-12-02 KST | visual-05-preview.3 | ADR-009 | HOLD (not production)

## Candidate revision
New files assets/phase3/v000005.svg, v000006.svg, v000008.svg, v000010.svg, v000011.svg, v000012.svg, v000019.svg, v000023.svg. Previous eight assets retained at assets/v*.svg. visual-map entries use new paths, previousAsset tracks old paths, all semanticStatus=pending-04 and releaseEligible=false. Gallery permits only phase3-candidate and priority/experimental, learning/post-reveal, text always available. No runtime state or production integration. 24 core vocabulary fields unchanged; 15 priority / 5 experimental / 4 text-only unchanged. No expansion beyond authorized eight.

## Actual results
- Fetched final gallery + map + test source: 117/117 PASS in V8 mock DOM with Node/fs/assert adapter. Node CLI on repo source not run. A semantic figure regression found during source review (incorrect custom tag) was corrected and tested. Stale image error checks included.
- Desktop Chromium 144.0.7559.96: 160/160 actual browser fixture checks passed, mobile viewport emulation 320/375/390/430. Full production source not cloned: GitHub DNS unavailable in local runtime; exact gallery shell reproduced with length 5388 and FNV-1a UTF-16 hash 316f0e1c, 24 runtime-field entries reconstructed from fetched values, unused audit fields omitted. All eight local SVG bytes match GitHub blob SHA-1 exactly. Browser policy blocked file:// and localhost navigation (ERR_BLOCKED_BY_ADMINISTRATOR); used page.set_content with a test-only HTMLImageElement.src adapter providing matching SVG bytes as data URIs, deliberately invalid SVG on simulated failure. No actual network/file-origin serving, cache, offline PWA, or storage browser test in this run.
- 24 words x 5 checks at 390px = 120, initial unhinted = 1, 8 images x 4 widths = 32, fallback/navigation/learning/keyboard/script/external requests = 7; total 160. Image load, accessible image name, semantic figure/caption, text reveal, toggle off, pre-reveal source assignment absent, width overflow and reset verified. Desktop browser accessibility roles not VoiceOver.
- XML parse and restricted elements/attribute check, 360x224 viewBox, headword label scan and size for 8/8. Total bytes 10054; max 1694, below 8KiB per asset and 64KiB total. Original SVG vectors, no external artwork/fonts, no scripts/remote links. No formal comprehensive SVG security audit. Actual screenshots captured in Chromium; reviewer observed consistent flat icon-style geometry, not photorealistic/high-detail artwork. The contingency branch label lines cross text slightly; layout refinement recommended if needed. Small-label readability and semantic interpretation still require human/real device review.
- WebKit executable absent; WebKit NOT RUN. iPhone Safari/PWA, safe area on actual device, VoiceOver, real offline/cache, real iPhone zoom, user study and 04 independent language validation NOT RUN. No independent reviewer approvals claimed.

## Blob manifest
| ID | Git blob SHA-1 | UTF-8 bytes |
|---|---|---:|
| v000005 | 4cd2873b37e5f988831f8d0646e59ad456538d14 | 1127 |
| v000006 | adb43ff7defa21fd09cd067fc7c8ccf7bb312ea2 | 968 |
| v000008 | 2a64fefe47c858f9bc0a282145e69f68a649c1e6 | 1223 |
| v000010 | 07407d84f89edfe468d9ddbb4d466a7876e9abbd | 1637 |
| v000011 | eced2cb220c845f2c304f4cdd85719de59ada4dc | 1694 |
| v000012 | d20b20b61d98ab709b655de3e98b62eb8c9cb207 | 1333 |
| v000019 | 03da28f32a5109257968796d622cdfa92bd775be | 1171 |
| v000023 | c5eed65dd538f26a33a9eef6af3cc7ceee43eaa9 | 901 |

## Review gates and next work
04: validate legacy sense anchors/word meanings and final asset mapping, no new Catalog 500 mapping before sense contract. 03: approve rating based on unhinted response; no scheduler change. 01: assess actual typography, color contrast, legibility, semantic role, 320px and real safe areas. 06: independent WebKit/Chromium real isolated origin and iPhone/VoiceOver, missing resource and physical offline, production regression only after approved integration. 00: separate approval for production integration / new assets / pilot.
For actual-origin tests: use isolated local folder (no production origin) with gallery.html and assets/phase3; node test-gallery.mjs; serve loopback e.g. python -m http.server 8765 --bind 127.0.0.1; check all 24 before/after reveal, image loading and failed request, all four widths, browser zoom, keyboard/VoiceOver, check network no SVG until reveal, verify no storage writes. Use real iPhone isolated QA environment only after permission; do not install over existing production PWA. The 30-day recall protocol remains RESEARCH_POLICY.md; visual efficacy untested. No new infrastructure or paid service authorized. Scope excludes main, other branches, production files and shared workflow.
