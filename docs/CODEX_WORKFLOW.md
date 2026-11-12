# Codex development workflow: Superpowers and Ponytail

Configured November 13, 2026. This is development guidance, not application code,
an approved implementation phase, or a replacement project-management system.
Read the existing root `AGENTS.md`, [agent integration](AGENT_INTEGRATION.md),
[architecture](ARCHITECTURE.md) and [demo roadmap](DEMO_FIRST_RECONCILIATION.md).

## Responsibilities and scope

- **AI Development Agent:** durable project memory, requirements/decisions,
  roadmap, native tasks/phases/checkpoints and review records.
- **Codex + Superpowers:** understand the approved scope, plan bounded work,
  implement, investigate failures, test and report evidence.
- **Ponytail:** reuse existing patterns, avoid unrequested abstractions/dependencies,
  and review correctness, data safety, tests and unnecessary complexity.
- **User:** manual approval gates and explicit Git/release authorization. Skill
  installation and this setup do not approve D1a or any later implementation.

Application: `C:\Projects\SK-Tourna`. Management root:
`C:\Projects\ai-dev-agent\projects\sk-tourna`. Keep their roles separate;
native linking of the populated external application remains pending. Never run
generated application handoffs against the documentation control root.

Keep React/Vite, hash routing, public UI and Cloudflare-compatible static hosting.
The planned functional demo uses localStorage records and sessionStorage sessions.
No backend, database, Supabase, D1/KV/R2 or Workers API. Local account/assignment
checks are UI simulations, not secure authorization or cross-device collaboration.

## Installed instructions and discovery

Use the installed `SKILL.md` files as the source of instructions. Do not replace
this project's `AGENTS.md` with a vendor template or copy all skills into the repo.

| Package | Observed installation | Relevant instructions |
| --- | --- | --- |
| Superpowers | Official `openai-curated` marketplace; installed/enabled with `codex plugin add superpowers@openai-curated --json`. Manifest version 6.3.0, cache revision `d420d130`. It was only available, not installed, at the start of setup. | `using-superpowers`, `brainstorming`, `writing-plans`, `executing-plans`, `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `requesting-code-review`, `receiving-code-review`. |
| Ponytail | Existing `ponytail@ponytail` installation, enabled, version 5.3.3. Existing hook trust entries retained. | `ponytail` and `ponytail-review`. Optional report skills: `ponytail-help`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`. |

Observed Superpowers root:
`C:\Users\ASUS\.codex\plugins\cache\openai-curated\superpowers\d420d130`.
Read `skills/<name>/SKILL.md`; for platform details also read
`skills/using-superpowers/references/codex-tools.md`.
Other bundled skills are `using-git-worktrees`, `finishing-a-development-branch`,
`subagent-driven-development`, `dispatching-parallel-agents` and `writing-skills`.
Their availability does not authorize worktrees, branch integration, delegation,
or edits to skills for an unrelated task.

Observed Ponytail root:
`C:\Users\ASUS\.codex\plugins\cache\ponytail\ponytail\5.3.3`.
Read `skills/ponytail/SKILL.md`, `skills/ponytail-review/SKILL.md` and the Codex
section in `INSTALL.md`. Cache paths change on upgrades; rediscover rather than
editing plugin caches. Installation changes the user's Codex configuration, so
plugin availability extends beyond this repository; these project rules remain
scoped to SK-Tourna. The AI Agent's global instructions were not replaced.

Read-only checks supported by the installed Codex CLI:

```powershell
codex --version
codex plugin list --marketplace openai-curated --json
codex plugin list --marketplace ponytail --json
```

Start a new Codex thread/restart the host after installation to refresh discovery.
Check that the current session actually lists the skills; an installed/enabled
plugin is not proof that a running session loaded it. Ponytail's own help names
`$ponytail:ponytail` and `$ponytail:ponytail-review` for Codex. For Superpowers,
request the applicable skill by name and use the invocation exposed by that
session. If no skill tool is available, read its installed instructions directly
and report that fallback; do not invent a `Skill` tool, MCP command or bootstrap.

## Per-task sequence

1. Inspect Git status/diff, relevant source, callers, tests and docs. Retrieve
   native project context using the commands below. Treat historical test and
   approval claims as history until rechecked.
2. Use Superpowers `brainstorming` to classify new functional work and clarify
   its design. Use `writing-plans` when an implementation plan is warranted.
   Reuse the approved demo spec and prepared task brief; preserve design and
   native phase approval gates. This setup does not begin D1a.
3. Keep the plan bounded to one authorized task. Include exact files, interfaces,
   acceptance cases and verification commands. Ponytail checks reuse and minimum
   necessary scope before implementation. Plan artifacts reference the native
   task ID; local checkboxes are temporary execution notes, not a competing queue.
4. After actual approval, use the applicable Superpowers execution guidance within
   the authorized task. Write meaningful failing tests for new behavior/bug fixes,
   implement the smallest correct change, then refactor while tests stay green.
   Documentation-only setup uses configuration/readback checks; it does not need
   artificial application tests. Keep existing working code and error handling.
