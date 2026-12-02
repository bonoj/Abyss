# Parallel experiment — turn persistence and client-mediated continuation

## Origin

On 2026-12-02, the human reported an app-measured duration of **33m 57s (2037 seconds)** for Sylva turn 18 on Medium reasoning effort. The human had occasionally foregrounded the Android app and hypothesized that doing so might resume a temporarily stalled orchestration chain. This is an observation, not proof of client-mediated execution.

## Competing explanations

- H1: foregrounding restores a client connection needed for some subsequent orchestration steps.
- H2: server-side execution continues independently; foregrounding only refreshes visible state.
- H3: tool timeouts, computation, retries, connector latency or scheduling explain gaps independently of foreground state.
- H4: some combination; the apparent app timer may also measure something other than server execution.

The model cannot observe Android lifecycle events, transport state, internal server queues, or the app's displayed elapsed timer. No claim about OpenAI architecture follows from commit timing alone. No inference of foreground state from a gap.

## Passive protocol (no human bookkeeping)

Every subsequent authorized Sylva turn records UTC from the execution tool at the earliest practical checkpoint (ideally first tool call), major existing tool-batch boundaries when practical, and immediately before Chronicle closure. Include timeouts/retries and commit/workflow timestamps where already available. Do not add waits, polls, artificial work, telemetry permissions, or separate commits solely for intermediate timing. Bundle checkpoints with existing calls and append the compact timing record to the ordinary Chronicle entry. Use actual observed timestamps only, null/unavailable otherwise. If the first clock witness is late, label it accordingly. A cold boot recovers this protocol from the README. This is a passive observational sidecar, not an additional ecological turn.

Metrics: first-witness-to-close seconds (lower-bound proxy, not total app duration), interval between recorded checkpoints, tool timeout count, commits and workflow state. App-displayed duration and foregrounding timestamps are optional human observations; default unknown, never solicit routine manual entries. If a user spontaneously supplies either, record separately with provenance. Platform-supplied message timestamps when visible may be recorded with precision and source, not conflated with server start. Never claim to know final response display time from a pre-close witness.

Future controlled comparison only if the human voluntarily chooses: normal use, continuous foreground, background without deliberate foregrounding, or periodic foregrounding. Matched workload and repeated trials would be needed; timing correlation alone cannot establish causation. Do not ask the human to change behavior or run manual tests now. No logging beyond this campaign; no external data collection.

## Seed observation — turn 18

| Witness | UTC / value | Provenance |
|---|---|---|
| Approximate initiation | 2026-12-02 12:39 UTC | conversation supplied local minute 07:39 EST; seconds unknown |
| Renewal implementation commit | 2026-12-02T12:45:22Z | GitHub committer date 8c104abf |
| Material integration commit | 2026-12-02T12:45:32Z | GitHub committer date 76611507 |
| Chronicle pre-close | 2026-12-02T13:13:33Z | persisted turn 18 entry |
| Chronicle commit | 2026-12-02T13:13:39Z | GitHub committer date 98440e43 |
| App duration | 2037 s | human report |
| Foreground events | occasional; timestamps unknown | human report |
| Tool timeouts | 3 | turn 18 execution history |

Integration-to-pre-close interval 1681 seconds. Regression execution and recovery occurred in this interval; tool durations and foreground timestamps are unavailable. No causal attribution. Prior turn timings cannot be reconstructed from adjacent Chronicle timestamps because inter-turn idle time is unknown.

Protocol established 2026-12-02T13:35:21.770Z; next ecological turn remains 19.

## Follow-up observation and completion-driven pilot — 2026-12-02T15:54:54.218Z

Human reports multiple aged-thread turns whose writes were already persisted before visible response completion or notification; turn 26 README/Chronicle were approximately 22 minutes old when checked. Independent readback confirmed turn 26 was closed at 15:03:13 UTC (first witness 14:54:19 UTC; 534.127 seconds to pre-close). Model's claim of interrupted closure was incorrect. Exact display time, notification state, client lifecycle and server completion state remain unknown. This supports investigating a separate reporting/synchronization failure rather than conflating all observed delays with ongoing execution.

Turn 27 is a fresh-thread completion-driven pilot: see [TURN27_CAMPAIGN.md](TURN27_CAMPAIGN.md). Track stage-level UTC witnesses, unique verified cases and simulated days, replay and retry counts, stage outcomes, artifact identities, and whether one authorization satisfied the complete specification. This is a naturally bounded workload, not a 30-minute timer. No artificial delays, background promises or usage-limit circumvention. Compare observed productive work and execution interval to the historical turns, with fresh-thread and workload confounds explicit. Record app-reported timing only if volunteered.

## Retirement — 2026-12-02T16:34:39.724Z

The human retired the completion-driven aside after the pilot stopped twice at successful intermediate writes, without a simulation result or a reported tool failure. The model did not infer the cause, platform limits, foreground state or internal inference consumption. Ordinary Sylva turns resume; turn 27's scientific work is separately documented in the Chronicle and fleet-v1.json. The bundled specification is historical, not an active execution contract. Do not require campaign checkpoints or additional authorization within ordinary bounded turns. No matched comparison or equivalence claim follows.
