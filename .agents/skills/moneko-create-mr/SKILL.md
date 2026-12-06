---
name: moneko-create-mr
description: Prepare or validate a Moneko GitLab merge request draft and its review evidence. Publish or update it only with explicit authorization for a verified GitLab project.
---

# Prepare a Moneko merge request

Start with the [GitLab MR template](../../../.gitlab/merge_request_templates/Default.md) and [AGENTS.md](../../../AGENTS.md). Use read-only checks by default; return a draft title and description if publication is not requested or cannot be verified.

1. Identify one Linear issue and acceptance criteria. Inspect the working tree (`git status --short`), remotes (`git remote -v`), and local branch (`git branch --show-current`). Verify source and target branches and exact SHAs with available refs; review the intended branch diff and distinguish uncommitted work from the proposed head.
2. Summarize scope, behavior, risks, and rollback. Use [moneko-web-qa](../moneko-web-qa/SKILL.md) when web verification detail is needed. Record exact reviewed head/base and tested tree (including a merge result when applicable), commands, outcomes/counts, safe review links, and which gates are failed, blocked, or not run. Keep raw evidence local; never include secrets, actual financial data, or inaccessible local paths as review links. Do not upload evidence.
3. Keep [GitHub workflows](../../../.github/workflows/) and applicable gates unchanged. Check the additive `.gitlab-ci.yml` and any MR pipeline only if GitLab is configured. Confirm a pipeline result belongs to the intended MR and tested tree; local YAML validation is not a GitLab pipeline result, and GitLab QA does not replace GitHub or separate visual, accessibility, and audit gates. Report missing setup/evidence explicitly.

## Publishing or updating (only if authorized)

The current checkout has a GitHub remote only. Do not guess a GitLab namespace, create a mirror, change remotes, push a branch, or open an MR on that basis. Verify the GitLab host, namespace/project, source and target branches, and intended head using read-only metadata. If the project or branches cannot be verified, stop at the draft and state what is missing.

Only after explicit user authorization for the specific write may you delegate the MR create/update to the global `merge-request` skill if available. Moneko's target and gate rules still apply; a request to draft or validate does not authorize commits, pushes, MR creation, reviewer changes, or merges. If the global skill is unavailable, provide the draft and the verified project's Merge Requests page for manual submission. If no GitLab project is verified, provide the draft without inventing a link. Never mark Linear Done or merge from this skill; follow the independent approval and verification requirements in AGENTS.md.
