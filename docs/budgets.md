# DUC-9 Budgets — implementation checkpoint

Baseline: Foundation main 517df5ab3bec67879f6f33c97cccc4657f03c524; PR23 approved and merged; 210/210 checks. Product direction: complete responsive Web App first, defer native spike/packaging; keep cross-platform-ready boundaries. No Tauri, native dependency or production storage added. Product Source v0.3 roadmap should be updated separately to reflect this owner direction.

Requirements: Linear DUC-9 (13 AC) and DUC-12 approved flow. Spending Limit Budget, no envelope allocation, no rollover. Calendar weeks Monday–Sunday; Vietnam business day; custom periods inclusive and nonrecurring. Future-dated transactions in period count. Expense and source-account transfer fee only; parent scope follows current category hierarchy, each row counts once per budget; overlapping budgets are independent. Archive does not erase history.

## Slice 1 — pure calculation
src/domain/budget.ts accepts confirmed ISO-dated TransactionDto rows, explicit all/selected scope and calendar period, derives spent/remaining/exceeded/percentage/status and matching transaction IDs. Exact BigInt threshold comparisons, safe integer sums, no financial write. Existing account ledger exposure bound remains authoritative. All/selected discriminant prevents empty selection silently becoming all. Next-period helper is calendar only, not a scheduler. Ten tests cover calendar, leap/year/week boundaries, filtering, transfer fees, future dates, overlap, recalc, archived/new IDs, threshold and precision. App package script includes new test compilation entry; dependency declarations and lock unchanged. No existing source behavior changed.

## Subsequent slices
- Model budget definitions and immutable ended-period configuration, current/next lifecycle, stop/delete and archive/category references through existing typed ledger API and confirmed snapshot. Decide unresolved detailed behavior (e.g. deleting a budget with history, editing cycle/filter with past boundary overlap, handling deleted unused selected account) with owner before imposing a new business rule.
- DUC-12 Insights → Budgets tab (current period, priority over/near), detail/history, responsive add/edit and stop/delete; Overview maximum 3 budget cards. Reports remains unimplemented until DUC-10. Reuse approved tokens, controls, no new dependencies.
- End-to-end tests, archive guards, actual HTTP integration, visual/accessibility against approved Foundation baseline. New UI requires review before merge; AC remain open until full verified feature.
MagicPath API quota exhausted (50/50); no new prototype generated. Use repository UI and approved DUC-12 UX as source, not speculative redesign.
