# NNN — Task title

Copy to `docs/plans/NNN-short-slug.md` using the next unused local number (start at `001`). Use `docs/plans/evidence/NNN-short-slug/` for synthetic run evidence; add a distinct subdirectory per run when retaining comparisons. Only this template is tracked. Do not put secrets or real financial data in plans or evidence.

## Task

- Linear issue and acceptance criteria:
- Approved scope and explicit exclusions:
- Base SHA, intended head, and any dirty-tree changes:
- Risks, dependencies, approvals, and rollback:

## Checks

- [ ] Identify focused checks and applicable merge gates; give a reason for checks that do not apply.
- [ ] Run selected checks and record real outcomes below; identify any blocked or not-run gates.
- [ ] Compare applicable visual and accessibility evidence against the approved reference; do not rebaseline.
- [ ] Confirm exact reviewed head/base and tested tree, outstanding gates, and required approvals before any handoff for merge.

## Live test evidence

| Check / acceptance criterion | Command (include cwd) or manual steps | Tested SHA/tree and environment | Outcome and evidence |
| --- | --- | --- | --- |
| | | | Passed / failed / blocked / not run; counts, run link or local artifact path, reason |

Record the run date, relevant versions, and first failure when applicable. For browser evidence include project/viewport and, when comparing visual captures, environment and baseline identity. Local paths are not review links; summarize sanitized results and separately identify any approved shareable evidence. Reconcile the checks with recorded results before reporting completion.
