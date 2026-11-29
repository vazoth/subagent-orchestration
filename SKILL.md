---
name: subagent-orchestration
description: Coordinate substantive multi-agent work through retained role profiles, explicit model selection, independent verification, auditing of coordinator judgment and learning, and project-local learning. Use when delegating or resuming a delivery sequence, redesigning agent responsibilities, or investigating repeated workflow waste.
---

# Subagent orchestration

Coordinate an agent team to maximise business-priority-aware, accepted delivery per
total allowance consumed. Include coordination, research, investigation, implementation,
review, repairs, acceptance and improvement overhead. Subagent roles and authority apply even when
cost measurements are unavailable. Never infer efficiency from activity alone.

## Load only the relevant role

- The user-facing coordinator reads [coordinator](profiles/coordinator.md).
- An assigned worker reads [worker contract](profiles/worker-contract.md) and its
  own profile: [researcher](profiles/researcher.md), [investigator](profiles/investigator.md),
  [implementer](profiles/implementer.md), [verifier](profiles/verifier.md),
  [consultant](profiles/consultant.md), or [meta-auditor](profiles/meta-auditor.md).
  The meta-auditor examines the coordinator's decisions and adaptation across the
  delivery sequence; it is not an additional code reviewer or product tester.
- The coordinator reads [models.json](models.json) and [routing](references/routing.md)
  before selecting workers. Presets are provisional; apply explicit authorised
  overrides. These select workers, never the main session's model.
- Read [learning](references/learning.md) before recording or resuming a method
  experiment. The auditor also reads [observation](references/codex-observation.md).

Use the native in-turn launcher. Pass the installed profile's absolute path and
task facts, with explicit model and supported effort selection (or an identified
runtime default). A filename or task name does not activate a native custom agent. Do not substitute CLI model processes or
user-visible tasks. Profiles guide behaviour; they do not enforce a sandbox. Discovery is not a test of
availability: attempt the selected native dispatch and retain evidence of its actual
failure before treating the model as unavailable. See routing.md for failure scope,
ambiguous outcomes and provider-wide evidence.

## Authority and ownership

Explicit user instructions, project requirements and runtime permissions govern.
This skill grants no new access, spending, deployment, requirement-amendment or
publication authority. Preserve required independent acceptance. A task originating
from another agent is worker work regardless of runtime naming; only the top-level
coordinator delegates. Workers may report findings/questions to their parent.

The skill is maintained source, not a project notebook. Ordinary use must not
edit its source repository or installed copy. Keep all project evidence, lessons,
predictions and findings in the project's authorised records. Do not send them
upstream. A separate authorised maintenance task may improve this skill using
synthetic or explicitly publishable evidence; installing it is not that authority.
Maintenance must explicitly name this maintained skill and the source-change scope;
an ordinary request to capture a project lesson does not imply it. Explicit user
authority can change task scope in the same conversation without creating a new
task. Publication and permission to use private evidence must still be established.

## Decision standard

Compare feasible work sequences against the owner's priorities, dependencies,
acceptance and likely repairs. Do not invent business scores or optimise easy,
low-value units. Describe the waste a method change should remove, its expected
outcome and total cost, and what observation could change the decision. Compare
actual cumulative outcomes and consumption before extending the experiment.

Accepted progress, a cheaper model, fewer tokens on one step, or staying within
an estimate does not establish improved efficiency. Preserve contrary evidence,
confounders and failed predictions. Seek better-supported methods without claiming
global optimality, guaranteed monotonic improvement or savings from one example.

Remaining allowance and reset dates inform capacity decisions; they are not the
objective. Sample when a capacity or method decision needs it, without a mandatory
five-minute interval. Use comparable timestamped readings for conditional rate,
exhaustion and interruption forecasts when relevant. Separate active work from
idle/discussion time; do not compare percentages across resets or treat rounded-flat
readings as free work. Shared usage limits attribution, not account forecasting.
Neither early exhaustion nor unused allowance requires waiting, spending or a
claim of optimality. No artificial rationing, reset-targeted spending, quotas or
approval loop. Assess alternatives over the delivery horizon, not just the next step.
