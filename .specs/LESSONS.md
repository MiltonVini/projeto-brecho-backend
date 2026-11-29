# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Plan/Checks)

Corroborated across multiple features. Safe to apply as guidance.

_none_

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-001 - Assert the exact error message a criterion fixes, not only the error class
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `use-cases` · harmful: 0
- features: backend-stabilization
- evidence: verification.md C4 (use-cases)
- last seen: 2026-11-29T02:03:20Z

### L-002 - A criterion that fixes an HTTP status needs a test at the layer that produces the status, not only at the use case
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `http` · harmful: 0
- features: backend-stabilization
- evidence: verification.md C4, C9 (http)
- last seen: 2026-11-29T02:03:20Z

### L-003 - Remove fallbacks in in-memory repositories that let a test pass under both branches
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `repositories` · harmful: 0
- features: backend-stabilization
- evidence: verification.md C16 (repositories)
- last seen: 2026-11-29T02:03:20Z

### L-004 - Reject an empty collection before any write; an empty list must never answer success
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `use-cases` · harmful: 0
- features: backend-stabilization
- evidence: src/http/controllers/sales/insert-sales-controller.ts:16 (use-cases)
- last seen: 2026-11-29T02:03:20Z

### L-005 - A controller catch that returns one status for every error hides domain errors and infrastructure failures alike
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `http` · harmful: 0
- features: backend-stabilization
- evidence: src/http/controllers/sales/insert-sales-controller.ts:31 (http)
- last seen: 2026-11-29T02:03:20Z

### L-006 - A ubiquitous invariant must be guarded on every path that persists it, not only the path the feature touched
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `use-cases` · harmful: 0
- features: backend-stabilization
- evidence: verification.md C10 (use-cases)
- last seen: 2026-11-29T02:03:20Z

### L-007 - A read by id must apply the same soft-delete filter the listing applies
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `repositories` · harmful: 0
- features: backend-stabilization
- evidence: src/use-cases/get-product-details-use-case.ts:9 (repositories)
- last seen: 2026-11-29T02:03:21Z

### L-008 - A rule that sets a flag needs a stated rule for clearing it, or the entity gets stuck
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `use-cases` · harmful: 0
- features: backend-stabilization
- evidence: verification.md C30 (use-cases)
- last seen: 2026-11-29T02:03:21Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
