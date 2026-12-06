# PROCESS-001 — Local plans, on-demand skills, and verification evidence

**Status:** Accepted for the approved Moneko agent-harness scope.

## Why

Keep the always-read instructions short without losing the details needed to reproduce checks or substantiate review claims. A tracked template makes planning repeatable without committing partial plans, traces, or screenshot bundles. Separate skills keep browser QA and GitLab publication procedures out of unrelated tasks.

The design reference is TableCraft at commit `3f31a221317303b04d7ff830f1142e817f1e4864`: decision 035 for numbered local plans, evidence, and a tracked template; decision 133 for loading testing instructions on demand and checking verification before reporting completion; and the root `AGENTS.md` and repository skills for routing. The Moneko instructions are independently written for its own tools and gates.

## Decision and scope

- Keep shared policy and routing in [AGENTS.md](../../AGENTS.md); keep operational detail in [web QA](../../.agents/skills/moneko-web-qa/SKILL.md) and [MR preparation](../../.agents/skills/moneko-create-mr/SKILL.md). Direct links are the fallback when skill discovery is unavailable.
- Track the [plan template](../plans/TEMPLATE.md). Number local plans within the checkout and keep run evidence beside them under `docs/plans/evidence/`. Put only a reviewed, safe summary and authorized durable references in review records.
- Treat the [GitLab MR template](../../.gitlab/merge_request_templates/Default.md) and the separate additive GitLab MR QA lane as conditional tooling. GitHub checks, approval requirements, and Linear gates stay unchanged. A draft is not authorization to publish, and GitHub `origin` is not a GitLab destination.

This does not change product behavior, dependencies, runtime, or existing approval policy. It does not reapprove or renumber [ADR-01 through ADR-07](../architecture.md).

## Consequences

Local plans and raw evidence are not shared or durable by default. Reviewers get an exact revision/tree, outcomes, gaps, and approved evidence pointers rather than relying on local paths. Missing skill tooling, ports, browser tooling, or a GitLab project are explicit limitations, not grounds to bypass a gate or claim success.

## Rollback

Revert the harness documentation and its ignore additions as a scoped change; treat the separate GitLab CI lane as an independent rollback. Preserve needed local plans/evidence before removing ignore rules and inspect status before staging so local artifacts or dotenv files are not accidentally added. The existing README, architecture records, and GitHub workflows remain the fallback.
