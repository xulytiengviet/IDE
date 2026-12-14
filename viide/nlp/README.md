# ViIDE NLP Core 0.1.1 — Long Ngo

Research preview, NLP tiếng Việt only. Additive integration into the existing RSCode Rust/GPUI repository; upstream remains intact. Preserve Apache-2.0 and NOTICE.txt; CVNSS4.0 remains parallel to Quốc ngữ. Do not copy third-party rule tables/models into this module.

## Run offline (Node 22+)
From `viide/nlp`: `node test.cjs`, `node cli.cjs list A`, `node cli.cjs inspect input.txt`, `node cli.cjs run VI-007 input.txt`, `node cli.cjs run VI-009 input.txt '{"mode":"upper"}'` (shell quoting varies). Unsupported returns structured status and CLI exit 3. Invalid input returns exit 1. Use UTF-8 input.

Eight baseline task IDs: VI-755 WER (whitespace units), VI-756 CER (NFC code points), and 007 NFC, 008 limited punctuation spacing, 009 case transform, 032 ICU sentence boundaries, 036 blank-line paragraphs, 221 frequency-based keyword candidates. They are not domain-grade models; 1492 planned tasks have no engine. IDs VI-001..VI-1500 match supplied catalogs; VI-501..VI-1500 preserve extension sourceNumber 1..1000. Future tasks append new IDs; don't renumber. Speech/OCR/QA require separate input contracts and evaluation. No arbitrary code execution from task registry.

## Reuse existing projects (explicit local trusted paths)
- CVNSS4.0 converter 5.0.0-audit-safe: `node cli.cjs convert /path/to/cvnss-converter.js cqn input.txt`. SHA-256 pinned from ViCore integration contract; requires 23 self-tests; raw retained, canonical not lossless; candidate positions are not source offsets. Converter must be provisioned by user from the original project under its terms. No automatic downloads.
- V 0.6.0: `node cli.cjs v /path/to/ngonnguV doctor` or `node cli.cjs v /path/to/ngonnguV check file.vqn`. Local V project trusted by operator; run executes code and is not a sandbox. V/R/Prolog runtime availability not implied. No network initiated by ViIDE core; external runtime can have its own behavior.
- ViCore, BaTrit, ViPath, R-Trit, TinyKk, ViNano are future adapters, not implemented here. Reuse their contracts; never pretend a model is installed.

## RSCode integration
This directory is also a VS Code-compatible extension source (package.json). Try in VS Code extension development host or package as VSIX using vsce from this directory and install in RSCode if its extension API supports the commands and output channel. Commands: ViIDE: Phân tích Unicode tiếng Việt / Chạy tác vụ NLP (1500). Extension only executes built-in pure baseline tasks, no external processes. Native workbench branding, bundling and restricting general IDE functions are deferred to a tested native build. RSCode compatibility not yet verified. See root ARCHITECTURE.md; keep main GPUI thread nonblocking.

## Contract and engineering
viide.text/1 raw is immutable; NFC separate, tokens are orthographic units not words; half-open Unicode code point offsets refer only to raw. Convert to UTF-16 for editor LSP. Derived outputs do not claim mapped offsets. viide.result/1: status ok/unsupported, taskId, engine, input, options, output, limitations. Baselines deterministic for pinned Node/ICU; record runtime version for cross-machine comparisons. spanF1 exact labeled spans, empty-empty=0, duplicates deduplicated. Add model hash/dataset revision, provider, typed input/output, resource bounds, quality metrics before enabling future tasks. Test fixtures must include decomposed Vietnamese, astral characters, mixed languages, ambiguity, malformed input, corpus leakage checks and held-out datasets.

Privacy: no telemetry, network or dependency install in core; outputs may include raw sensitive text; don't publish them. Medical/legal/fact-checking/identity and multimodal tasks need domain evidence and privacy controls, not generic heuristics. Upstream app settings and external models require separate audit.

## Status
Core test function executed in authoring JS runtime; run Node test in CI and native RSCode integration tests before release. No installer, no claim of production-grade NLP, no change to upstream licenses.

## Pipeline v1
`node cli.cjs pipeline examples/pipeline.json input.txt`. Stages are explicitly selected by stable task ID and options. Maximum 16 steps. Only text-producing stages can feed another stage; unsupported/incompatible stops the pipeline with exit 3, no partial success claim. Original input retained. Each stage records its own input offsets; alignment across changed representations is not implicit. Offset lookup is linear in input length plus emitted tokens. Example pipeline is NFC -> case normalization -> keyword-frequency baseline.

Catalog is an inventory, not 1500 implemented models; overlapping topics retained. Speech metrics compare supplied transcripts only, case/punctuation retained, empty references rejected. Native IDE/VSIX build is separate.

## Web Workbench
[ViIDE](https://xulytiengviet.github.io/IDE/) loads the same catalog and core.js as CLI/extension (core.cjs is the CommonJS compatibility shim). Local: from repository root run `python -m http.server 8000`, then open http://localhost:8000/. Browser processes input locally; optional Google Fonts requests do not contain text input. Pages workflow deploys only selected public files. Settings → Pages → Source: GitHub Actions if not enabled.