5. For unexpected behavior use `systematic-debugging`: reproduce, trace the cause,
   test a focused hypothesis, then fix and verify. Diagnostic output must redact
   secrets; do not copy example environment dumps into this project.
6. Use `ponytail-review` on the selected diff and connected code. Validate review
   feedback with Superpowers `receiving-code-review`. Check data-loss risks,
   storage failures, game scope, public regressions and unnecessary complexity.
   A review finding is evidence to assess; a "Ship" verdict is not user approval.
7. Use `verification-before-completion` before claiming a result. For relevant
   application implementation run `npm.cmd test`, `npm.cmd run test:browser` and
   `npm.cmd run build` in the application root. Record exact outcomes and limits;
   do not infer a build or test pass from prior history or documentation checks.
8. Report objective, task ID, files, behavior, checks, decisions, remaining issues
   and next bounded action through the existing AI Agent workflow. Keep planned,
   implemented, tested and approved distinct. Stop at the next required review
   gate; never automatically stage, commit, push, deploy or complete a phase.

## Conflicts and required resolutions

User instructions and applicable project rules control skill defaults; platform
system/developer rules and actual tool capabilities still apply. Superpowers'
`using-superpowers` explicitly gives user/project instructions precedence.

| Skill instruction / tension | SK-Tourna resolution |
| --- | --- |
| `brainstorming` says to commit the design; `writing-plans` includes `git add`/`git commit`; worktree setup may commit `.gitignore`. | Save reviewable documents without Git mutations. No staging/commit without explicit approval. Planning permission is not Git permission. |
| `executing-plans`/subagent execution run all plan tasks and mark local todos complete; branch finishing offers merge/push/cleanup. | Only the approved task/slice may execute. Native review gates stop further work. No merge/push/cleanup or phase completion from skill defaults. Do not invoke branch finishing for this setup. |
| Subagent execution says to settle conflicts and continue rather than wait. | Never decide manual approval, scope expansion, backend adoption or disabled handoff acceptance on the user's behalf. Preserve the approval boundary. |
| Skills favor worktrees, parallel implementers/reviewers and prescribe platform tool/model settings. | No new worktree or delegation for this setup. For future work, obey actual harness authorization/capabilities; do not modify global multi-agent/model settings or fake repository binding. Preserve existing uncommitted work. |
| TDD says to delete code written before a failing test; Ponytail prefers deletion. | Never delete user changes or replace working functionality to satisfy a process rule. Apply test-first guidance to authorized new work; make only justified scoped changes. |
| Ponytail's "smallest change" and Superpowers' detailed process. | Scale artifacts to the task; retain meaningful tests, validation, data-loss handling and accessibility. No speculative services, dependencies, duplicate task ledgers or backend. |
| `using-superpowers` demands very broad activation and specific tool calls; Ponytail prose uses slash commands. | Apply relevant skills using the actual session's supported invocation/read path. Respect higher-level skill-selection/tool rules. Installed presence does not prove automatic activation. |
| Generic debugging examples expose environment values; generic quality advice assumes production scale/security. | Redact sensitive output. Review against one browser/origin demo scope; do not claim secure permissions or add a server to satisfy hypothetical scale. |

## AI Development Agent remains the management authority

From `C:\Projects\ai-dev-agent`, use the supported source CLI:

```powershell
npm.cmd run cli -- memory resume --project sk-tourna --query "demo scope Codex workflow"
npm.cmd run cli -- task list --project sk-tourna
npm.cmd run cli -- phase show --project sk-tourna
npm.cmd run cli -- checkpoint latest --project sk-tourna
```

Use only supported commands to write project memory/context. Legacy local
`memory add`/`file write` require explicit `open sk-tourna`, exact selection checks
and restoration of the prior selection as documented in root `AGENTS.md`.
Never hand-edit canonical task/phase/checkpoint/memory JSON. A Superpowers ledger
or Ponytail debt report does not replace these stores. Cortex publication remains
quarantined; automatic sync, production enrollment and handoff acceptance remain
disabled. `development-record prepare` is only a preview; saving still requires
the existing interactive operator approval.

## Verification limits and official references

Verify CLI installation/enabled state, manifests/skill files, isolated Ponytail
hook output, instruction preservation and unchanged native task/phase/checkpoint
state. This setup must not run a model-backed implementation session to prove
discovery. Automatic discovery in a fresh interactive thread remains a host check.
Application tests/build are not claimed by skill/configuration checks.

- [Superpowers upstream instructions](https://github.com/obra/superpowers): installed
  README, applicable `SKILL.md` files and Codex tool reference were inspected.
- [Ponytail upstream instructions](https://github.com/DietrichGebert/ponytail): installed
  `INSTALL.md`, skill instructions and hook adapters were inspected.
- [OpenAI skill documentation](https://learn.chatgpt.com/docs/build-skills) and
  [AGENTS.md documentation](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
  describe skill discovery and project instructions. This file retains project
  guidance separately from vendor packages.
