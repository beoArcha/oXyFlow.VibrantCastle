# CI workflow review (VC-181)

Snapshot: 2026-11-28. Sources: workflow/action YAML in `.github`, 40 latest runs via `gh run list`, job timestamps via `gh run view --json jobs`, and branch protection API. Durations are whole job elapsed time, rounded to nearest minute; tiny jobs can show 0. Median samples are three recent runs when present. No deploy-pages or release-promote runs appeared in the 40-run window.

## 1. Job graphs

| Workflow | Job -> needs |
|---|---|
| ci-pr | typecheck -> none; unit-coverage -> none; integration-coverage -> none; arch-and-levels -> none; coverage-gate -> unit-coverage, integration-coverage; quick-build -> none |
| ci-main | typecheck -> none; unit-coverage -> none; integration-coverage -> none; arch-and-scripts -> none; distribution-and-gates -> all four preceding jobs |
| deploy-pages | build-and-smoke -> none; deploy -> build-and-smoke |
| release-promote | check-diff -> none; verify-main -> check-diff; promote -> check-diff, verify-main; deploy-release -> check-diff, promote; create-release -> check-diff, promote |

## 2. Median job durations

Three latest completed runs inspected per available workflow; approx minutes, based on startedAt/completedAt. The run set has no deploy or promotion samples.

| Workflow/job | Median |
|---|---:|
| ci-pr Typecheck | <1m |
| ci-pr Unit Tests + Coverage | 1m |
| ci-pr Integration Tests + Coverage | 1m |
| ci-pr Architecture, Levels & Scripts | 1m |
| ci-pr Coverage Gate | 1m |
| ci-pr Quick Client Build | 1m |
| ci-main Typecheck | <1m |
| ci-main Unit Tests + Coverage | 1m |
| ci-main Integration Tests + Coverage | 1m |
| ci-main Architecture, Levels & Scripts | 1m |
| ci-main Coverage Gate, Distribution & E2E | <1m |
| deploy-pages / release-promote | unavailable: no matching runs in inspected list |

Rounding and short job runtimes limit precision; run-list durations are wall-clock workflow times, not summed runner minutes.

## 3. Duplicate work

ci-main repeats PR typecheck, unit/integration coverage, architecture/level/script suites, and coverage gate after merge. release-promote verify-main repeats these plus Pages build and E2E. deploy-pages builds Pages and runs E2E again; create-release separately rebuilds Pages. Every independent job using setup-bun-cached runs `bun install --frozen-lockfile`; cache restores packages but do not share installed dependencies. ci-pr quick-build overlaps the later Pages build.

## 4. Caching

The composite `setup-bun-cached` action installs Bun 1.4.2 and caches `~/.bun/install/cache`, keyed by OS and `bun.lock` hash with an OS restore prefix. It then runs frozen-lockfile install. Cache action is configured; run job JSON does not expose cache-hit details. Logs would be needed to quantify hit rate.

## 5. Concurrency and path filters

All four workflows define concurrency groups. ci-pr groups by PR number/ref and cancels older runs; ci-main groups by ref and cancels older runs; deploy-pages serializes deployments without cancellation; release-promote serializes manual promotion without cancellation. No workflow has path filters. ci-pr already uses cancel-in-progress.

## 6. Required checks

Branch protection requires: Typecheck, Unit Tests + Coverage, Integration Tests + Coverage, Architecture, Levels & Scripts, Quick Client Build, Coverage Gate. ci-pr supplies all six names, with its coverage gate dependent on both coverage jobs. ci-main has same/similar checks but its final gate is one combined job; it is not a replacement for the individually required PR contexts.

## 7. Safe wins (ranked)

1. Avoid full duplicate post-merge suites where PR checks already cover the exact SHA: estimated 4–6 runner-minutes per merge; risk: merge queue/base changes or mutable test inputs could invalidate equivalence.
2. Pass one Pages build artifact from verification to deploy and release packaging: estimated 1–3 runner-minutes per promotion; risk: artifact provenance/retention and version metadata must match the promoted SHA.
3. Add docs-only path handling while emitting all six required check contexts as successful skips: estimated 3–6 runner-minutes per docs-only PR; risk: incorrect filters could skip source-impacting files or leave required checks pending.
